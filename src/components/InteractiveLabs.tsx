import { useState } from 'react';
import { RotateCcw } from 'lucide-react';

interface LabProps {
  labType: 'rlc' | 'beam' | 'rc-step';
}

export function InteractiveLabs({ labType }: LabProps) {
  if (labType === 'rlc') return <RlcLab />;
  if (labType === 'beam') return <BeamLab />;
  return <RcStepLab />;
}

function RlcLab() {
  const [resistance, setResistance] = useState(40);
  const [inductanceMh, setInductanceMh] = useState(120);
  const [capacitanceUf, setCapacitanceUf] = useState(10);

  const L = inductanceMh * 1e-3;
  const C = capacitanceUf * 1e-6;
  const w0 = 1 / Math.sqrt(L * C);
  const f0 = w0 / (2 * Math.PI);
  const qFactor = (w0 * L) / resistance;
  const bwHz = f0 / qFactor;
  const peakVoltageAt10V = qFactor * 10;

  const width = 560;
  const height = 210;
  const padL = 48;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const fMin = Math.max(20, f0 * 0.25);
  const fMax = f0 * 2.1;

  const points: { f: number; z: number; x: number; y: number }[] = [];
  let maxZ = 0;
  const steps = 64;
  for (let i = 0; i <= steps; i++) {
    const f = fMin + (i / steps) * (fMax - fMin);
    const w = 2 * Math.PI * f;
    const xNet = w * L - 1 / (w * C);
    const z = Math.sqrt(resistance * resistance + xNet * xNet);
    if (z > maxZ) maxZ = z;
    points.push({ f, z, x: 0, y: 0 });
  }
  const yCeiling = Math.max(resistance * 4, Math.min(maxZ, 800));
  points.forEach((p) => {
    p.x = padL + ((p.f - fMin) / (fMax - fMin)) * plotW;
    p.y = padT + plotH - Math.min(1, p.z / yCeiling) * plotH;
  });

  const pathD = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const resX = padL + ((f0 - fMin) / (fMax - fMin)) * plotW;
  const resY = padT + plotH - Math.min(1, resistance / yCeiling) * plotH;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold">Interactive Series RLC Impedance Explorer</h4>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Drag sliders to observe resonant valley depth, bandwidth, and capacitor voltage magnification.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setResistance(40);
            setInductanceMh(120);
            setCapacitanceUf(10);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-muted)] p-3 overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[360px]"
          role="img"
          aria-label={`Impedance curve for R=${resistance} ohm, L=${inductanceMh} millihenry, C=${capacitanceUf} microfarad. Resonant frequency is ${f0.toFixed(1)} Hertz with quality factor ${qFactor.toFixed(2)}.`}
        >
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((t) => {
            const y = padT + plotH - t * plotH;
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={width - padR}
                  y2={y}
                  stroke="var(--border-hairline)"
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="var(--ink-muted)"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {Math.round(t * yCeiling)}
                </text>
              </g>
            );
          })}

          {/* Axes */}
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="var(--ink-muted)" />
          <line
            x1={padL}
            y1={padT + plotH}
            x2={width - padR}
            y2={padT + plotH}
            stroke="var(--ink-muted)"
          />

          {/* Resonance marker */}
          <line
            x1={resX}
            y1={padT}
            x2={resX}
            y2={padT + plotH}
            stroke="var(--warning)"
            strokeDasharray="4 3"
          />

          {/* Impedance curve */}
          <path d={pathD} fill="none" stroke="var(--accent)" strokeWidth="2.5" />

          {/* Minimum impedance dot */}
          <circle cx={resX} cy={resY} r="5" fill="var(--warning)" />
          <text
            x={Math.min(width - padR - 80, Math.max(padL + 4, resX + 8))}
            y={Math.max(padT + 14, resY - 8)}
            fontSize="10"
            fontWeight="600"
            fill="var(--ink)"
            fontFamily="IBM Plex Mono, monospace"
          >
            f0={f0.toFixed(0)} Hz (Z=R)
          </text>

          <text
            x={padL + plotW / 2}
            y={height - 8}
            textAnchor="middle"
            fontSize="10"
            fill="var(--ink-muted)"
            fontFamily="IBM Plex Mono, monospace"
          >
            Frequency (Hz) · [{fMin.toFixed(0)} – {fMax.toFixed(0)} Hz]
          </text>
          <text
            x={12}
            y={padT + plotH / 2}
            transform={`rotate(-90 12 ${padT + plotH / 2})`}
            textAnchor="middle"
            fontSize="10"
            fill="var(--ink-muted)"
            fontFamily="IBM Plex Mono, monospace"
          >
            |Z| (ohm)
          </text>
        </svg>
      </div>

      {/* Live parameter sliders */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="rlc-r" className="flex justify-between text-xs">
            <span className="font-medium">Resistance R</span>
            <span className="font-mono tabular-nums">{resistance} ohm</span>
          </label>
          <input
            id="rlc-r"
            type="range"
            min="10"
            max="160"
            step="5"
            value={resistance}
            onChange={(e) => setResistance(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="rlc-l" className="flex justify-between text-xs">
            <span className="font-medium">Inductance L</span>
            <span className="font-mono tabular-nums">{inductanceMh} mH</span>
          </label>
          <input
            id="rlc-l"
            type="range"
            min="20"
            max="300"
            step="10"
            value={inductanceMh}
            onChange={(e) => setInductanceMh(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="rlc-c" className="flex justify-between text-xs">
            <span className="font-medium">Capacitance C</span>
            <span className="font-mono tabular-nums">{capacitanceUf} uF</span>
          </label>
          <input
            id="rlc-c"
            type="range"
            min="2"
            max="40"
            step="1"
            value={capacitanceUf}
            onChange={(e) => setCapacitanceUf(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
      </div>

      {/* Live readout row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[var(--border-hairline)] text-xs">
        <div>
          <div className="text-[var(--ink-muted)]">Resonant Freq f0</div>
          <div className="font-mono tabular-nums font-semibold text-sm mt-0.5">
            {f0.toFixed(1)} Hz
          </div>
        </div>
        <div>
          <div className="text-[var(--ink-muted)]">Quality Factor Q</div>
          <div className="font-mono tabular-nums font-semibold text-sm mt-0.5">
            {qFactor.toFixed(2)}
          </div>
        </div>
        <div>
          <div className="text-[var(--ink-muted)]">Bandwidth BW</div>
          <div className="font-mono tabular-nums font-semibold text-sm mt-0.5">
            {bwHz.toFixed(1)} Hz
          </div>
        </div>
        <div>
          <div className="text-[var(--ink-muted)]">Cap Voltage (10 V in)</div>
          <div
            className={`font-mono tabular-nums font-semibold text-sm mt-0.5 ${
              peakVoltageAt10V > 35 ? 'text-[var(--warning)]' : ''
            }`}
          >
            {peakVoltageAt10V.toFixed(1)} V {peakVoltageAt10V > 35 ? '(High)' : ''}
          </div>
        </div>
      </div>
    </div>
  );
}

function BeamLab() {
  const [spanM, setSpanM] = useState(6);
  const [loadKn, setLoadKn] = useState(12);
  const [posRatio, setPosRatio] = useState(0.5);

  const a = spanM * posRatio;
  const b = spanM - a;
  const rA = (loadKn * b) / spanM;
  const rB = (loadKn * a) / spanM;
  const maxMoment = rA * a;

  const width = 560;
  const height = 210;
  const padL = 52;
  const padR = 24;
  const plotW = width - padL - padR;

  const loadX = padL + posRatio * plotW;
  const shearYZero = 84;
  const shearScale = 36 / Math.max(1, loadKn);

  const mBase = 178;
  const mPeakY = mBase - (maxMoment / Math.max(1, loadKn * spanM * 0.25)) * 52;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold">Simply Supported Beam Shear &amp; Moment Explorer</h4>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Move point load P along the span to see where shear crosses zero and bending moment peaks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSpanM(6);
            setLoadKn(12);
            setPosRatio(0.5);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-muted)] p-3 overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[360px]"
          role="img"
          aria-label={`Beam shear and moment diagram for load ${loadKn} kN at ${a.toFixed(1)} meters on a ${spanM} meter span. Pin reaction is ${rA.toFixed(1)} kN, roller reaction is ${rB.toFixed(1)} kN, maximum moment is ${maxMoment.toFixed(1)} kilonewton meters.`}
        >
          {/* Beam line & point load */}
          <line x1={padL} y1={32} x2={padL + plotW} y2={32} stroke="var(--ink)" strokeWidth="4" />
          <polygon points={`${padL},34 ${padL - 7},44 ${padL + 7},44`} fill="var(--ink)" />
          <circle cx={padL + plotW} cy={40} r="5" fill="none" stroke="var(--ink)" strokeWidth="2" />
          <line x1={loadX} y1={6} x2={loadX} y2={28} stroke="var(--warning)" strokeWidth="2.5" />
          <polygon points={`${loadX},30 ${loadX - 5},22 ${loadX + 5},22`} fill="var(--warning)" />
          <text
            x={loadX + 8}
            y={16}
            fontSize="10"
            fontWeight="600"
            fill="var(--warning)"
            fontFamily="IBM Plex Mono, monospace"
          >
            P={loadKn} kN
          </text>

          {/* Shear V(x) */}
          <line x1={padL} y1={shearYZero} x2={padL + plotW} y2={shearYZero} stroke="var(--ink-muted)" strokeDasharray="3 3" />
          <polyline
            points={`${padL},${shearYZero} ${padL},${shearYZero - rA * shearScale} ${loadX},${shearYZero - rA * shearScale} ${loadX},${shearYZero + rB * shearScale} ${padL + plotW},${shearYZero + rB * shearScale} ${padL + plotW},${shearYZero}`}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="2.5"
          />
          <text x={padL - 8} y={shearYZero + 4} textAnchor="end" fontSize="10" fill="var(--ink-muted)" fontFamily="IBM Plex Mono, monospace">
            V (kN)
          </text>

          {/* Moment M(x) */}
          <line x1={padL} y1={mBase} x2={padL + plotW} y2={mBase} stroke="var(--ink-muted)" strokeDasharray="3 3" />
          <polyline
            points={`${padL},${mBase} ${loadX},${mPeakY} ${padL + plotW},${mBase}`}
            fill="none"
            stroke="var(--warning)"
            strokeWidth="2.5"
          />
          <circle cx={loadX} cy={mPeakY} r="4.5" fill="var(--warning)" />
          <text
            x={Math.min(padL + plotW - 90, loadX + 8)}
            y={Math.max(128, mPeakY + 4)}
            fontSize="10"
            fontWeight="600"
            fill="var(--ink)"
            fontFamily="IBM Plex Mono, monospace"
          >
            Mmax={maxMoment.toFixed(1)} kN·m
          </text>
          <text x={padL - 8} y={mBase + 4} textAnchor="end" fontSize="10" fill="var(--ink-muted)" fontFamily="IBM Plex Mono, monospace">
            M
          </text>
        </svg>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="beam-span" className="flex justify-between text-xs">
            <span className="font-medium">Beam Span L</span>
            <span className="font-mono tabular-nums">{spanM} m</span>
          </label>
          <input
            id="beam-span"
            type="range"
            min="3"
            max="12"
            step="1"
            value={spanM}
            onChange={(e) => setSpanM(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="beam-load" className="flex justify-between text-xs">
            <span className="font-medium">Point Load P</span>
            <span className="font-mono tabular-nums">{loadKn} kN</span>
          </label>
          <input
            id="beam-load"
            type="range"
            min="4"
            max="30"
            step="2"
            value={loadKn}
            onChange={(e) => setLoadKn(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="beam-pos" className="flex justify-between text-xs">
            <span className="font-medium">Load Position a</span>
            <span className="font-mono tabular-nums">{a.toFixed(1)} m</span>
          </label>
          <input
            id="beam-pos"
            type="range"
            min="0.15"
            max="0.85"
            step="0.05"
            value={posRatio}
            onChange={(e) => setPosRatio(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--border-hairline)] text-xs">
        <div>
          <div className="text-[var(--ink-muted)]">Pin Reaction R_A</div>
          <div className="font-mono tabular-nums font-semibold text-sm mt-0.5">{rA.toFixed(2)} kN</div>
        </div>
        <div>
          <div className="text-[var(--ink-muted)]">Roller Reaction R_B</div>
          <div className="font-mono tabular-nums font-semibold text-sm mt-0.5">{rB.toFixed(2)} kN</div>
        </div>
        <div>
          <div className="text-[var(--ink-muted)]">Peak Moment M_max</div>
          <div className="font-mono tabular-nums font-semibold text-sm mt-0.5">
            {maxMoment.toFixed(2)} kN·m
          </div>
        </div>
      </div>
    </div>
  );
}

function RcStepLab() {
  const [gainK, setGainK] = useState(100);
  const [tauSec, setTauSec] = useState(20);

  const width = 560;
  const height = 200;
  const padL = 48;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const tMax = 140;

  const pts = Array.from({ length: 60 }, (_, idx) => {
    const t = (idx / 59) * tMax;
    const yVal = gainK * (1 - Math.exp(-t / tauSec));
    return {
      x: padL + (t / tMax) * plotW,
      y: padT + plotH - (yVal / 150) * plotH,
    };
  });

  const pathD = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const tauX = padL + Math.min(1, tauSec / tMax) * plotW;
  const tauY = padT + plotH - ((gainK * 0.632) / 150) * plotH;
  const targetY = padT + plotH - (gainK / 150) * plotH;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold">First-Order Step Response Explorer</h4>
          <p className="text-xs text-[var(--ink-muted)] mt-0.5">
            Confirm why t = 1*tau reaches 63.2% of steady-state gain K (not 50%).
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setGainK(100);
            setTauSec(20);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset</span>
        </button>
      </div>

      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-muted)] p-3 overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[360px]"
          role="img"
          aria-label={`First-order step response with gain K=${gainK} and time constant tau=${tauSec} seconds. At one tau, output is ${(gainK * 0.632).toFixed(1)}. Two percent settling time is ${(4 * tauSec).toFixed(0)} seconds.`}
        >
          <line x1={padL} y1={targetY} x2={width - padR} y2={targetY} stroke="var(--ink-muted)" strokeDasharray="4 3" />
          <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} stroke="var(--ink-muted)" />
          <line x1={padL} y1={padT + plotH} x2={width - padR} y2={padT + plotH} stroke="var(--ink-muted)" />
          <path d={pathD} fill="none" stroke="var(--accent)" strokeWidth="2.5" />
          <circle cx={tauX} cy={tauY} r="5" fill="var(--warning)" />
          <text
            x={Math.min(width - padR - 110, tauX + 8)}
            y={tauY + 4}
            fontSize="10"
            fontWeight="600"
            fill="var(--ink)"
            fontFamily="IBM Plex Mono, monospace"
          >
            1·tau: {(gainK * 0.632).toFixed(1)} (63.2%)
          </text>
          <text
            x={padL + plotW / 2}
            y={height - 8}
            textAnchor="middle"
            fontSize="10"
            fill="var(--ink-muted)"
            fontFamily="IBM Plex Mono, monospace"
          >
            Time t (seconds) · 0 to {tMax} s
          </text>
        </svg>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="rc-k" className="flex justify-between text-xs">
            <span className="font-medium">Steady-State Gain K</span>
            <span className="font-mono tabular-nums">{gainK} units</span>
          </label>
          <input
            id="rc-k"
            type="range"
            min="40"
            max="140"
            step="5"
            value={gainK}
            onChange={(e) => setGainK(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="rc-tau" className="flex justify-between text-xs">
            <span className="font-medium">Time Constant tau</span>
            <span className="font-mono tabular-nums">{tauSec} s</span>
          </label>
          <input
            id="rc-tau"
            type="range"
            min="5"
            max="45"
            step="1"
            value={tauSec}
            onChange={(e) => setTauSec(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 pt-2 border-t border-[var(--border-hairline)] text-xs">
        <div>
          <div className="text-[var(--ink-muted)]">At t = 1·tau (63.2%)</div>
          <div className="font-mono tabular-nums font-semibold text-sm mt-0.5">
            {(gainK * 0.632).toFixed(1)}
          </div>
        </div>
        <div>
          <div className="text-[var(--ink-muted)]">At t = 3·tau (95.0%)</div>
          <div className="font-mono tabular-nums font-semibold text-sm mt-0.5">
            {(gainK * 0.95).toFixed(1)}
          </div>
        </div>
        <div>
          <div className="text-[var(--ink-muted)]">Settling (4·tau, 2%)</div>
          <div className="font-mono tabular-nums font-semibold text-sm mt-0.5">
            {4 * tauSec} s
          </div>
        </div>
      </div>
    </div>
  );
}
