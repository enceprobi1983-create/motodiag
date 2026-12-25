import {useEffect, FormEvent, useState} from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Check,
  ExternalLink,
  Flame,
  Globe,
  Loader2,
  MapPin,
  Send,
  ShieldAlert,
} from 'lucide-react';
import {BIKE_PROFILES, PART_BY_ID, SEVERITY_META} from '../data/motorcycleCatalog';
import {
  AiDiagnosisResult,
  BikeSpecProfile,
  BikeType,
  CutawaySystem,
  MechanicKnowledgeEntry,
} from '../types';

interface AiDiagnosePanelProps {
  bikeType: BikeType;
  bikeSpec: BikeSpecProfile | null;
  mechanicNotes?: MechanicKnowledgeEntry[];
  pendingQuery?: string | null;
  onClearPendingQuery?: () => void;
  result: AiDiagnosisResult | null;
  historyTurns: Array<{role: 'user' | 'assistant'; text: string}>;
  onResult: (result: AiDiagnosisResult, query: string) => void;
  onLocateParts: (partIds: string[], recommendedSystem: CutawaySystem) => void;
  onSelectPart: (partId: string) => void;
  onSaveAiRecord: (result: AiDiagnosisResult) => void;
  savedFeedback: boolean;
}

const EXAMPLE_PROMPTS: Record<BikeType, string[]> = {
  matic: [
    'Motor matic bergetar kasar (gredeg) waktu tarikan awal dari berhenti',
    'Susah distarter elektrik, hanya bunyi ctek-ctek dan lampu agak redup',
    'Mesin brebet saat digas penuh lalu muncul bau bensin di area tangki',
  ],
  bebek: [
    'Mesin meraung kencang tapi lari motor lambat saat melewati tanjakan',
    'Muncul bunyi klatak dari roda belakang dan tarikan terasa menyentak',
    'Bohlam lampu depan sering putus padahal baru diganti minggu lalu',
  ],
  sport: [
    'Indikator suhu mesin menyala merah saat macet dan kipas tidak mutar',
    'Rem depan terasa ngempos dan harus ditekan dalam baru pakem',
    'Setang bergetar cukup terasa setiap melakukan pengereman di kecepatan sedang',
  ],
};

function isSafeUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function AiDiagnosePanel({
  bikeType,
  bikeSpec,
  mechanicNotes,
  pendingQuery,
  onClearPendingQuery,
  result,
  historyTurns,
  onResult,
  onLocateParts,
  onSelectPart,
  onSaveAiRecord,
  savedFeedback,
}: AiDiagnosePanelProps) {
  const [query, setQuery] = useState('');
  const [deepResearch, setDeepResearch] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (pendingQuery && pendingQuery.trim()) {
      setQuery(pendingQuery);
      onClearPendingQuery?.();
    }
  }, [pendingQuery, onClearPendingQuery]);

  const runDiagnose = async (symptomText: string) => {
    const trimmed = symptomText.trim();
    if (trimmed.length < 4 || loading) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/diagnose', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          symptom: trimmed,
          bikeType,
          bikeProfile: bikeSpec ?? undefined,
          mechanicNotes: mechanicNotes ? mechanicNotes.slice(0, 8) : undefined,
          history: historyTurns,
          deepResearch,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Tidak dapat memproses diagnosa AI saat ini.');
        return;
      }
      onResult(data as AiDiagnosisResult, trimmed);
      setQuery('');
    } catch {
      setError('Gagal terhubung ke server diagnosa. Periksa koneksi lalu coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runDiagnose(query);
  };

  const sev = result ? SEVERITY_META[result.severity] : null;
  const SevIcon = result?.severity === 'high' ? ShieldAlert : AlertTriangle;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 pt-4 pb-3 border-b border-[rgba(148,197,255,0.14)]">
        <h2 className="font-display text-xl font-semibold tracking-wide text-[#f0f7ff]">
          Tanya Diagnosa Bebas
        </h2>
        <p className="text-xs text-[#9bc4e2] mt-0.5">
          {bikeSpec
            ? `Analisa khusus ${bikeSpec.brand} ${bikeSpec.model} (${BIKE_PROFILES[bikeType].label})`
            : `Ceritakan keluhan ${BIKE_PROFILES[bikeType].label.toLowerCase()} Anda; hasil akan langsung disorot pada diagram`}
        </p>
      </div>

      {/* Scrollable Results & Examples */}
      <div className="flex-1 overflow-y-auto blueprint-scroll px-4 py-4 space-y-4 text-xs">
        {!result && !loading && !error && (
          <div className="space-y-3">
            <p className="text-[#c5def0] leading-relaxed">
              Jelaskan bunyi aneh, getaran, lampu indikator, atau kondisi saat masalah muncul (misalnya saat dingin, macet, atau hujan).
            </p>
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-[#9bc4e2]">Contoh keluhan umum:</div>
              {EXAMPLE_PROMPTS[bikeType].map((ex) => (
                <button
                  key={ex}
                  onClick={() => runDiagnose(ex)}
                  className="w-full text-left px-3 py-2.5 rounded-lg border border-[rgba(148,197,255,0.16)] bg-[#0b192c]/70 text-[#d8ecfa] hover:border-[#38bdf8]/60 hover:bg-[#143052] transition-colors leading-relaxed"
                >
                  “{ex}”
                </button>
              ))}
            </div>
          </div>
        )}

        {loading && (
          <div className="p-6 rounded-lg border border-[rgba(148,197,255,0.16)] bg-[#0b192c] flex flex-col items-center justify-center text-center gap-2.5">
            <Loader2 className="w-6 h-6 text-[#38bdf8] animate-spin" />
            <div className="text-sm font-medium text-[#f0f7ff]">Menganalisa gejala kerusakan…</div>
            <p className="text-[11px] text-[#9bc4e2]">
              Memetakan kemungkinan penyebab ke komponen {BIKE_PROFILES[bikeType].label}
            </p>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-lg border border-[#ef4444]/45 bg-[#ef4444]/10 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[#ef4444] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold text-[#fecaca]">Diagnosa belum berhasil</div>
              <p className="text-[#fca5a5] leading-relaxed">{error}</p>
            </div>
          </div>
        )}

        {result && !loading && sev && (
          <div className="space-y-4">
            {/* Summary */}
            <div className="p-3.5 rounded-lg border border-[#38bdf8]/40 bg-[#0f2642] space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className={`inline-flex items-center gap-1 font-semibold ${sev.textClass}`}>
                  <SevIcon className="w-3.5 h-3.5" />
                  {sev.label}
                </span>
                <span className="text-[#9bc4e2] font-mono">
                  Profil {BIKE_PROFILES[result.bikeType].label}
                </span>
              </div>
              <p className="text-[13px] font-medium text-[#f0f7ff] leading-relaxed">
                {result.summary}
              </p>
              {result.conditionAnimation && result.conditionAnimation.effect !== 'normal' && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#f59e0b]/45 bg-[#1f1612] text-[11px] text-[#fde68a]">
                  <Flame className="w-3.5 h-3.5 text-[#f59e0b]" />
                  <span>Animasi kondisi: {result.conditionAnimation.statusLabel}</span>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  onClick={() => onLocateParts(result.relatedPartIds, result.recommendedSystem)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#38bdf8] text-[#071525] hover:bg-[#7dd3fc] transition-colors whitespace-nowrap"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  Sorot di Skema Visual
                </button>
                <button
                  onClick={() => onSaveAiRecord(result)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[rgba(148,197,255,0.28)] text-[#f0f7ff] hover:bg-[#163254] transition-colors whitespace-nowrap"
                >
                  {savedFeedback ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#22c55e]" />
                      Tersimpan
                    </>
                  ) : (
                    <>
                      <BookmarkCheck className="w-3.5 h-3.5" />
                      Simpan Riwayat
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Related Components (clickable) */}
            <section className="space-y-1.5">
              <h3 className="font-semibold text-[#f0f7ff]">Komponen Terkait (Klik untuk detail)</h3>
              <div className="flex flex-wrap gap-1.5">
                {result.relatedPartIds.map((id) => {
                  const p = PART_BY_ID[id];
                  if (!p) return null;
                  return (
                    <button
                      key={id}
                      onClick={() => onSelectPart(id)}
                      className="px-2.5 py-1.5 rounded-md border border-[#38bdf8]/45 bg-[#102948] text-[#e0f2fe] hover:bg-[#19406b] transition-colors text-[11px] font-medium whitespace-nowrap"
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Possible Causes */}
            <section className="space-y-1.5">
              <h3 className="font-semibold text-[#f0f7ff]">Kemungkinan Penyebab</h3>
              <div className="divide-y divide-[rgba(148,197,255,0.12)] border border-[rgba(148,197,255,0.14)] rounded-lg bg-[#0b192c]">
                {result.possibleCauses.map((cause) => (
                  <div key={cause.title} className="p-2.5 space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#f0f7ff]">{cause.title}</span>
                      <span className="font-mono text-[10px] text-[#7dd3fc] shrink-0">
                        {cause.likelihood}
                      </span>
                    </div>
                    <p className="text-[#9bc4e2] leading-relaxed">{cause.reason}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Inspection Steps */}
            <section className="space-y-1.5">
              <h3 className="font-semibold text-[#f0f7ff]">Langkah Pemeriksaan Mandiri</h3>
              <ol className="list-decimal pl-4 space-y-1 text-[#c5def0] leading-relaxed">
                {result.inspectionSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>

            {/* Repair Steps */}
            <section className="space-y-1.5">
              <h3 className="font-semibold text-[#f0f7ff]">Solusi Perbaikan</h3>
              <ol className="list-decimal pl-4 space-y-1 text-[#c5def0] leading-relaxed">
                {result.repairSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>

            {/* Workshop Advice */}
            <section className="p-3 rounded-lg border border-[rgba(148,197,255,0.16)] bg-[#0b192c] space-y-1">
              <div className="font-semibold text-[#f0f7ff]">Saran Bengkel</div>
              <p className="text-[#c5def0] leading-relaxed">{result.workshopAdvice}</p>
            </section>

            {/* Safety Warning */}
            <section className="p-3 rounded-lg border border-[#f59e0b]/40 bg-[#f59e0b]/8 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[#f59e0b] shrink-0 mt-0.5" />
              <p className="text-[#e7d6a5] leading-relaxed">{result.safetyWarning}</p>
            </section>

            {/* Web Grounding Sources */}
            {result.sources && result.sources.length > 0 && (
              <section className="p-3 rounded-lg border border-[rgba(148,197,255,0.16)] bg-[#0b192c] space-y-1.5">
                <div className="font-semibold text-[#7dd3fc] text-[11px]">Sumber Referensi</div>
                <div className="flex flex-col gap-1">
                  {result.sources
                    .filter((s) => isSafeUrl(s.url))
                    .map((s) => (
                      <a
                        key={s.url}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-[11px] text-[#9bc4e2] hover:text-[#38bdf8] truncate"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="truncate">{s.title}</span>
                      </a>
                    ))}
                </div>
              </section>
            )}
          </div>
        )}
      </div>

      {/* Prompt Input Footer */}
      <form
        onSubmit={handleSubmit}
        className="p-3.5 border-t border-[rgba(148,197,255,0.14)] bg-[#0f223b] space-y-2"
      >
        <label className="inline-flex items-center gap-1.5 text-[11px] text-[#9bc4e2] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={deepResearch}
            onChange={(e) => setDeepResearch(e.target.checked)}
            className="accent-[#38bdf8]"
          />
          <Globe className="w-3.5 h-3.5 text-[#38bdf8]" />
          Analisa mendalam dengan referensi web
        </label>
        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              result
                ? 'Tanya lanjutan tentang hasil diagnosa…'
                : 'Tulis gejala motor Anda di sini…'
            }
            disabled={loading}
            className="flex-1 min-w-0 px-3 py-2 text-xs rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] placeholder:text-[#6e99bc] focus:border-[#38bdf8] focus:outline-none disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={loading || query.trim().length < 4}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-[#38bdf8] text-[#071525] hover:bg-[#7dd3fc] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            Analisa
          </button>
        </div>
      </form>
    </div>
  );
}
