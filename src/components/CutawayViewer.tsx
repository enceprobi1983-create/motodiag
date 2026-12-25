import {useMemo, useState} from 'react';
import {Activity, Wrench} from 'lucide-react';
import {CUTAWAY_SYSTEMS} from '../data/motorcycleCatalog';
import {ComponentPart, CutawaySystem} from '../types';

interface CutawayViewerProps {
  system: CutawaySystem;
  onChangeSystem: (system: CutawaySystem) => void;
  parts: ComponentPart[];
  selectedPartId: string | null;
  highlightedFaultIds: string[];
  onSelectPart: (partId: string) => void;
}

export function CutawayViewer({
  system,
  onChangeSystem,
  parts,
  selectedPartId,
  highlightedFaultIds,
  onSelectPart,
}: CutawayViewerProps) {
  const [showAnimation, setShowAnimation] = useState(true);
  const [imageError, setImageError] = useState<Record<string, boolean>>({});
  const meta = CUTAWAY_SYSTEMS.find((s) => s.id === system) ?? CUTAWAY_SYSTEMS[0];

  const pins = useMemo(
    () =>
      parts.filter((part) => part.cutawayPin?.system === system),
    [parts, system],
  );

  return (
    <div className="flex flex-col h-full rounded-xl border border-[rgba(148,197,255,0.18)] bg-[#0b192c] overflow-hidden">
      {/* System Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[rgba(148,197,255,0.14)] bg-[#0f223b]">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {CUTAWAY_SYSTEMS.map((sys) => (
            <button
              key={sys.id}
              onClick={() => onChangeSystem(sys.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                system === sys.id
                  ? 'bg-[#38bdf8] text-[#071525]'
                  : 'text-[#9bc4e2] hover:text-[#f0f7ff] hover:bg-[#163254]'
              }`}
            >
              {sys.title}
            </button>
          ))}
        </div>

        <button
          onClick={() => setShowAnimation((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
            showAnimation
              ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#7dd3fc]'
              : 'border-[rgba(148,197,255,0.18)] text-[#9bc4e2] hover:text-[#f0f7ff]'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          Animasi Kerja
        </button>
      </div>

      {/* Cutaway Blueprint Stage */}
      <div className="relative flex-1 bg-[#0b192c] p-3 sm:p-4 flex flex-col items-center justify-center">
        <div className="relative w-full max-w-[760px] aspect-[4/3] rounded-lg overflow-hidden border border-[rgba(148,197,255,0.16)] bg-[#0b192c]">
          {!imageError[meta.id] ? (
            <img
              src={meta.imagePath}
              alt={`Ilustrasi cutaway ${meta.title}`}
              referrerPolicy="no-referrer"
              onError={() => setImageError((prev) => ({...prev, [meta.id]: true}))}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full blueprint-grid flex flex-col items-center justify-center p-6 text-center">
              <Wrench className="w-10 h-10 text-[#38bdf8] mb-3" />
              <p className="font-semibold text-[#f0f7ff]">{meta.title}</p>
              <p className="text-xs text-[#9bc4e2] mt-1">{meta.subtitle}</p>
            </div>
          )}

          {/* Subtle vignette scrim for pin legibility */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b192c]/65 via-transparent to-[#0b192c]/25" />

          {/* Interactive SVG Overlay & Mechanical Animations */}
          <svg
            viewBox="0 0 100 75"
            className="absolute inset-0 w-full h-full"
            preserveAspectRatio="none"
          >
            {showAnimation && system === 'engine' && (
              <g pointerEvents="none">
                {/* Spark plug flash */}
                <circle cx="54" cy="18.5" r="2.2" fill="#38bdf8" className="animate-spark-flash" />
                {/* Piston motion guide */}
                <rect
                  x="48.5"
                  y="30"
                  width="7"
                  height="7"
                  rx="1"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="0.45"
                  opacity="0.7"
                  className="animate-piston-bob"
                />
                {/* Timing chain flow */}
                <path
                  d="M 69 16 L 63 57"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="0.55"
                  strokeDasharray="1.8 1.8"
                  className="animate-flow-dash"
                />
              </g>
            )}

            {showAnimation && system === 'electrical' && (
              <g pointerEvents="none">
                <path
                  d="M 16 54 L 16 20 L 34 20 M 37 22 L 50 32 L 65 32 L 74 54 M 50 32 L 85 18"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="0.6"
                  strokeDasharray="2 2"
                  className="animate-flow-dash"
                />
                <circle cx="74" cy="58" r="2.1" fill="#38bdf8" className="animate-spark-flash" />
              </g>
            )}

            {showAnimation && system === 'transmission' && (
              <g pointerEvents="none">
                <path
                  d="M 33 32 L 66 29 L 66 47 L 33 44 Z"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="0.6"
                  strokeDasharray="2.2 1.8"
                  className="animate-flow-dash"
                />
                <circle
                  cx="33"
                  cy="38"
                  r="6"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="0.45"
                  strokeDasharray="1.5 1.5"
                  className="animate-wheel-spin"
                  style={{transformOrigin: '33px 38px', animationDuration: '3.2s'}}
                />
                <circle
                  cx="66"
                  cy="37"
                  r="6.5"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="0.45"
                  strokeDasharray="1.5 1.5"
                  className="animate-wheel-spin"
                  style={{transformOrigin: '66px 37px', animationDuration: '4s'}}
                />
              </g>
            )}

            {showAnimation && system === 'brakes' && (
              <g pointerEvents="none">
                <path
                  d="M 34 11 C 46 18 54 28 60 51"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="0.65"
                  strokeDasharray="2 2"
                  className="animate-flow-dash"
                />
                <circle
                  cx="81"
                  cy="55"
                  r="9.5"
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="0.45"
                  strokeDasharray="2 2"
                  className="animate-wheel-spin"
                  style={{transformOrigin: '81px 55px', animationDuration: '7s'}}
                />
              </g>
            )}
          </svg>

          {/* HTML Interactive Callout Pins for Razor-Sharp Indonesian Text */}
          {pins.map((part) => {
            const pin = part.cutawayPin!;
            const isSelected = selectedPartId === part.id;
            const isFault = highlightedFaultIds.includes(part.id);
            const pinColor = isFault ? '#ef4444' : isSelected ? '#38bdf8' : '#7dd3fc';

            const alignClass =
              pin.labelAlign === 'left'
                ? 'right-full mr-2 top-1/2 -translate-y-1/2'
                : pin.labelAlign === 'top'
                  ? 'bottom-full mb-2 left-1/2 -translate-x-1/2'
                  : pin.labelAlign === 'bottom'
                    ? 'top-full mt-2 left-1/2 -translate-x-1/2'
                    : 'left-full ml-2 top-1/2 -translate-y-1/2';

            return (
              <button
                key={part.id}
                onClick={() => onSelectPart(part.id)}
                style={{left: `${pin.xPercent}%`, top: `${pin.yPercent}%`}}
                className="group absolute -translate-x-1/2 -translate-y-1/2 z-10 focus:outline-none"
                aria-label={`Inspeksi ${part.name}`}
              >
                <span className="relative flex h-6 w-6 items-center justify-center">
                  {(isFault || isSelected) && (
                    <span
                      className="absolute inset-0 rounded-full border-2 animate-fault-ring"
                      style={{borderColor: pinColor}}
                    />
                  )}
                  <span
                    className="h-3.5 w-3.5 rounded-full bg-[#0b192c] border-2 transition-transform group-hover:scale-125"
                    style={{borderColor: pinColor}}
                  />
                </span>
                <span
                  className={`pointer-events-none absolute whitespace-nowrap px-2 py-0.5 rounded text-[11px] font-medium border bg-[#0b192c]/95 text-[#f0f7ff] transition-opacity ${alignClass} ${
                    isSelected || isFault ? 'opacity-100' : 'opacity-85 group-hover:opacity-100'
                  }`}
                  style={{borderColor: isSelected || isFault ? pinColor : 'rgba(148,197,255,0.28)'}}
                >
                  {part.name.split(' (')[0]}
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-3 text-xs text-[#9bc4e2] text-center max-w-2xl">
          {meta.description}
        </p>
      </div>
    </div>
  );
}
