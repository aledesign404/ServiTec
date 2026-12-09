import React, { useRef, useState } from 'react';
import { Delete, Info, Lock } from 'lucide-react';

interface PatternLockProps {
  mode: 'pattern' | 'pin';
  patternSequence: number[];
  lockText: string;
  onChangeMode: (mode: 'pattern' | 'pin') => void;
  onChangePattern: (
    sequence: number[],
    formattedText: string,
    switchToPatternMode?: boolean
  ) => void;
  onChangeLockText: (text: string) => void;
}

const NODE_COORDS: Record<number, { x: number; y: number }> = {
  1: { x: 26, y: 26 },
  2: { x: 75, y: 26 },
  3: { x: 124, y: 26 },
  4: { x: 26, y: 75 },
  5: { x: 75, y: 75 },
  6: { x: 124, y: 75 },
  7: { x: 26, y: 124 },
  8: { x: 75, y: 124 },
  9: { x: 124, y: 124 },
};

const NODE_COLORS = [
  '#38bdf8', // sky
  '#3b82f6', // blue
  '#6366f1', // indigo
  '#a855f7', // purple
  '#ec4899', // pink
  '#f43f5e', // rose
  '#f97316', // orange
  '#facc15', // yellow
  '#22c55e', // green
];

export const PatternLock: React.FC<PatternLockProps> = ({
  mode,
  patternSequence,
  lockText,
  onChangeMode,
  onChangePattern,
  onChangeLockText,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const sequenceRef = useRef<number[]>(patternSequence);
  sequenceRef.current = patternSequence;

  const commitPattern = (next: number[], switchToPattern = false) => {
    sequenceRef.current = next;
    onChangePattern(next, next.join('-'), switchToPattern);
  };

  const addNodeToPattern = (
    nodeId: number,
    currentSeq: number[],
    switchToPattern = false
  ) => {
    if (currentSeq.includes(nodeId)) return currentSeq;
    const next = [...currentSeq, nodeId];
    commitPattern(next, switchToPattern);
    return next;
  };

  const getHitNode = (clientX: number, clientY: number): number | null => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const scaleX = 150 / rect.width;
    const scaleY = 150 / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    for (const [idStr, pos] of Object.entries(NODE_COORDS)) {
      const dx = x - pos.x;
      const dy = y - pos.y;
      if (Math.sqrt(dx * dx + dy * dy) <= 17) {
        return Number(idStr);
      }
    }
    return null;
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    const needSwitch = mode !== 'pattern';
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDrawing(true);
    const hit = getHitNode(e.clientX, e.clientY);
    if (hit !== null) {
      if (sequenceRef.current.includes(hit) || needSwitch) {
        // Start fresh drag if user clicks an already drawn node or switches from PIN mode
        commitPattern([hit], needSwitch);
      } else {
        addNodeToPattern(hit, sequenceRef.current, needSwitch);
      }
    } else if (needSwitch) {
      onChangeMode('pattern');
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDrawing) return;
    const hit = getHitNode(e.clientX, e.clientY);
    if (hit !== null && !sequenceRef.current.includes(hit)) {
      addNodeToPattern(hit, sequenceRef.current, mode !== 'pattern');
    }
  };

  const handlePointerUp = () => {
    setIsDrawing(false);
  };

  const handleKeypadPress = (digit: string) => {
    if (mode === 'pattern') {
      const num = Number(digit);
      if (num >= 1 && num <= 9 && !sequenceRef.current.includes(num)) {
        addNodeToPattern(num, sequenceRef.current);
      }
    } else {
      const base = lockText === 'Sin clave' ? '' : lockText;
      onChangeLockText(base + digit);
    }
  };

  const handleBackspace = () => {
    if (mode === 'pattern') {
      if (sequenceRef.current.length > 0) {
        const next = sequenceRef.current.slice(0, -1);
        commitPattern(next);
      }
    } else {
      onChangeLockText(lockText.slice(0, -1));
    }
  };

  const handleClear = () => {
    sequenceRef.current = [];
    onChangePattern([], '');
  };

  return (
    <div className="bg-[#091526] border border-[#1a3150] rounded-lg p-3.5 flex flex-col gap-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-amber-400" />
          <span className="text-xs font-bold tracking-wider uppercase text-slate-100">
            PATRÓN / PIN
          </span>
          <span
            title="Dibujá el patrón conectando nodos o ingresá el PIN numérico del equipo"
            className="text-slate-400 hover:text-sky-400 cursor-help"
          >
            <Info className="w-3.5 h-3.5" />
          </span>
        </div>
        {patternSequence.length > 0 && (
          <span className="text-[11px] font-mono-nums text-sky-400">
            {patternSequence.length} nodos
          </span>
        )}
      </div>

      {/* Mode Switch */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onChangeMode('pattern')}
          className={`py-1.5 px-3 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'pattern'
              ? 'bg-[#0ea5e9] text-white shadow-sm'
              : 'bg-[#0e2038] text-slate-300 border border-[#1d3554] hover:border-sky-500/50'
          }`}
        >
          Patrón
        </button>
        <button
          type="button"
          onClick={() => onChangeMode('pin')}
          className={`py-1.5 px-3 rounded text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            mode === 'pin'
              ? 'bg-[#0ea5e9] text-white shadow-sm'
              : 'bg-[#0e2038] text-slate-300 border border-[#1d3554] hover:border-sky-500/50'
          }`}
        >
          PIN
        </button>
      </div>

      {/* Pattern Grid + Numeric Keypad */}
      <div className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-3 items-center">
        {/* 3x3 Interactive Pattern Grid */}
        <div className="bg-[#060f1d] border border-[#172b47] rounded-lg p-1.5 flex items-center justify-center mx-auto sm:mx-0">
          <svg
            ref={svgRef}
            viewBox="0 0 150 150"
            className="w-[142px] h-[142px] touch-none select-none cursor-crosshair"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            {/* Connecting colored segments */}
            {patternSequence.map((nodeId, idx) => {
              if (idx === 0) return null;
              const prev = NODE_COORDS[patternSequence[idx - 1]];
              const curr = NODE_COORDS[nodeId];
              if (!prev || !curr) return null;
              const color = NODE_COLORS[(idx - 1) % NODE_COLORS.length];
              return (
                <line
                  key={`seg-${idx}`}
                  x1={prev.x}
                  y1={prev.y}
                  x2={curr.x}
                  y2={curr.y}
                  stroke={color}
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeOpacity="0.88"
                />
              );
            })}

            {/* 9 Pattern Nodes */}
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((nodeId) => {
              const pos = NODE_COORDS[nodeId];
              const stepIdx = patternSequence.indexOf(nodeId);
              const isSelected = stepIdx !== -1;
              const color = isSelected
                ? NODE_COLORS[stepIdx % NODE_COLORS.length]
                : '#233b5c';

              return (
                <g key={nodeId}>
                  {isSelected && (
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={16}
                      fill={color}
                      fillOpacity="0.22"
                    />
                  )}
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={isSelected ? 11.5 : 5}
                    fill={isSelected ? color : '#1c3252'}
                    stroke={isSelected ? '#ffffff' : '#31517d'}
                    strokeWidth={isSelected ? 1.5 : 1}
                  />
                  {isSelected && (
                    <text
                      x={pos.x}
                      y={pos.y + 3.5}
                      textAnchor="middle"
                      fill="#04101f"
                      fontSize="10.5"
                      fontWeight="800"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {stepIdx + 1}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-1.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleKeypadPress(digit)}
              className="h-9 rounded bg-[#0c1a2e] hover:bg-[#142947] active:bg-[#0ea5e9] active:text-white border border-[#1d3554] text-sm font-semibold font-mono-nums text-slate-100 transition-colors cursor-pointer"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={handleBackspace}
            title="Borrar último"
            className="h-9 rounded bg-[#0c1a2e] hover:bg-[#142947] border border-[#1d3554] flex items-center justify-center text-slate-300 transition-colors cursor-pointer"
          >
            <Delete className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleKeypadPress('0')}
            className="h-9 rounded bg-[#0c1a2e] hover:bg-[#142947] active:bg-[#0ea5e9] active:text-white border border-[#1d3554] text-sm font-semibold font-mono-nums text-slate-100 transition-colors cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="h-9 rounded bg-[#0c1a2e] hover:bg-rose-950/70 hover:border-rose-600/60 border border-[#1d3554] text-xs font-semibold text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            Limpiar
          </button>
        </div>
      </div>

      {/* Bottom CLAVE / PIN field */}
      <div>
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
          CLAVE / PIN
        </label>
        <input
          type="text"
          value={lockText}
          onChange={(e) => onChangeLockText(e.target.value)}
          placeholder={mode === 'pattern' ? 'Ej: 1-2-3-6-9 o sin clave' : 'Ej: 1234 / Pass123'}
          className="w-full h-9 px-3 rounded bg-[#060f1d] border border-[#1d3554] focus:border-sky-500 focus:outline-none text-sm font-mono-nums text-slate-100 placeholder:text-slate-500"
        />
      </div>
    </div>
  );
};
