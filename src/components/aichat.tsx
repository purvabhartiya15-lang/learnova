
import { useState, type FormEvent } from 'react';
import {
  Bot,
  Send,
  Loader2,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export function AIChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const message = input.trim();

    if (!message || loading) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message,
          history: messages,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Something went wrong.');
      }

      if (typeof data.reply !== 'string') {
        throw new Error('Invalid response from AI.');
      }

      setMessages((previous) => [
        ...previous,
        { role: 'user', content: message },
        { role: 'assistant', content: data.reply },
      ]);

      setInput('');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to connect to LearnNova AI.'
      );
    } finally {
      setLoading(false);
    }
  }

  function clearChat() {
    setMessages([]);
    setError('');
    setInput('');
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="max-w-2xl space-y-1.5">
          <p className="text-xs font-semibold tracking-wide text-[var(--accent)]">
            LEARNNOVA INTELLIGENCE
          </p>

          <h1 className="text-[clamp(1.65rem,2.4vw,2.05rem)] font-bold tracking-tight">
            AI Assistant
          </h1>

          <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
            Ask anything. Learn concepts, solve problems, write code,
            or explore new ideas with AI.
          </p>
        </div>

        <button
          onClick={clearChat}
          disabled={messages.length === 0 && !error}
          className="inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[var(--border-hairline)] text-xs font-medium disabled:opacity-40"
        >
          <Trash2 className="w-4 h-4" />
          Clear chat
        </button>
      </div>

      <section className="surface-card rounded-2xl border border-[var(--border-hairline)] overflow-hidden">
        <div className="flex items-center gap-3 p-4 border-b border-[var(--border-hairline)]">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent)]/10 flex items-center justify-center">
            <Bot className="w-5 h-5 text-[var(--accent)]" />
          </div>

          <div>
            <h2 className="text-sm font-semibold">LearnNova AI</h2>
            <p className="text-xs text-[var(--ink-muted)]">
              General-purpose AI assistant
            </p>
          </div>

          <div className="ml-auto flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
            <span className="w-2 h-2 rounded-full bg-green-500" />
            Ready
          </div>
        </div>

        <div className="min-h-[380px] max-h-[560px] overflow-y-auto p-4 sm:p-6 space-y-5">
          {messages.length === 0 && (
            <div className="min-h-[340px] flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-16 h-16 rounded-2xl bg-[var(--accent)]/10 flex items-center justify-center">
                <Sparkles className="w-8 h-8 text-[var(--accent)]" />
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-semibold">
                  What would you like to learn today?
                </h3>

                <p className="text-sm text-[var(--ink-muted)] max-w-md">
                  Ask me anything about programming, engineering,
                  mathematics, science, technology, or general knowledge.
                </p>
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex gap-3 ${
                message.role === 'user'
                  ? 'justify-end'
                  : 'justify-start'
              }`}
            >
              {message.role === 'assistant' && (
                <div className="w-8 h-8 shrink-0 rounded-lg bg-[var(--accent)]/10 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-[var(--accent)]" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                  message.role === 'user'
                    ? 'bg-[var(--accent)] text-white rounded-br-sm'
                    : 'bg-[var(--canvas)] text-[var(--ink)] border border-[var(--border-hairline)] rounded-bl-sm'
                }`}
              >
                {message.content}
              </div>

              {message.role === 'user' && (
                <div className="w-8 h-8 shrink-0 rounded-lg bg-[var(--surface)] border border-[var(--border-hairline)] flex items-center justify-center">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[var(--accent)]/10 flex items-center justify-center">
                <Bot className="w-4 h-4 text-[var(--accent)]" />
              </div>

              <div className="flex items-center gap-2 text-sm text-[var(--ink-muted)]">
                <Loader2 className="w-4 h-4 animate-spin" />
                LearnNova is thinking...
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mx-4 mb-3 p-3 rounded-xl border border-red-500/30 bg-red-500/5 text-sm text-red-600">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSend}
          className="p-4 border-t border-[var(--border-hairline)]"
        >
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              placeholder="Ask LearnNova anything..."
              rows={2}
              disabled={loading}
              className="flex-1 resize-none px-4 py-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--canvas)] text-[var(--ink)] text-sm outline-none focus:border-[var(--accent)] disabled:opacity-50"
            />

            <button
              type="submit"
              disabled={!input.trim() || loading}
              className="h-11 w-11 shrink-0 rounded-xl bg-[var(--accent)] text-white flex items-center justify-center disabled:opacity-40 transition-opacity"
              aria-label="Send message"
            >
              {loading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>

          <p className="mt-2 text-[10px] text-[var(--ink-muted)]">
            Press Enter to send · Shift + Enter for a new line
          </p>
        </form>
      </section>
    </div>
  );
}
