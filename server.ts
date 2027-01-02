import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import mysql from "mysql2/promise";
import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
  createHash,
} from "crypto";
import { promisify } from "util";

const scrypt = promisify(scryptCallback);
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: "1mb" }));

const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  allowPublicKeyRetrieval: true,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === "" || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
}
async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;

  return `scrypt$${salt}$${derivedKey.toString("hex")}`;
}

async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  const [algorithm, salt, originalHash] = storedHash.split("$");

  if (algorithm !== "scrypt" || !salt || !originalHash) {
    return false;
  }

  const originalBuffer = Buffer.from(originalHash, "hex");
  const derivedKey = (await scrypt(password, salt, 64)) as Buffer;

  return (
    originalBuffer.length === derivedKey.length &&
    timingSafeEqual(originalBuffer, derivedKey)
  );
}

async function getAuthenticatedUserId(
  req: express.Request
): Promise<string | null> {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    return null;
  }

  const token = authorization.slice(7);

  if (!token || token.length > 200) {
    return null;
  }

  const tokenHash = createHash("sha256").update(token).digest("hex");

  const [rows] = await db.execute(
    `SELECT s.user_id
     FROM user_sessions s
     INNER JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ?
       AND s.expires_at > NOW()
       AND u.role = 'student'`,
    [tokenHash]
  );

  const sessions = rows as { user_id: string }[];

  return sessions.length > 0 ? sessions[0].user_id : null;
}

function logSafeDbError(context: string, error: unknown) {
  const err = error as {
    name?: string;
    code?: string;
    errno?: number;
    sqlState?: string;
    message?: string;
  };
  console.error(`[DB] ${context}:`, {
    name: err?.name || "Error",
    code: err?.code,
    errno: err?.errno,
    sqlState: err?.sqlState,
    message: err?.message || String(error),
  });
}
function isTransientGeminiError(err: unknown): boolean {
  const message = err instanceof Error ? err.message.toLowerCase() : "";
  const status = (err as { status?: number })?.status;
  if (status === 400 || status === 401 || status === 403 || status === 404) {
    return false;
  }
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 504) {
    return true;
  }
  return (
    message.includes("429") ||
    message.includes("resource_exhausted") ||
    message.includes("503") ||
    message.includes("502") ||
    message.includes("504") ||
    message.includes("unavailable") ||
    message.includes("timeout") ||
    message.includes("econnreset") ||
    message.includes("fetch failed")
  );
}

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      if (attempt < maxAttempts && isTransientGeminiError(err)) {
        const delayMs = 450 * Math.pow(2, attempt - 1) + Math.floor(Math.random() * 150);
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

function handleGeminiError(res: express.Response, err: unknown, context: string) {
  const message = err instanceof Error ? err.message : "Unexpected Gemini API error";
  console.error(`[Gemini ${context}]`, message);
  const lower = message.toLowerCase();
  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api_key") ||
    lower.includes("permission_denied") ||
    lower.includes("403") ||
    lower.includes("401")
  ) {
    return res.status(503).json({
      error: "Gemini API key could not be verified. Please check GEMINI_API_KEY in Settings > Secrets.",
    });
  }
  if (lower.includes("not_found") || lower.includes("404")) {
    return res.status(502).json({
      error: "The configured Gemini model could not be reached. Please try again shortly.",
    });
  }
  if (lower.includes("resource_exhausted") || lower.includes("429")) {
    return res.status(429).json({
      error: "Gemini API quota limit reached. Please wait a moment and try again.",
    });
  }
  if (lower.includes("bad json") || err instanceof SyntaxError) {
    return res.status(502).json({
      error: `Gemini returned an unexpected format during ${context}. Please retry.`,
    });
  }
  return res.status(500).json({
    error: `AI request failed during ${context}: ${message}`,
  });
}

function parseJsonResponse<T>(rawText: string | undefined, fallbackError: string): T {
  const trimmed = (rawText ?? "").trim();
  if (!trimmed) {
    throw new Error(fallbackError);
  }
  const cleaned = trimmed
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
}

