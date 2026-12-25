import {useEffect, useState} from 'react';
import {Activity, AlertTriangle, MapPin, Power, Zap} from 'lucide-react';
import {
  BRAND_WIRE_CONVENTIONS,
  detectBrandKey,
  WIRING_NODES,
  WiringNodeInfo,
} from '../data/workshopData';
import {BikeSpecProfile, MotoBrandKey} from '../types';

interface WiringDiagramPanelProps {
  bikeSpec: BikeSpecProfile | null;
  onLocatePart: (partId: string) => void;
}

type CircuitState = 'off' | 'on' | 'running' | 'fault';

const BRAND_KEYS: MotoBrandKey[] = ['honda', 'yamaha', 'suzuki', 'kawasaki'];

export function WiringDiagramPanel({bikeSpec, onLocatePart}: WiringDiagramPanelProps) {
  const [brand, setBrand] = useState<MotoBrandKey>(() => detectBrandKey(bikeSpec?.brand));
  const [circuitState, setCircuitState] = useState<CircuitState>('running');
  const [selectedNodeId, setSelectedNodeId] = useState<string>('aki');

  useEffect(() => {
    if (bikeSpec?.brand) {
      setBrand(detectBrandKey(bikeSpec.brand));
    }
  }, [bikeSpec?.brand]);

  const wires = BRAND_WIRE_CONVENTIONS[brand];
  const selectedNode: WiringNodeInfo =
    WIRING_NODES.find((n) => n.id === selectedNodeId) ?? WIRING_NODES[0];

  const keyPowerActive = circuitState === 'on' || circuitState === 'running';
  const engineActive = circuitState === 'running';
  const faultActive = circuitState === 'fault';

  const wirePathClass = (active: boolean) =>
    active && !faultActive ? 'animate-flow-dash' : '';

  return (
    <div className="space-y-4">
      {/* Toolbar: Brand wire preset + Circuit simulation state */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#9bc4e2]">Standar Kabel Merek:</span>
          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.18)]">
            {BRAND_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setBrand(key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  brand === key
                    ? 'bg-[#38bdf8] text-[#071525]'
                    : 'text-[#9bc4e2] hover:text-[#f0f7ff]'
                }`}
              >
                {BRAND_WIRE_CONVENTIONS[key].label}
              </button>
            ))}
          </div>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.18)]">
          {(
            [
              {id: 'off', label: 'Kontak OFF'},
              {id: 'on', label: 'Kontak ON'},
              {id: 'running', label: 'Mesin Hidup'},
              {id: 'fault', label: 'Simulasi Putus'},
            ] as const
          ).map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setCircuitState(st.id)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                circuitState === st.id
                  ? st.id === 'fault'
                    ? 'bg-[#ef4444]/25 text-[#fca5a5] border border-[#ef4444]/50'
                    : 'bg-[#16385f] text-[#f0f7ff] border border-[#38bdf8]/60'
                  : 'text-[#9bc4e2] hover:text-[#f0f7ff] border border-transparent'
              }`}
            >
              {st.id === 'off' ? (
                <Power className="w-3 h-3" />
              ) : st.id === 'fault' ? (
                <AlertTriangle className="w-3 h-3" />
              ) : (
                <Zap className="w-3 h-3" />
              )}
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main split: Animated SVG Diagram + Node Multimeter Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 rounded-xl border border-[rgba(148,197,255,0.2)] blueprint-grid p-3 overflow-x-auto blueprint-scroll">
          <svg
            viewBox="0 0 760 340"
            className="w-full min-w-[640px] h-auto select-none"
            role="img"
            aria-label="Skema kelistrikan sepeda motor"
          >
            {/* Labels */}
            <text x="16" y="26" fill="#7dd3fc" fontSize="11" fontFamily="IBM Plex Mono, monospace">
              JALUR ARUS {wires.label.toUpperCase()} ·{' '}
              {circuitState === 'off'
                ? 'KONTAK OFF (STANDBY)'
                : circuitState === 'on'
                  ? 'KONTAK ON (SUPLAI 12V DC)'
                  : circuitState === 'running'
                    ? 'MESIN HIDUP (PENGISIAN + PENGAPIAN)'
                    : 'SIMULASI GANGGUAN: SEKRING / MASSA PUTUS'}
            </text>

            {/* Common Ground Rail */}
            <path
              d="M 42 318 H 718"
              stroke={wires.ground.hex}
              strokeWidth="2.5"
              strokeOpacity="0.65"
            />
            <text
              x="44"
              y="334"
              fill={wires.ground.hex}
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
            >
              MASSA RANGKA (–) · KABEL {wires.ground.name.toUpperCase()}
            </text>

            {/* Battery -> Fuse (always live) */}
            <path
              d="M 168 107 H 224"
              fill="none"
              stroke={wires.batteryPlus.hex}
              strokeWidth="3.5"
              strokeDasharray="10 6"
              className={wirePathClass(true)}
            />

            {/* Fuse -> Ignition (breaks on fault simulation) */}
            <path
              d="M 326 107 H 382"
              fill="none"
              stroke={faultActive ? '#ef4444' : wires.batteryPlus.hex}
              strokeWidth="3.5"
              strokeDasharray={faultActive ? '4 6' : '10 6'}
              strokeOpacity={faultActive ? 0.45 : 1}
              className={wirePathClass(!faultActive)}
            />
            {faultActive && (
              <g>
                <circle cx="354" cy="107" r="10" fill="#7f1d1d" stroke="#ef4444" strokeWidth="1.5" />
                <text x="350" y="111" fill="#fca5a5" fontSize="12" fontWeight="bold">
                  ✕
                </text>
              </g>
            )}

            {/* Ignition -> Lamps / Load */}
            <path
              d="M 490 107 H 556"
              fill="none"
              stroke={wires.lampAc.hex}
              strokeWidth="3"
              strokeDasharray="10 6"
              strokeOpacity={keyPowerActive ? 1 : 0.25}
              className={wirePathClass(keyPowerActive)}
            />

            {/* Ignition -> ECU 12V feed */}
            <path
              d="M 436 132 V 176 H 482 V 222"
              fill="none"
              stroke={wires.ignitionPlus.hex}
              strokeWidth="3"
              strokeDasharray="10 6"
              strokeOpacity={keyPowerActive ? 1 : 0.25}
              className={wirePathClass(keyPowerActive)}
            />

            {/* Stator -> Kiprok (AC charge) */}
            <path
              d="M 182 259 H 242"
              fill="none"
              stroke={wires.acCharge.hex}
              strokeWidth="3"
              strokeDasharray="10 6"
              strokeOpacity={engineActive ? 0.95 : 0.25}
              className={wirePathClass(engineActive)}
            />

            {/* Kiprok -> Battery charge return */}
            <path
              d="M 302 228 V 172 H 112 V 136"
              fill="none"
              stroke={wires.batteryPlus.hex}
              strokeWidth="2.5"
              strokeDasharray="8 6"
              strokeOpacity={engineActive ? 0.95 : 0.2}
              className={wirePathClass(engineActive)}
            />
            <text
              x="164"
              y="165"
              fill="#fca5a5"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
              opacity={engineActive ? 1 : 0.35}
            >
              PENGISIAN 13,5–14,5V DC
            </text>

            {/* Stator Pulser -> ECU */}
            <path
              d="M 119 290 V 305 H 452 V 288"
              fill="none"
              stroke={wires.pulser.hex}
              strokeWidth="2.2"
              strokeDasharray="7 5"
              strokeOpacity={engineActive ? 0.95 : 0.25}
              className={wirePathClass(engineActive)}
            />
            <text
              x="218"
              y="300"
              fill={wires.pulser.hex}
              fontSize="9"
              fontFamily="IBM Plex Mono, monospace"
            >
              SINYAL PULSER / CKP ({wires.pulser.name.toUpperCase()})
            </text>

            {/* ECU -> Coil / Spark Plug */}
            <path
              d="M 542 255 H 598"
              fill="none"
              stroke={wires.coilSignal.hex}
              strokeWidth="3"
              strokeDasharray="8 5"
              strokeOpacity={engineActive ? 1 : 0.25}
              className={wirePathClass(engineActive)}
            />

            {/* Vertical ground drops */}
            {[112, 482, 654, 629].map((gx, i) => (
              <line
                key={i}
                x1={gx}
                y1={i === 3 ? 134 : i === 0 ? 136 : 288}
                x2={gx}
                y2={318}
                stroke={wires.ground.hex}
                strokeWidth="1.2"
                strokeDasharray="3 4"
                strokeOpacity="0.45"
              />
            ))}

            {/* Nodes */}
            {WIRING_NODES.map((node) => {
              const active = node.id === selectedNode.id;
              const powered =
                faultActive && (node.id === 'kontak' || node.id === 'ecu' || node.id === 'lampu' || node.id === 'koil')
                  ? false
                  : node.id === 'aki' || node.id === 'sekring'
                    ? true
                    : node.id === 'spul' || node.id === 'kiprok' || node.id === 'koil'
                      ? engineActive
                      : keyPowerActive;
              const accent = wires[node.wireKey].hex;

              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedNodeId(node.id)}
                  style={{cursor: 'pointer'}}
                >
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={node.h}
                    rx="8"
                    fill={active ? '#16385f' : '#0f223b'}
                    stroke={active ? '#38bdf8' : powered ? accent : 'rgba(148,197,255,0.28)'}
                    strokeWidth={active ? 2.5 : 1.5}
                  />
                  {/* Live status dot */}
                  <circle
                    cx={node.x + node.w - 11}
                    cy={node.y + 11}
                    r="3.5"
                    fill={faultActive && !powered ? '#ef4444' : powered ? '#22c55e' : '#475569'}
                  />
                  <text
                    x={node.x + node.w / 2}
                    y={node.y + node.h / 2 - 2}
                    textAnchor="middle"
                    fill="#f0f7ff"
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {node.shortLabel}
                  </text>
                  <text
                    x={node.x + node.w / 2}
                    y={node.y + node.h / 2 + 13}
                    textAnchor="middle"
                    fill="#9bc4e2"
                    fontSize="9.5"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    {node.meterMode}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Node Detail Card */}
        <aside className="lg:col-span-4 rounded-xl border border-[rgba(148,197,255,0.2)] bg-[#10243e] p-4 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#7dd3fc]">
                <Activity className="w-3.5 h-3.5" />
                {selectedNode.meterMode}
              </div>
              <h3 className="font-display text-xl font-semibold text-[#f0f7ff] mt-0.5">
                {selectedNode.label}
              </h3>
            </div>

            <div className="p-3 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.14)] space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#9bc4e2]">Kabel ({wires.label})</span>
                <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#f0f7ff]">
                  <span
                    className="w-3 h-3 rounded-sm border border-white/30"
                    style={{backgroundColor: wires[selectedNode.wireKey].hex}}
                  />
                  {wires[selectedNode.wireKey].name}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#9bc4e2]">Massa / Ground</span>
                <span className="inline-flex items-center gap-1.5 font-mono text-[#f0f7ff]">
                  <span
                    className="w-3 h-3 rounded-sm border border-white/30"
                    style={{backgroundColor: wires.ground.hex}}
                  />
                  {wires.ground.name}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <div className="p-2.5 rounded-lg bg-[#22c55e]/10 border border-[#22c55e]/30">
                <div className="text-[10px] font-mono uppercase text-[#6ee7b7]">Nilai Ukur Normal</div>
                <div className="font-mono text-[#f0f7ff] mt-0.5">{selectedNode.normalRange}</div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#ef4444]/10 border border-[#ef4444]/30">
                <div className="text-[10px] font-mono uppercase text-[#fca5a5]">Indikasi Gangguan</div>
                <div className="font-mono text-[#f0f7ff] mt-0.5">{selectedNode.faultRange}</div>
              </div>
            </div>

            <p className="text-xs text-[#cde4f5] leading-relaxed">{selectedNode.functionDesc}</p>
            <p className="text-xs text-[#9bc4e2] leading-relaxed">
              <span className="font-semibold text-[#fcd34d]">Tips ukur:</span> {selectedNode.checkTip}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onLocatePart(selectedNode.partId)}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-xs font-semibold rounded-md bg-[#38bdf8] text-[#071525] hover:bg-[#7dd3fc] transition-colors"
          >
            <MapPin className="w-3.5 h-3.5" />
            Lihat Letak di Skema Motor
          </button>
        </aside>
      </div>

      {/* Brand Wire Color Legend */}
      <div className="p-4 rounded-xl border border-[rgba(148,197,255,0.16)] bg-[#10243e] space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-xs font-semibold text-[#f0f7ff]">
            Referensi Warna Kabel Standar — {wires.label}
          </h4>
          <span className="text-[11px] text-[#9bc4e2]">{wires.note}</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2 text-[11px]">
          {(
            [
              {label: 'Massa (–)', color: wires.ground},
              {label: 'Aki (+)', color: wires.batteryPlus},
              {label: 'Kontak ON', color: wires.ignitionPlus},
              {label: 'Isi AC Spul', color: wires.acCharge},
              {label: 'Lampu AC', color: wires.lampAc},
              {label: 'Pulser / CKP', color: wires.pulser},
              {label: 'Sinyal Koil', color: wires.coilSignal},
            ] as const
          ).map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.14)]"
            >
              <span
                className="w-3.5 h-3.5 rounded-sm border border-white/30 shrink-0"
                style={{backgroundColor: item.color.hex}}
              />
              <div className="min-w-0">
                <div className="text-[10px] text-[#9bc4e2] truncate">{item.label}</div>
                <div className="font-mono font-medium text-[#f0f7ff] truncate">{item.color.name}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
