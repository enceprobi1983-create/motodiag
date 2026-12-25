import {useMemo, useState} from 'react';
import {AlertTriangle, Check, ChevronRight, RotateCcw, Search, ShieldAlert} from 'lucide-react';
import {SEVERITY_META} from '../data/motorcycleCatalog';
import {RIDING_CONDITIONS, SYMPTOM_CONDITIONS} from '../data/workshopData';
import {RankedFault, RidingCondition, SymptomItem} from '../types';

interface SymptomPanelProps {
  symptoms: SymptomItem[];
  selectedSymptomIds: string[];
  rankedFaults: RankedFault[];
  selectedPartId: string | null;
  onToggleSymptom: (symptomId: string) => void;
  onClearSymptoms: () => void;
  onSelectPart: (partId: string) => void;
  onSwitchToAi: () => void;
}

export function SymptomPanel({
  symptoms,
  selectedSymptomIds,
  rankedFaults,
  selectedPartId,
  onToggleSymptom,
  onClearSymptoms,
  onSelectPart,
  onSwitchToAi,
}: SymptomPanelProps) {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('Semua');
  const [activeCondition, setActiveCondition] = useState<RidingCondition>('all');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(symptoms.map((s) => s.category)));
    return ['Semua', ...unique];
  }, [symptoms]);

  const filteredSymptoms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return symptoms.filter((s) => {
      const catOk = activeCategory === 'Semua' || s.category === activeCategory;
      const condList = SYMPTOM_CONDITIONS[s.id] ?? [];
      const condOk = activeCondition === 'all' || condList.includes(activeCondition);
      const textOk =
        !q || s.label.toLowerCase().includes(q) || s.hint.toLowerCase().includes(q);
      return catOk && condOk && textOk;
    });
  }, [symptoms, search, activeCategory, activeCondition]);

  return (
    <div className="flex flex-col h-full">
      {/* Search & Reset */}
      <div className="px-4 pt-4 pb-3 border-b border-[rgba(148,197,255,0.14)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold tracking-wide text-[#f0f7ff]">
              Diagnosa Gejala Terpandu
            </h2>
            <p className="text-xs text-[#9bc4e2]">
              Pilih satu atau lebih gejala yang Anda rasakan
            </p>
          </div>
          {selectedSymptomIds.length > 0 && (
            <button
              onClick={onClearSymptoms}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#9bc4e2] hover:text-[#f0f7ff] border border-[rgba(148,197,255,0.2)] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset ({selectedSymptomIds.length})
            </button>
          )}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#9bc4e2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari gejala: brebet, gredeg, aki tekor, rem..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.2)] text-[#f0f7ff] placeholder:text-[#6e99bc] focus:border-[#38bdf8] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 blueprint-scroll">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCategory(cat)}
              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                activeCategory === cat
                  ? 'bg-[#38bdf8] text-[#071525]'
                  : 'text-[#9bc4e2] hover:text-[#f0f7ff] hover:bg-[#163254]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Filter Kondisi Uji Jalan */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 blueprint-scroll">
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#7fa9cc] shrink-0 pr-1">
            Uji Jalan:
          </span>
          {RIDING_CONDITIONS.map((cond) => (
            <button
              key={cond.id}
              onClick={() => setActiveCondition(cond.id)}
              className={`px-2 py-0.5 text-[10px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                activeCondition === cond.id
                  ? 'border-[#f59e0b]/70 bg-[#f59e0b]/20 text-[#fcd34d]'
                  : 'border-[rgba(148,197,255,0.16)] bg-transparent text-[#9bc4e2] hover:text-[#f0f7ff]'
              }`}
            >
              {cond.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto blueprint-scroll px-4 py-3 space-y-5">
        {/* Ranked Probable Faults */}
        {rankedFaults.length > 0 && (
          <section className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#f0f7ff]">Kemungkinan Komponen Bermasalah</span>
              <span className="font-mono text-[11px] text-[#7dd3fc] tabular-nums">
                {rankedFaults.length} hasil
              </span>
            </div>
            <div className="divide-y divide-[rgba(148,197,255,0.12)] border border-[rgba(148,197,255,0.18)] rounded-lg bg-[#0d1f36] overflow-hidden">
              {rankedFaults.map((fault, idx) => {
                const sev = SEVERITY_META[fault.part.severityDefault];
                const active = selectedPartId === fault.part.id;
                const SevIcon = fault.part.severityDefault === 'high' ? ShieldAlert : AlertTriangle;

                return (
                  <button
                    key={fault.part.id}
                    onClick={() => onSelectPart(fault.part.id)}
                    className={`w-full text-left px-3.5 py-3 flex items-start justify-between gap-3 transition-colors ${
                      active ? 'bg-[#16385f]' : 'hover:bg-[#122b49]'
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-[#7dd3fc] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span className="text-sm font-semibold text-[#f0f7ff] truncate">
                          {fault.part.name}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#9bc4e2]">
                        <span className="font-mono tabular-nums">{fault.part.code}</span>
                        <span aria-hidden="true">·</span>
                        <span className={`inline-flex items-center gap-1 ${sev.textClass}`}>
                          <SevIcon className="w-3 h-3" />
                          {sev.label}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{fault.matchedSymptoms.length} gejala cocok</span>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#9bc4e2] shrink-0 mt-1" />
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Symptom Checklist */}
        <section className="space-y-2">
          <div className="text-xs font-semibold text-[#f0f7ff]">Daftar Gejala</div>
          {filteredSymptoms.length === 0 ? (
            <div className="p-4 rounded-lg border border-[rgba(148,197,255,0.14)] bg-[#0b192c] text-center space-y-2">
              <p className="text-xs text-[#9bc4e2]">Gejala tidak ditemukan di daftar standar.</p>
              <button
                onClick={onSwitchToAi}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#38bdf8] text-[#071525] hover:bg-[#7dd3fc] transition-colors"
              >
                Tanyakan ke AI Diagnosa
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              {filteredSymptoms.map((symptom) => {
                const checked = selectedSymptomIds.includes(symptom.id);
                return (
                  <button
                    key={symptom.id}
                    onClick={() => onToggleSymptom(symptom.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg border flex items-start gap-2.5 transition-colors ${
                      checked
                        ? 'bg-[#16385f] border-[#38bdf8]/70 text-[#f0f7ff]'
                        : 'bg-[#0b192c]/60 border-[rgba(148,197,255,0.14)] text-[#d8ecfa] hover:border-[rgba(148,197,255,0.34)]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded shrink-0 flex items-center justify-center border ${
                        checked
                          ? 'bg-[#38bdf8] border-[#38bdf8] text-[#071525]'
                          : 'border-[rgba(148,197,255,0.35)] bg-transparent'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3 stroke-[3]" />}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-medium leading-snug">{symptom.label}</div>
                      <div className="text-[11px] text-[#9bc4e2] mt-0.5 leading-snug">
                        {symptom.category} · {symptom.hint}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