app.get("/api/health", async (_req, res) => {
  try {
    await db.query("SELECT 1");

    res.json({
      ok: true,
      aiConfigured: Boolean(getAiClient()),
      databaseConnected: true,
    });
  } catch (error) {
    logSafeDbError("Database connection failed", error);

    res.status(500).json({
      ok: false,
      aiConfigured: Boolean(getAiClient()),
      databaseConnected: false,
    });
  }
});

app.post("/api/auth/register", async (req, res) => {
  let connection: mysql.PoolConnection | null = null;
  try {
    const { name, email, password, role, yearLevel, defaultTrackId } =
      req.body ?? {};

    const cleanName = String(name || "").trim();
    const cleanEmail = String(email || "").trim().toLowerCase();

    if (cleanName.length < 2) {
      return res.status(400).json({ error: "Please enter your full name." });
    }

    if (cleanName.length > 100) {
      return res
        .status(400)
        .json({ error: "Full name must be 100 characters or fewer." });
    }

    if (
      cleanEmail.length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
    ) {
      return res.status(400).json({ error: "Please enter a valid email." });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters." });
    }

    if (role !== undefined && role !== "student") {
      return res.status(400).json({ error: "Only student accounts can register." });
    }
    const safeRole = "student";

    const id = `usr_${randomBytes(16).toString("hex")}`;
    const passwordHash = await hashPassword(password);
    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");

    const validYears = ["1st Year", "2nd Year", "3rd Year", "4th Year"];
    const safeYearLevel = validYears.includes(yearLevel) ? yearLevel : "1st Year";
    const trimmedTrackId =
      typeof defaultTrackId === "string" ? defaultTrackId.trim() : "";
    const safeTrackId =
      trimmedTrackId.length > 0 && trimmedTrackId.length <= 100
        ? trimmedTrackId
        : "circuits";

    connection = await db.getConnection();
    await connection.beginTransaction();

    const [existing] = await connection.execute(
      "SELECT id FROM users WHERE email = ?",
      [cleanEmail]
    );

    if ((existing as any[]).length > 0) {
      await connection.rollback();
      return res.status(409).json({
        error: "An account with this email already exists. Please sign in.",
      });
    }

    await connection.execute(
      `INSERT INTO users
       (id, name, email, password_hash, role, year_level, default_track_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, cleanName, cleanEmail, passwordHash, safeRole, safeYearLevel, safeTrackId]
    );

    await connection.execute(
      `INSERT INTO user_sessions (token_hash, user_id, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY))`,
      [tokenHash, id]
    );

    await connection.commit();

    return res.status(201).json({
      user: {
        id,
        name: cleanName,
        email: cleanEmail,
        role: safeRole,
        yearLevel: safeYearLevel,
        defaultTrackId: safeTrackId,
        createdAt: new Date().toISOString(),
      },
      token,
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        logSafeDbError("Registration rollback error", rollbackError);
      }
    }

    const dbErr = error as { code?: string };
    if (dbErr?.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error: "An account with this email already exists. Please sign in.",
      });
    }
    if (dbErr?.code === "ER_DATA_TOO_LONG") {
      return res.status(400).json({
        error: "One or more input fields exceed the allowed length.",
      });
    }

    logSafeDbError("Registration error", error);
    return res.status(500).json({ error: "Registration failed. Please try again." });
  } finally {
    connection?.release();
  }
});
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    const cleanEmail = String(email || "").trim().toLowerCase();

    if (!cleanEmail || typeof password !== "string" || !password) {
      return res.status(400).json({
        error: "Please enter both email and password.",
      });
    }

    const [rows] = await db.execute(
      `SELECT id, name, email, password_hash, role,
              year_level, default_track_id, created_at
       FROM users WHERE email = ?`,
      [cleanEmail]
    );

    const users = rows as any[];

    if (users.length === 0) {
      return res.status(401).json({
        error: "Invalid email or password.",
      });
    }

    const account = users[0];

    const passwordValid = await verifyPassword(
      password,
      account.password_hash
    );

    if (!passwordValid) {
      return res.status(401).json({
        error: "Invalid email or password.",
      });
    }

    if (account.role !== "student") {
      return res.status(403).json({
        error: "Only student accounts can sign in.",
      });
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = createHash("sha256").update(token).digest("hex");

    await db.execute(
      `INSERT INTO user_sessions (token_hash, user_id, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 7 DAY))`,
      [tokenHash, account.id]
    );

    return res.json({
      user: {
        id: account.id,
        name: account.name,
        email: account.email,
        role: account.role,
        yearLevel: account.year_level || "1st Year",
        defaultTrackId: account.default_track_id || "circuits",
        createdAt: account.created_at,
      },
      token,
    });
  } catch (error) {
    logSafeDbError("Login error", error);
    return res.status(500).json({
      error: "Login failed. Please try again.",
    });
  }
});
app.get("/api/progress", async (req, res) => {
  try {
    const userId = await getAuthenticatedUserId(req);

    if (!userId) {
      return res.status(401).json({ error: "Please sign in again." });
    }

    const [rows] = await db.execute(
      `SELECT data_key, data_json
       FROM user_progress
       WHERE user_id = ?
         AND data_key IN ('attempts', 'roadmaps', 'flagged', 'bookmarks', 'solutions')`,
      [userId]
    );

    const progress: Record<string, unknown> = {};

    for (const row of rows as { data_key: string; data_json: unknown }[]) {
      progress[row.data_key] = row.data_json;
    }

    return res.json({ progress });
  } catch (error) {
    logSafeDbError("Progress loading error", error);
    return res.status(500).json({ error: "Could not load progress." });
  }
});

app.put("/api/progress", async (req, res) => {
  try {
    const userId = await getAuthenticatedUserId(req);
    const { dataKey, data } = req.body;

    if (!userId) {
      return res.status(401).json({ error: "Please sign in again." });
    }

    const allowedKeys = [
      "attempts",
      "roadmaps",
      "flagged",
      "bookmarks",
      "solutions",
    ];

    if (!allowedKeys.includes(dataKey)) {
      return res.status(400).json({ error: "Invalid progress category." });
    }

    if (data === undefined) {
      return res.status(400).json({ error: "Progress data is required." });
    }

    await db.execute(
      `INSERT INTO user_progress (user_id, data_key, data_json)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE data_json = VALUES(data_json)`,
      [userId, dataKey, JSON.stringify(data)]
    );

    return res.json({ success: true });
  } catch (error) {
    logSafeDbError("Progress saving error", error);
    return res.status(500).json({ error: "Could not save progress." });
  }
});
app.post("/api/ai/chat", async (req, res) => {
  const ai = getAiClient();

  if (!ai) {
    return res.status(503).json({
      error: "Gemini API is not configured.",
    });
  }

  const { message, history = [] } = req.body ?? {};

  if (typeof message !== "string" || !message.trim()) {
    return res.status(400).json({
      error: "Please enter a message.",
    });
  }

  if (!Array.isArray(history) || history.length > 20) {
    return res.status(400).json({
      error: "Invalid conversation history.",
    });
  }

  const validHistory = history
    .filter(
      (item: any) =>
        item &&
        ["user", "assistant"].includes(item.role) &&
        typeof item.content === "string"
    )
    .slice(-20)
    .map(
      (item: any) =>
        `${item.role === "user" ? "Student" : "LearnNova"}: ${item.content.slice(0, 4000)}`
    );

  try {
    const interaction = await callGeminiWithRetry(() =>
      ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction:
          "You are LearnNova, a helpful, intelligent, friendly AI assistant. Answer questions across general knowledge, engineering, mathematics, programming, science, technology and other subjects. Explain concepts clearly, provide examples, write and debug code when requested, and adapt explanations to the student's level. Do not claim to have accessed documents or sources you have not accessed. If you are uncertain, say so honestly.",
        input: [
          ...validHistory,
          `Student: ${message.trim().slice(0, 8000)}`,
        ].join("\n\n"),
        store: false,
      })
    );

    return res.json({
      success: true,
      reply: interaction.output_text || "I couldn't generate a response. Please try again.",
    });
  } catch (err) {
    return handleGeminiError(res, err, "general chat");
  }
});

app.post("/api/ai/roadmap", async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API is not configured. Check GEMINI_API_KEY in Settings > Secrets.",
    });
  }

  const { syllabus, goal, pace, background, yearLevel } = req.body ?? {};
  if (!syllabus || typeof syllabus !== "string" || syllabus.trim().length < 15) {
    return res.status(400).json({
      error: "Please provide at least a brief engineering syllabus or topic list (15+ characters).",
    });
  }

  try {
    const interaction = await callGeminiWithRetry(() => ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction:
        "You are an expert engineering curriculum architect building explainable, prerequisite-grounded study roadmaps for LearnNova. Adapt depth, prerequisite scaffolding, and pacing strictly to the student's academic year level. Return strictly valid JSON matching the schema. Keep descriptions concise, accurate, and free of hype. Never invent fake citations.",
      input: [
        `Academic Year / Level: ${String(yearLevel || "1st Year").slice(0, 40)}`,
        `Student Goal: ${String(goal || "Deep conceptual mastery").slice(0, 200)}`,
        `Target Pace: ${String(pace || "4 weeks").slice(0, 100)}`,
        `Self-reported Background / Gaps: ${String(background || "Standard first-year math").slice(0, 400)}`,
        `Syllabus / Topics:\n${syllabus.slice(0, 3500)}`,
        "Generate a structured prerequisite roadmap with 5 to 7 connected modules ordered from foundational prerequisite to advanced application.",
      ].join("\n\n"),
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            courseTitle: { type: "string" },
            estimatedHours: { type: "number" },
            reasoningSummary: { type: "string" },
            verificationNote: { type: "string" },
            modules: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  title: { type: "string" },
                  tier: {
                    type: "string",
                    enum: ["Foundation", "Core Theory", "Analysis", "Application"],
                  },
                  estimatedHours: { type: "number" },
                  prerequisites: { type: "array", items: { type: "string" } },
                  whyNow: { type: "string" },
                  commonMisconception: { type: "string" },
                  practiceTask: { type: "string" },
                },
                required: [
                  "id",
                  "title",
                  "tier",
                  "estimatedHours",
                  "prerequisites",
                  "whyNow",
                  "commonMisconception",
                  "practiceTask",
                ],
              },
            },
          },
          required: [
            "courseTitle",
            "estimatedHours",
            "reasoningSummary",
            "verificationNote",
            "modules",
          ],
        },
      },
    }));

    const data = parseJsonResponse(
      interaction.output_text,
      "Empty roadmap response from Gemini."
    );
    return res.json(data);
  } catch (err) {
    return handleGeminiError(res, err, "syllabus roadmap generation");
  }
});

app.post("/api/ai/explain", async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API is not configured. Check GEMINI_API_KEY in Settings > Secrets.",
    });
  }

  const { topic, subject, format, misconception, question, prerequisiteNames, yearLevel } = req.body ?? {};
  if (!topic || typeof topic !== "string") {
    return res.status(400).json({ error: "A valid topic is required." });
  }

  try {
    const interaction = await callGeminiWithRetry(() => ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction:
        "You are an explainable engineering tutor. Tailor explanation depth, mathematical rigor, and analogies specifically to the student's academic year (e.g., intuitive step-by-step foundations for 1st Year, formal derivations and analysis for 2nd/3rd Year, system-level trade-offs for 4th Year). Ground explanations strictly in prerequisite principles and clearly disclose why this format helps. Use plain ASCII equations (e.g., Z = R + j*(wL - 1/(wC))) so screen readers can pronounce them clearly.",
      input: [
        `Student Academic Year: ${String(yearLevel || "1st Year").slice(0, 40)}`,
        `Subject: ${String(subject || "Engineering").slice(0, 120)}`,
        `Concept: ${topic.slice(0, 180)}`,
        `Preferred Format: ${String(format || "concise").slice(0, 60)}`,
        `Prerequisites: ${Array.isArray(prerequisiteNames) ? prerequisiteNames.join(", ").slice(0, 300) : "None specified"}`,
        misconception
          ? `Recurring Student Misconception to Address: ${String(misconception).slice(0, 400)}`
          : "No recurring misconception flagged yet.",
        question
          ? `Specific Student Question: ${String(question).slice(0, 600)}`
          : "Provide a clear lesson adaptation in the requested format.",
      ].join("\n"),
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            headline: { type: "string" },
            explanation: { type: "string" },
            steps: { type: "array", items: { type: "string" } },
            keyEquation: { type: "string" },
            equationSpoken: { type: "string" },
            commonPitfall: { type: "string" },
            whyThisRecommendation: { type: "string" },
            selfCheckQuestion: { type: "string" },
          },
          required: [
            "headline",
            "explanation",
            "steps",
            "keyEquation",
            "equationSpoken",
            "commonPitfall",
            "whyThisRecommendation",
            "selfCheckQuestion",
          ],
        },
      },
    }));

    const data = parseJsonResponse(
      interaction.output_text,
      "Empty explanation response from Gemini."
    );
    return res.json(data);
  } catch (err) {
    return handleGeminiError(res, err, "grounded concept explanation");
  }
});

app.post("/api/ai/evaluate", async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API is not configured. Check GEMINI_API_KEY in Settings > Secrets.",
    });
  }

  const { promptQuestion, rubricCriteria, studentResponse, conceptTitle, yearLevel } = req.body ?? {};
  if (!studentResponse || typeof studentResponse !== "string" || studentResponse.trim().length < 10) {
    return res.status(400).json({
      error: "Please write at least a brief engineering justification (10+ characters) before submitting.",
    });
  }

  try {
    const interaction = await callGeminiWithRetry(() => ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction:
        "You are an engineering educator grading open-ended conceptual justification (not just numerical plug-and-chug). Calibrate feedback depth and expectations to the student's academic year level. Identify whether the student demonstrates sound first-principles reasoning, name any specific mal-rule or misconception, and give actionable correction steps tied to prerequisite concepts.",
      input: [
        `Student Academic Year: ${String(yearLevel || "1st Year").slice(0, 40)}`,
        `Concept: ${String(conceptTitle || "Engineering Problem").slice(0, 180)}`,
        `Prompt: ${String(promptQuestion || "").slice(0, 1000)}`,
        `Expected Rubric Criteria: ${String(rubricCriteria || "").slice(0, 1000)}`,
        `Student Reasoning Submission:\n${studentResponse.slice(0, 2000)}`,
      ].join("\n\n"),
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            verdict: {
              type: "string",
              enum: ["Sound Reasoning", "Partial Mastery", "Misconception Detected"],
            },
            conceptualScore: { type: "number" },
            detectedMisconception: { type: "string" },
            strengths: { type: "array", items: { type: "string" } },
            correctionSteps: { type: "array", items: { type: "string" } },
            prerequisiteToRevisit: { type: "string" },
            reasoningTrace: { type: "string" },
          },
          required: [
            "verdict",
            "conceptualScore",
            "detectedMisconception",
            "strengths",
            "correctionSteps",
            "prerequisiteToRevisit",
            "reasoningTrace",
          ],
        },
      },
    }));

    const data = parseJsonResponse(
      interaction.output_text,
      "Empty evaluation response from Gemini."
    );
    return res.json(data);
  } catch (err) {
    return handleGeminiError(res, err, "open-ended reasoning evaluation");
  }
});

app.post("/api/ai/diagnose", async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API is not configured. Check GEMINI_API_KEY in Settings > Secrets.",
    });
  }

  const { trackTitle, attempts, yearLevel } = req.body ?? {};
  if (!Array.isArray(attempts) || attempts.length === 0) {
    return res.status(400).json({ error: "At least one quiz attempt is required for diagnosis." });
  }

  try {
    const interaction = await callGeminiWithRetry(() => ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction:
        "You are LearnNova's root-cause diagnostic engine. Calibrate recommendations to the student's academic year level. Analyze quiz accuracy, confidence calibration, and misconception tags. Never give generic advice — always trace errors to specific prerequisite concepts and explain why each recommended action comes first.",
      input: [
        `Student Academic Year: ${String(yearLevel || "1st Year").slice(0, 40)}`,
        `Engineering Track: ${String(trackTitle || "Engineering Core").slice(0, 140)}`,
        `Quiz Attempts (JSON):\n${JSON.stringify(attempts.slice(0, 20))}`,
      ].join("\n\n"),
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            rootCauseSummary: { type: "string" },
            calibrationAlert: { type: "string" },
            priorityAction: { type: "string" },
            recommendedSequence: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  step: { type: "string" },
                  reason: { type: "string" },
                  estimatedMinutes: { type: "number" },
                },
                required: ["step", "reason", "estimatedMinutes"],
              },
            },
          },
          required: [
            "rootCauseSummary",
            "calibrationAlert",
            "priorityAction",
            "recommendedSequence",
          ],
        },
      },
    }));

    const data = parseJsonResponse(
      interaction.output_text,
      "Empty diagnostic response from Gemini."
    );
    return res.json(data);
  } catch (err) {
    return handleGeminiError(res, err, "diagnostic root-cause analysis");
  }
});

app.post("/api/ai/solve", async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API is not configured. Check GEMINI_API_KEY in Settings > Secrets.",
    });
  }

  const { problemStatement, constraints, discipline, yearLevel } = req.body ?? {};
  if (!problemStatement || typeof problemStatement !== "string" || problemStatement.trim().length < 15) {
    return res.status(400).json({
      error: "Please describe the real-world engineering problem (at least 15 characters).",
    });
  }

  try {
    const interaction = await callGeminiWithRetry(() => ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction:
        "You are a senior principal engineer mentoring students to solve real-world engineering failures from first principles. Tailor math rigor, vocabulary, and design depth to the student's academic year level. Return strictly valid JSON matching the schema. Use plain ASCII equations (no LaTeX backslashes) so screen readers pronounce them cleanly. Map relatedConceptId to the closest matching built-in concept ID from: complex-algebra, phasors, rlc-resonance, equilibrium, shear-moment, laplace, control-response. Be concrete, realistic, safety-conscious, and practical.",
      input: [
        `Academic Year / Level: ${String(yearLevel || "1st Year").slice(0, 40)}`,
        `Engineering Discipline: ${String(discipline || "General Engineering").slice(0, 80)}`,
        constraints ? `Known Measurements / Constraints: ${String(constraints).slice(0, 400)}` : "No numerical constraints provided.",
        `Real-World Problem / Failure Symptom:\n${problemStatement.slice(0, 2500)}`,
        "Produce an actionable engineering failure analysis and solution brief including root cause, 3-5 step-by-step fix steps, key equation with spoken version, 2-3 real-world trade-off options, one common field pitfall, a verification check, and the closest relatedConceptId.",
      ].join("\n\n"),
      store: false,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            title: { type: "string" },
            severity: {
              type: "string",
              enum: ["Low", "Moderate", "High", "Critical"],
            },
            rootCause: { type: "string" },
            summary: { type: "string" },
            steps: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  detail: { type: "string" },
                  equation: { type: "string" },
                },
                required: ["title", "detail"],
              },
            },
            keyEquation: { type: "string" },
            equationSpoken: { type: "string" },
            tradeOffs: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  option: { type: "string" },
                  benefit: { type: "string" },
                  constraint: { type: "string" },
                },
                required: ["option", "benefit", "constraint"],
              },
            },
            fieldPitfall: { type: "string" },
            relatedConceptId: {
              type: "string",
              enum: [
                "complex-algebra",
                "phasors",
                "rlc-resonance",
                "equilibrium",
                "shear-moment",
                "laplace",
                "control-response",
              ],
            },
            verificationCheck: { type: "string" },
          },
          required: [
            "title",
            "severity",
            "rootCause",
            "summary",
            "steps",
            "keyEquation",
            "equationSpoken",
            "tradeOffs",
            "fieldPitfall",
            "relatedConceptId",
            "verificationCheck",
          ],
        },
      },
    }));

    const data = parseJsonResponse(
      interaction.output_text,
      "Empty problem-solver response from Gemini."
    );
    return res.json(data);
  } catch (err) {
    return handleGeminiError(res, err, "real-world problem solving");
  }
});

app.post("/api/ai/generate-questions", async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API is not configured. Check GEMINI_API_KEY in Settings > Secrets.",
    });
  }

  const { topic, subject, difficulty, count, yearLevel, context } = req.body ?? {};
  if (!topic || typeof topic !== "string" || topic.trim().length < 3) {
    return res.status(400).json({ error: "A valid engineering topic is required to generate questions." });
  }

  const safeDifficulty =
    difficulty === "Foundational" || difficulty === "Applied" ? difficulty : "Core";
  const parsedCount = Number(count);
  const safeCount = Number.isFinite(parsedCount)
    ? Math.max(1, Math.min(4, Math.round(parsedCount)))
    : 3;

  try {
    const interaction = await callGeminiWithRetry(() =>
      ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction:
          "You are an expert engineering assessment designer for LearnNova. Write conceptual, first-principles multiple-choice questions that expose real engineering misconceptions (not trivial plug-and-chug arithmetic). Exactly ONE option per question must have isCorrect: true, and the other three must be plausible misconception-based distractors with concise feedback explaining the exact flaw. Use plain ASCII equations (no LaTeX backslashes) plus a spoken pronunciation string. Adapt depth strictly to the student's academic year level.",
        input: [
          `Academic Year / Level: ${String(yearLevel || "1st Year").slice(0, 40)}`,
          `Subject / Discipline: ${String(subject || "Engineering").slice(0, 120)}`,
          `Topic / Concept: ${topic.trim().slice(0, 220)}`,
          `Target Difficulty: ${safeDifficulty}`,
          `Number of Questions: ${safeCount}`,
          context
            ? `Reference Scenario / Context:\n${String(context).slice(0, 1200)}`
            : "No extra scenario context provided.",
          `Generate exactly ${safeCount} distinct multiple-choice practice questions, each with 4 options (ids: "a", "b", "c", "d"). Include unique question ids (e.g., "gen-q1", "gen-q2").`,
        ].join("\n\n"),
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              questions: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string" },
                    conceptTitle: { type: "string" },
                    difficulty: {
                      type: "string",
                      enum: ["Foundational", "Core", "Applied"],
                    },
                    prompt: { type: "string" },
                    options: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          id: { type: "string" },
                          label: { type: "string" },
                          isCorrect: { type: "boolean" },
                          feedback: { type: "string" },
                          misconceptionNote: { type: "string" },
                        },
                        required: ["id", "label", "isCorrect", "feedback"],
                      },
                    },
                    governingPrinciple: { type: "string" },
                    keyEquation: { type: "string" },
                    equationSpoken: { type: "string" },
                  },
                  required: [
                    "id",
                    "conceptTitle",
                    "difficulty",
                    "prompt",
                    "options",
                    "governingPrinciple",
                    "keyEquation",
                    "equationSpoken",
                  ],
                },
              },
            },
            required: ["questions"],
          },
        },
      })
    );

    const data = parseJsonResponse<{ questions: unknown[] }>(
      interaction.output_text,
      "Empty question generation response from Gemini."
    );
    if (!data || !Array.isArray(data.questions) || data.questions.length === 0) {
      return res.status(502).json({
        error: "Gemini did not return any practice questions. Please try again.",
      });
    }
    return res.json(data);
  } catch (err) {
    return handleGeminiError(res, err, "practice question generation");
  }
});

app.post("/api/ai/hint", async (req, res) => {
  const ai = getAiClient();
  if (!ai) {
    return res.status(503).json({
      error: "Gemini API is not configured. Check GEMINI_API_KEY in Settings > Secrets.",
    });
  }

  const { problemOrQuestion, studentAttempt, hintLevel, topic, discipline, yearLevel } = req.body ?? {};
  if (!problemOrQuestion || typeof problemOrQuestion !== "string" || problemOrQuestion.trim().length < 10) {
    return res.status(400).json({
      error: "Please provide the question or engineering problem (at least 10 characters) to request a hint.",
    });
  }

  const rawLevel = Number(hintLevel);
  const safeLevel: 1 | 2 | 3 = rawLevel >= 3 ? 3 : rawLevel === 2 ? 2 : 1;

  const levelRubric =
    safeLevel === 1
      ? "Level 1 — Subtle Conceptual Nudge: Point the student toward the right physical quantity, assumption, or phenomenon to inspect. Do NOT give the formula, numerical result, or correct option. Set revealsAnswer to false."
      : safeLevel === 2
      ? "Level 2 — Governing Principle & Equation Cue: Name the relevant law/principle and provide the general symbolic equation cue (plain ASCII) needed to analyze the situation. Do NOT plug in final numbers or reveal the final option/answer. Set revealsAnswer to false."
      : "Level 3 — Guided Setup (One Step Before the Answer): Walk through the exact reasoning sequence and algebraic/physical setup up to the final decision step so the learner finishes the last deduction themselves. Do NOT state the final multiple-choice letter or completed final numerical conclusion. Set revealsAnswer to false.";

  try {
    const interaction = await callGeminiWithRetry(() =>
      ai.interactions.create({
        model: GEMINI_MODEL,
        system_instruction:
          "You are LearnNova's Socratic engineering tutor providing progressive hints. Strictly obey the requested hint level so students build intuition instead of seeing spoilers. Use plain ASCII equations (no LaTeX backslashes) for screen-reader clarity. Adapt tone and rigor to the student's academic year level.",
        input: [
          `Academic Year / Level: ${String(yearLevel || "1st Year").slice(0, 40)}`,
          `Discipline / Subject: ${String(discipline || "Engineering").slice(0, 120)}`,
          topic ? `Concept / Topic: ${String(topic).slice(0, 180)}` : "Concept / Topic: General engineering reasoning",
          `Hint Level Instruction: ${levelRubric}`,
          `Problem or Question:\n${problemOrQuestion.trim().slice(0, 2200)}`,
          studentAttempt
            ? `Student's Current Attempt / Thought:\n${String(studentAttempt).slice(0, 800)}`
            : "Student has not entered an attempt yet.",
        ].join("\n\n"),
        store: false,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: {
            type: "object",
            properties: {
              hintLevel: { type: "number" },
              hintTitle: { type: "string" },
              hint: { type: "string" },
              guidingQuestion: { type: "string" },
              keyFormulaCue: { type: "string" },
              nextStepPrompt: { type: "string" },
              revealsAnswer: { type: "boolean" },
            },
            required: [
              "hintLevel",
              "hintTitle",
              "hint",
              "guidingQuestion",
              "nextStepPrompt",
              "revealsAnswer",
            ],
          },
        },
      })
    );

    const data = parseJsonResponse<Record<string, unknown>>(
      interaction.output_text,
      "Empty hint response from Gemini."
    );
    return res.json({
      ...data,
      hintLevel: safeLevel,
    });
  } catch (err) {
    return handleGeminiError(res, err, "progressive hint generation");
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";
  const PORT = Number(process.env.PORT) || 3000;

  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== "true",
        watch: process.env.DISABLE_HMR === "true" ? null : {},
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`LearnNova server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
