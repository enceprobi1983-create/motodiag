import {useEffect, useMemo, useRef, useState} from 'react';
import {AlertTriangle, Lightbulb, MapPin, RotateCcw, Search} from 'lucide-react';
import {BRAND_WIRE_CONVENTIONS, detectBrandKey, MIL_CODES, MilCodeEntry} from '../data/workshopData';
import {BikeSpecProfile, MotoBrandKey} from '../types';

interface MilDecoderPanelProps {
  bikeSpec: BikeSpecProfile | null;
  onLocatePart: (partId: string) => void;
}

const BRAND_KEYS: MotoBrandKey[] = ['honda', 'yamaha', 'suzuki', 'kawasaki'];

export function MilDecoderPanel({bikeSpec, onLocatePart}: MilDecoderPanelProps) {
  const [brand, setBrand] = useState<MotoBrandKey>(() => detectBrandKey(bikeSpec?.brand));
  const [query, setQuery] = useState('');
  const [simulatingCode, setSimulatingCode] = useState<string | null>(null);
  const [ledOn, setLedOn] = useState(false);
  const [simLabel, setSimLabel] = useState('');
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    if (bikeSpec?.brand) setBrand(detectBrandKey(bikeSpec.brand));
  }, [bikeSpec?.brand]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => () => clearTimers(), []);

  const playBlinkPattern = (entry: MilCodeEntry) => {
    clearTimers();
    setSimulatingCode(entry.code);
    let t = 150;
    const queue = (delay: number, fn: () => void) => {
      timersRef.current.push(window.setTimeout(fn, delay));
    };

    for (let i = 0; i < entry.longBlinks; i++) {
      queue(t, () => {
        setLedOn(true);
        setSimLabel(`Kedip panjang ${i + 1}/${entry.longBlinks} (10)`);
      });
      t += 950;
      queue(t, () => setLedOn(false));
      t += 450;
    }

    for (let j = 0; j < entry.shortBlinks; j++) {
      queue(t, () => {
        setLedOn(true);
        setSimLabel(`Kedip pendek ${j + 1}/${entry.shortBlinks} (1)`);
      });
      t += 280;
      queue(t, () => setLedOn(false));
      t += 320;
    }

    queue(t + 200, () => {
      setLedOn(false);
      setSimLabel('');
      setSimulatingCode(null);
    });
  };

  const brandCodes = useMemo(
    () => MIL_CODES.filter((c) => c.brand === brand),
    [brand],
  );

  const filteredCodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return brandCodes;
    return brandCodes.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.dtc.toLowerCase().includes(q) ||
        c.sensor.toLowerCase().includes(q) ||
        c.symptom.toLowerCase().includes(q),
    );
  }, [brandCodes, query]);

  return (
    <div className="space-y-4">
      {/* Brand + Search Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.18)]">
          {BRAND_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                clearTimers();
                setSimulatingCode(null);
                setLedOn(false);
                setBrand(key);
              }}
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

        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-[#9bc4e2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari kode (misal 12, 52, C14, P0335) atau sensor..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] placeholder:text-[#6e99bc] focus:border-[#38bdf8] focus:outline-none"
          />
        </div>
      </div>

      {/* Live MIL Blink Indicator Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-[rgba(148,197,255,0.18)] bg-[#10243e]">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-100 ${
              ledOn
                ? 'bg-[#f59e0b] border-[#fde68a] shadow-[0_0_22px_rgba(245,158,11,0.9)]'
                : 'bg-[#0b192c] border-[rgba(148,197,255,0.28)]'
            }`}
          >
            <AlertTriangle className={`w-5 h-5 ${ledOn ? 'text-[#071525]' : 'text-[#6e99bc]'}`} />
          </div>
          <div>
            <div className="text-xs font-semibold text-[#f0f7ff]">
              Simulator Lampu MIL ({BRAND_WIRE_CONVENTIONS[brand].label})
            </div>
            <div className="text-[11px] text-[#9bc4e2] font-mono">
              {simulatingCode
                ? `Kode ${simulatingCode}: ${simLabel}`
                : 'Kedip panjang (±1 detik) = puluhan · Kedip pendek (±0,3 detik) = satuan'}
            </div>
          </div>
        </div>
        <span className="text-[11px] font-mono text-[#7dd3fc]">
          {filteredCodes.length} kode ditemukan
        </span>
      </div>

      {/* Code Cards Grid */}
      {filteredCodes.length === 0 ? (
        <div className="p-8 rounded-xl border border-[rgba(148,197,255,0.16)] bg-[#10243e] text-center space-y-2">
          <p className="text-sm font-medium text-[#e0f2fe]">Kode kedipan tidak ditemukan</p>
          <p className="text-xs text-[#9bc4e2]">
            Coba masukkan angka lain atau gunakan tab Tanya AI untuk kode khusus model tertentu.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredCodes.map((entry) => {
            const isSim = simulatingCode === entry.code;
            return (
              <div
                key={`${entry.brand}-${entry.code}`}
                className={`p-4 rounded-xl border bg-[#10243e] space-y-3 transition-colors ${
                  isSim
                    ? 'border-[#f59e0b]/80'
                    : 'border-[rgba(148,197,255,0.18)] hover:border-[#38bdf8]/45'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#f59e0b]/20 border border-[#f59e0b]/45 font-mono text-sm font-bold text-[#fcd34d]">
                        {entry.code}
                      </span>
                      <span className="font-mono text-[11px] text-[#7dd3fc]">{entry.dtc}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#f0f7ff] mt-1.5">{entry.sensor}</h3>
                    <div className="text-[11px] text-[#9bc4e2] font-mono mt-0.5">
                      Pola: {entry.longBlinks > 0 ? `${entry.longBlinks}× panjang` : ''}
                      {entry.longBlinks > 0 && entry.shortBlinks > 0 ? ' + ' : ''}
                      {entry.shortBlinks > 0 ? `${entry.shortBlinks}× pendek` : ''}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => playBlinkPattern(entry)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                      isSim
                        ? 'border-[#f59e0b] bg-[#f59e0b]/20 text-[#fde68a]'
                        : 'border-[rgba(148,197,255,0.22)] text-[#e0f2fe] hover:bg-[#16385f]'
                    }`}
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    {isSim ? 'Berkedip...' : 'Simulasi'}
                  </button>
                </div>

                <p className="text-xs text-[#cde4f5] leading-relaxed">
                  <span className="font-semibold text-[#f0f7ff]">Gejala:</span> {entry.symptom}
                </p>

                <div className="space-y-1 text-xs">
                  <div className="font-semibold text-[#7dd3fc] text-[11px]">Langkah Pemeriksaan:</div>
                  <ul className="space-y-1 pl-4 list-disc text-[#b9d7ee]">
                    {entry.checks.map((chk, idx) => (
                      <li key={idx}>{chk}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-2.5 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.14)] text-[11px] text-[#9bc4e2] flex items-start gap-2">
                  <RotateCcw className="w-3.5 h-3.5 text-[#6ee7b7] shrink-0 mt-0.5" />
                  <span>
                    <span className="font-semibold text-[#6ee7b7]">Reset:</span> {entry.resetTip}
                  </span>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => onLocatePart(entry.partId)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7dd3fc] hover:underline"
                  >
                    <MapPin className="w-3 h-3" />
                    Lihat Lokasi Sensor di Skema
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
