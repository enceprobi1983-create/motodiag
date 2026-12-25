import {FormEvent, useEffect, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkCheck,
  BrainCircuit,
  Check,
  Layers,
  Loader2,
  Plus,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import {BIKE_PROFILES, SEVERITY_META} from '../data/motorcycleCatalog';
import {
  BikeSpecProfile,
  BikeType,
  ComponentPart,
  CutawaySystem,
  MechanicKnowledgeEntry,
  RepairGuideResponse,
} from '../types';
import {PartMechanismDiagram} from './PartMechanismDiagram';

interface PartDetailDrawerProps {
  part: ComponentPart;
  bikeType: BikeType;
  bikeSpec: BikeSpecProfile | null;
  mechanicNotes: MechanicKnowledgeEntry[];
  onAddMechanicNote: (entry: MechanicKnowledgeEntry) => void;
  activeSymptomLabels: string[];
  onBack: () => void;
  onOpenCutaway: (system: CutawaySystem) => void;
  onOpenEngine3D?: () => void;
  onSaveRecord: (part: ComponentPart) => void;
  savedFeedback: boolean;
}

export function PartDetailDrawer({
  part,
  bikeType,
  bikeSpec,
  mechanicNotes,
  onAddMechanicNote,
  activeSymptomLabels,
  onBack,
  onOpenCutaway,
  onOpenEngine3D,
  onSaveRecord,
  savedFeedback,
}: PartDetailDrawerProps) {
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [selectedIssue, setSelectedIssue] = useState<string>(part.commonFailures[0] ?? '');
  const [customIssue, setCustomIssue] = useState('');
  const [aiGuide, setAiGuide] = useState<RepairGuideResponse | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteSymptom, setNoteSymptom] = useState('');
  const [noteSolution, setNoteSolution] = useState('');
  const [noteAuthor, setNoteAuthor] = useState('');

  const sev = SEVERITY_META[part.severityDefault];
  const SevIcon = part.severityDefault === 'high' ? ShieldAlert : AlertTriangle;

  useEffect(() => {
    setCompletedSteps([]);
    setSelectedIssue(part.commonFailures[0] ?? '');
    setCustomIssue('');
    setAiGuide(null);
    setAiError(null);
  }, [part.id, part.commonFailures]);

  const toggleStep = (index: number) => {
    setCompletedSteps((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index],
    );
  };

  const handleGenerateGuide = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const issueText = customIssue.trim() || selectedIssue || 'Pemeriksaan umum komponen';
      const response = await fetch('/api/repair-guide', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          bikeType,
          bikeProfile: bikeSpec ?? undefined,
          mechanicNotes: mechanicNotes.slice(0, 8),
          partId: part.id,
          partName: part.name,
          specNote: part.specNote,
          issue: issueText,
          symptoms: activeSymptomLabels,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setAiError(data?.error || 'Panduan perbaikan belum dapat dimuat.');
        return;
      }
      setAiGuide(data as RepairGuideResponse);
      setCompletedSteps([]);
    } catch {
      setAiError('Koneksi ke server AI gagal. Coba kembali beberapa saat lagi.');
    } finally {
      setAiLoading(false);
    }
  };

  const isEngineCorePart = ['busi', 'piston', 'katup', 'noken_as', 'rantai_keteng', 'kruk_as'].includes(part.id);
  const displayedTools = aiGuide ? aiGuide.tools : part.tools;

  return (
    <div className="flex flex-col h-full">
      {/* Drawer Header */}
      <div className="px-4 pt-4 pb-3 border-b border-[rgba(148,197,255,0.14)] space-y-2.5">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#9bc4e2] hover:text-[#f0f7ff] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali ke daftar gejala
        </button>

        <div>
          <h2 className="font-display text-2xl font-semibold tracking-wide text-[#f0f7ff] leading-tight">
            {part.name}
          </h2>
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#9bc4e2]">
            <span className="font-mono text-[#7dd3fc] tabular-nums">{part.code}</span>
            <span aria-hidden="true">·</span>
            <span>{BIKE_PROFILES[bikeType].label}</span>
            <span aria-hidden="true">·</span>
            <span className={`inline-flex items-center gap-1 font-medium ${sev.textClass}`}>
              <SevIcon className="w-3.5 h-3.5" />
              {sev.label}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            onClick={() => onOpenCutaway(part.system)}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-[#38bdf8] text-[#071525] hover:bg-[#7dd3fc] transition-colors whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" />
            Lihat Cutaway
          </button>
          {isEngineCorePart && onOpenEngine3D && (
            <button
              onClick={onOpenEngine3D}
              className="px-3 py-2 text-xs font-medium rounded-md border border-[#38bdf8]/50 text-[#7dd3fc] hover:bg-[#163254] transition-colors whitespace-nowrap"
            >
              Mesin 3D
            </button>
          )}
          <button
            onClick={() => onSaveRecord(part)}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-[rgba(148,197,255,0.28)] text-[#f0f7ff] hover:bg-[#163254] transition-colors whitespace-nowrap"
          >
            {savedFeedback ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#22c55e]" />
                Tersimpan
              </>
            ) : (
              <>
                <BookmarkCheck className="w-3.5 h-3.5" />
                Simpan
              </>
            )}
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto blueprint-scroll px-4 py-4 space-y-5 text-xs">
        {/* Spec summary row */}
        <div className="grid grid-cols-3 gap-2 py-2.5 px-3 rounded-lg border border-[rgba(148,197,255,0.14)] bg-[#0b192c]">
          <div>
            <div className="text-[11px] text-[#9bc4e2]">Tingkat</div>
            <div className="font-semibold text-[#f0f7ff] mt-0.5">
              {aiGuide ? aiGuide.difficulty : part.difficulty}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#9bc4e2]">Estimasi</div>
            <div className="font-semibold text-[#f0f7ff] mt-0.5 tabular-nums">
              {aiGuide ? aiGuide.estimatedTime : part.estimatedTime}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#9bc4e2]">Sistem</div>
            <div className="font-semibold text-[#f0f7ff] mt-0.5 truncate">
              {part.systemLabel.split(' ')[0]}
            </div>
          </div>
        </div>

        {/* Function & Spec */}
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-[#f0f7ff]">Fungsi Utama</h3>
          <p className="text-[#c5def0] leading-relaxed">{part.functionSummary}</p>
          <p className="font-mono text-[11px] text-[#7dd3fc] pt-0.5">Acuan teknis: {part.specNote}</p>
        </section>

        {/* Detailed Interactive Mechanism & Fault Point Animation */}
        <PartMechanismDiagram part={part} />

        {/* Real Mechanic Field Notes for This Component */}
        <section className="p-3 rounded-lg border border-[rgba(148,197,255,0.18)] bg-[#0b192c] space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold text-[#f0f7ff] inline-flex items-center gap-1.5">
              <BrainCircuit className="w-3.5 h-3.5 text-[#38bdf8]" />
              Ingatan Mekanik ({mechanicNotes.filter((n) => n.partId === part.id).length})
            </h3>
            <button
              type="button"
              onClick={() => setShowNoteForm((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7dd3fc] hover:text-[#f0f7ff]"
            >
              <Plus className="w-3 h-3" />
              {showNoteForm ? 'Tutup' : 'Catat Solusi'}
            </button>
          </div>

          {showNoteForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!noteSymptom.trim() || !noteSolution.trim()) return;
                onAddMechanicNote({
                  id: `mk_${Date.now()}`,
                  createdAt: new Date().toISOString(),
                  bikeType,
                  bikeLabel: bikeSpec
                    ? `${bikeSpec.brand} ${bikeSpec.model}`
                    : BIKE_PROFILES[bikeType].label,
                  partId: part.id,
                  symptom: noteSymptom.trim().slice(0, 200),
                  rootCause: '',
                  solution: noteSolution.trim().slice(0, 320),
                  mechanicName: noteAuthor.trim().slice(0, 60) || 'Mekanik Bengkel',
                });
                setNoteSymptom('');
                setNoteSolution('');
                setShowNoteForm(false);
              }}
              className="space-y-2 pt-1"
            >
              <input
                type="text"
                required
                value={noteSymptom}
                onChange={(e) => setNoteSymptom(e.target.value)}
                placeholder="Gejala yang ditemui di lapangan…"
                className="w-full px-2.5 py-1.5 text-[11px] rounded bg-[#10243e] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
              />
              <textarea
                required
                rows={2}
                value={noteSolution}
                onChange={(e) => setNoteSolution(e.target.value)}
                placeholder="Solusi nyata yang terbukti berhasil…"
                className="w-full px-2.5 py-1.5 text-[11px] rounded bg-[#10243e] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
              />
              <input
                type="text"
                value={noteAuthor}
                onChange={(e) => setNoteAuthor(e.target.value)}
                placeholder="Nama mekanik / bengkel (opsional)"
                className="w-full px-2.5 py-1.5 text-[11px] rounded bg-[#10243e] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
              />
              <button
                type="submit"
                className="w-full px-3 py-1.5 text-[11px] font-semibold rounded bg-[#22c55e] text-[#052e16] hover:bg-[#4ade80] transition-colors"
              >
                Simpan ke Ingatan AI
              </button>
            </form>
          )}

          {mechanicNotes.filter((n) => n.partId === part.id).length > 0 ? (
            <div className="space-y-2">
              {mechanicNotes
                .filter((n) => n.partId === part.id)
                .slice(0, 3)
                .map((note) => (
                  <div key={note.id} className="p-2 rounded border border-[rgba(148,197,255,0.12)] bg-[#10243e] space-y-0.5 text-[11px]">
                    <div className="font-semibold text-[#f0f7ff]">{note.symptom}</div>
                    <div className="text-[#6ee7b7] leading-snug">{note.solution}</div>
                    <div className="text-[10px] font-mono text-[#8ab4d6]">
                      {note.bikeLabel} · {note.mechanicName}
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            !showNoteForm && (
              <p className="text-[11px] text-[#8ab4d6]">
                Belum ada catatan khusus mekanik untuk komponen ini. Tambahkan solusi nyata agar AI mengingatnya.
              </p>
            )
          )}
        </section>

        {/* Tailored Step-by-Step Repair Guide Generator (Gemini) */}
        <form
          onSubmit={handleGenerateGuide}
          className="p-3 rounded-lg border border-[#38bdf8]/35 bg-[#0f243f] space-y-2.5"
        >
          <div>
            <h3 className="text-xs font-semibold text-[#f0f7ff]">
              Panduan Perbaikan Spesifik (Gemini AI)
            </h3>
            <p className="text-[11px] text-[#9bc4e2] mt-0.5">
              {bikeSpec
                ? `Disesuaikan dengan spek ${bikeSpec.brand} ${bikeSpec.model}`
                : 'Pilih masalah spesifik agar langkah & kriteria pengecekan disesuaikan'}
            </p>
          </div>
          <select
            value={selectedIssue}
            onChange={(e) => setSelectedIssue(e.target.value)}
            className="w-full px-2.5 py-2 text-[11px] rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
          >
            {part.commonFailures.map((fail) => (
              <option key={fail} value={fail}>
                {fail}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={customIssue}
            onChange={(e) => setCustomIssue(e.target.value)}
            placeholder="Atau tulis detail masalah lain (opsional)…"
            className="w-full px-2.5 py-2 text-[11px] rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] placeholder:text-[#6e99bc] focus:border-[#38bdf8] focus:outline-none"
          />
          <button
            type="submit"
            disabled={aiLoading}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-[#38bdf8] text-[#071525] hover:bg-[#7dd3fc] disabled:opacity-50 transition-colors"
          >
            {aiLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                Menyusun panduan langkah demi langkah…
              </>
            ) : (
              'Buat Panduan Langkah demi Langkah'
            )}
          </button>
          {aiError && <p className="text-[11px] text-[#fca5a5]">{aiError}</p>}
        </form>

        {/* Tools needed */}
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold text-[#f0f7ff] inline-flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5 text-[#38bdf8]" />
            Peralatan yang Dibutuhkan
          </h3>
          <p className="text-[#c5def0] leading-relaxed">{displayedTools.join(' · ')}</p>
        </section>

        {/* Interactive Repair Steps (either tailored Gemini guide or baseline catalog guide) */}
        {aiGuide ? (
          <section className="space-y-3">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#f0f7ff]">
                  Panduan Perbaikan Terpersonalisasi
                </h3>
                <span className="font-mono text-[11px] text-[#7dd3fc] tabular-nums">
                  {completedSteps.length}/{aiGuide.steps.length} selesai
                </span>
              </div>
              <p className="text-[#c5def0] leading-relaxed">{aiGuide.overview}</p>
            </div>

            <div className="space-y-2">
              {aiGuide.steps.map((step, index) => {
                const done = completedSteps.includes(index);
                return (
                  <button
                    key={step.title}
                    onClick={() => toggleStep(index)}
                    className={`w-full text-left p-3 rounded-lg border flex items-start gap-2.5 transition-colors ${
                      done
                        ? 'bg-[#0f2c33]/70 border-[#22c55e]/40 text-[#9bc4e2]'
                        : 'bg-[#0b192c]/80 border-[rgba(148,197,255,0.16)] text-[#e0f0fc] hover:border-[rgba(148,197,255,0.34)]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded shrink-0 flex items-center justify-center border text-[10px] font-mono ${
                        done
                          ? 'bg-[#22c55e] border-[#22c55e] text-[#052e16]'
                          : 'border-[rgba(148,197,255,0.35)] text-[#9bc4e2]'
                      }`}
                    >
                      {done ? <Check className="w-3 h-3 stroke-[3]" /> : index + 1}
                    </span>
                    <div className="space-y-1 min-w-0">
                      <div className={`font-semibold ${done ? 'line-through' : 'text-[#f0f7ff]'}`}>
                        {step.title}
                      </div>
                      <p className="leading-relaxed text-[#c5def0]">{step.action}</p>
                      <div className="text-[11px] text-[#7dd3fc]">
                        Kriteria normal: {step.checkCriteria}
                      </div>
                      <div className="text-[11px] text-[#fcd34d]">Tips: {step.tip}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="p-3 rounded-lg border border-[rgba(148,197,255,0.16)] bg-[#0b192c] space-y-1">
              <div className="font-semibold text-[#f0f7ff]">Kapan Harus ke Bengkel</div>
              <p className="text-[#c5def0] leading-relaxed">{aiGuide.whenToVisitWorkshop}</p>
              {aiGuide.partsToCheck.length > 0 && (
                <p className="text-[11px] text-[#9bc4e2] pt-1">
                  Cek juga: {aiGuide.partsToCheck.join(' · ')}
                </p>
              )}
            </div>
          </section>
        ) : (
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#f0f7ff]">Langkah Perbaikan Standar</h3>
              <span className="font-mono text-[11px] text-[#9bc4e2] tabular-nums">
                {completedSteps.length}/{part.repairSteps.length} selesai
              </span>
            </div>
            <div className="space-y-1.5">
              {part.repairSteps.map((step, index) => {
                const done = completedSteps.includes(index);
                return (
                  <button
                    key={step}
                    onClick={() => toggleStep(index)}
                    className={`w-full text-left p-2.5 rounded-lg border flex items-start gap-2.5 transition-colors ${
                      done
                        ? 'bg-[#0f2c33]/70 border-[#22c55e]/40 text-[#9bc4e2] line-through'
                        : 'bg-[#0b192c]/70 border-[rgba(148,197,255,0.14)] text-[#e0f0fc] hover:border-[rgba(148,197,255,0.3)]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded shrink-0 flex items-center justify-center border text-[10px] font-mono ${
                        done
                          ? 'bg-[#22c55e] border-[#22c55e] text-[#052e16]'
                          : 'border-[rgba(148,197,255,0.35)] text-[#9bc4e2]'
                      }`}
                    >
                      {done ? <Check className="w-3 h-3 stroke-[3]" /> : index + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* Safety Note */}
        <section className="p-3 rounded-lg border border-[#f59e0b]/40 bg-[#f59e0b]/8 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[#f59e0b] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <div className="font-semibold text-[#fde68a]">Catatan Keselamatan</div>
            <p className="text-[#e7d6a5] leading-relaxed">
              {aiGuide && aiGuide.safetyChecks.length > 0
                ? aiGuide.safetyChecks.join(' ')
                : part.safetyTip}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
