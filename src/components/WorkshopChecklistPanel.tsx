import {useEffect, useMemo, useState} from 'react';
import {Check, Pause, Play, RotateCcw, Wrench} from 'lucide-react';
import {WORKSHOP_PROCEDURES} from '../data/workshopData';
import {BikeType} from '../types';
import {WorkshopProgressMap} from '../utils/storage';

interface WorkshopChecklistPanelProps {
  bikeType: BikeType;
  progress: WorkshopProgressMap;
  onChangeProgress: (next: WorkshopProgressMap) => void;
  workshopMode: boolean;
  onToggleWorkshopMode: () => void;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function WorkshopChecklistPanel({
  bikeType,
  progress,
  onChangeProgress,
  workshopMode,
  onToggleWorkshopMode,
}: WorkshopChecklistPanelProps) {
  const available = useMemo(
    () => WORKSHOP_PROCEDURES.filter((p) => p.bikeTypes.includes(bikeType)),
    [bikeType],
  );
  const [selectedId, setSelectedId] = useState<string>(() => available[0]?.id ?? 'tune_up_ringan');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!available.some((p) => p.id === selectedId) && available[0]) {
      setSelectedId(available[0].id);
    }
  }, [available, selectedId]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  const procedure =
    available.find((p) => p.id === selectedId) ?? available[0] ?? WORKSHOP_PROCEDURES[0];

  const stepFlags = useMemo(() => {
    const saved = progress[procedure.id];
    if (Array.isArray(saved) && saved.length === procedure.steps.length) return saved;
    return procedure.steps.map(() => false);
  }, [progress, procedure]);

  const doneCount = stepFlags.filter(Boolean).length;
  const pct =
    procedure.steps.length > 0 ? Math.round((doneCount / procedure.steps.length) * 100) : 0;

  const toggleStep = (idx: number) => {
    const nextFlags = [...stepFlags];
    nextFlags[idx] = !nextFlags[idx];
    onChangeProgress({...progress, [procedure.id]: nextFlags});
  };

  const resetProcedure = () => {
    onChangeProgress({
      ...progress,
      [procedure.id]: procedure.steps.map(() => false),
    });
    setTimerRunning(false);
    setElapsedSec(0);
  };

  return (
    <div className="space-y-4">
      {/* Top Controls: Procedure Selector + Contrast Toggle + Stopwatch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={procedure.id}
            onChange={(e) => setSelectedId(e.target.value)}
            aria-label="Pilih prosedur bongkar"
            className="px-3.5 py-2.5 text-sm font-semibold rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.28)] text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
          >
            {available.map((proc) => (
              <option key={proc.id} value={proc.id}>
                {proc.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleWorkshopMode}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 text-xs font-semibold rounded-lg border transition-colors ${
              workshopMode
                ? 'bg-[#f59e0b] text-[#071525] border-[#fde68a]'
                : 'bg-[#0b192c] text-[#e0f2fe] border-[rgba(148,197,255,0.24)] hover:border-[#38bdf8]'
            }`}
          >
            <Wrench className="w-4 h-4" />
            {workshopMode ? 'Mode Kontras Besar: AKTIF' : 'Aktifkan Mode Kontras Besar'}
          </button>
        </div>

        {/* Work Timer */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.22)]">
          <span className="font-mono text-lg font-bold text-[#7dd3fc] tabular-nums min-w-[60px] text-center">
            {formatTimer(elapsedSec)}
          </span>
          <button
            type="button"
            onClick={() => setTimerRunning((v) => !v)}
            className="p-2 rounded-md bg-[#38bdf8] text-[#071525] hover:bg-[#7dd3fc] transition-colors"
            title={timerRunning ? 'Jeda timer' : 'Mulai timer'}
          >
            {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={resetProcedure}
            className="p-2 rounded-md border border-[rgba(148,197,255,0.22)] text-[#9bc4e2] hover:text-[#f0f7ff] transition-colors"
            title="Reset langkah & timer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Progress Header */}
      <div className="p-4 rounded-xl border border-[rgba(148,197,255,0.2)] bg-[#10243e] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#f0f7ff]">
              {procedure.title}
            </h3>
            <p className="text-xs text-[#9bc4e2]">
              {procedure.subtitle} · Estimasi ±{procedure.estimatedMinutes} menit
            </p>
          </div>
          <div className="font-mono text-xl font-bold text-[#6ee7b7] tabular-nums">
            {doneCount}/{procedure.steps.length} ({pct}%)
          </div>
        </div>
        <div className="h-3 rounded-full bg-[#0b192c] overflow-hidden">
          <div
            className="h-full bg-[#22c55e] transition-all duration-300"
            style={{width: `${pct}%`}}
          />
        </div>
      </div>

      {/* Large Touch-Friendly Checklist Cards */}
      <div className="space-y-2.5">
        {procedure.steps.map((step, idx) => {
          const checked = Boolean(stepFlags[idx]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => toggleStep(idx)}
              className={`w-full text-left min-h-[72px] p-4 rounded-xl border-2 flex items-start gap-4 transition-colors ${
                checked
                  ? 'bg-[#052e16]/50 border-[#22c55e]/70 text-[#d1fae5]'
                  : 'bg-[#10243e] border-[rgba(148,197,255,0.24)] hover:border-[#38bdf8] text-[#f0f7ff]'
              }`}
            >
              <span
                className={`mt-0.5 w-8 h-8 rounded-lg shrink-0 flex items-center justify-center border-2 transition-colors ${
                  checked
                    ? 'bg-[#22c55e] border-[#22c55e] text-[#052e16]'
                    : 'bg-[#0b192c] border-[rgba(148,197,255,0.45)] text-transparent'
                }`}
              >
                <Check className="w-5 h-5 stroke-[3]" />
              </span>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-base font-semibold ${
                      checked ? 'line-through text-[#86efac]' : 'text-[#f0f7ff]'
                    }`}
                  >
                    {idx + 1}. {step.title}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#0b192c] border border-[rgba(148,197,255,0.2)] font-mono text-[11px] text-[#fcd34d]">
                    {step.toolOrTorque}
                  </span>
                </div>
                <p className={`text-sm leading-relaxed ${checked ? 'text-[#a7f3d0]/80' : 'text-[#cde4f5]'}`}>
                  {step.action}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
