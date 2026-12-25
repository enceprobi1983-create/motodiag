import {useMemo, useState} from 'react';
import {
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  MapPin,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import {BIKE_PROFILES, PART_BY_ID, SEVERITY_META} from '../data/motorcycleCatalog';
import {BikeSpecProfile, BikeType, DiagnosisRecord, MechanicKnowledgeEntry, ServiceItem} from '../types';
import {MechanicMemoryPanel} from './MechanicMemoryPanel';

interface ServiceAndHistoryViewProps {
  bikeType: BikeType;
  bikeSpec: BikeSpecProfile | null;
  odometer: number;
  onChangeOdometer: (km: number) => void;
  serviceItems: ServiceItem[];
  onToggleServiceChecked: (id: string) => void;
  onMarkServicedToday: (id: string) => void;
  history: DiagnosisRecord[];
  onToggleRecordStatus: (id: string) => void;
  onDeleteRecord: (id: string) => void;
  onOpenPartsInVisual: (partIds: string[], bikeType: BikeType) => void;
  mechanicNotes: MechanicKnowledgeEntry[];
  onAddMechanicNote: (entry: MechanicKnowledgeEntry) => void;
  onDeleteMechanicNote: (id: string) => void;
}

export function ServiceAndHistoryView({
  bikeType,
  bikeSpec,
  odometer,
  onChangeOdometer,
  serviceItems,
  onToggleServiceChecked,
  onMarkServicedToday,
  history,
  onToggleRecordStatus,
  onDeleteRecord,
  onOpenPartsInVisual,
  mechanicNotes,
  onAddMechanicNote,
  onDeleteMechanicNote,
}: ServiceAndHistoryViewProps) {
  const [serviceFilter, setServiceFilter] = useState<'all' | 'due' | 'done'>('all');

  const relevantServices = useMemo(
    () => serviceItems.filter((item) => item.bikeTypes.includes(bikeType)),
    [serviceItems, bikeType],
  );

  const enrichedServices = useMemo(() => {
    return relevantServices.map((item) => {
      const nextDueKm = item.lastServicedKm + item.intervalKm;
      const remainingKm = nextDueKm - odometer;
      const isDue = remainingKm <= 500;
      const isOverdue = remainingKm < 0;
      return {...item, nextDueKm, remainingKm, isDue, isOverdue};
    });
  }, [relevantServices, odometer]);

  const filteredServices = useMemo(() => {
    if (serviceFilter === 'due') return enrichedServices.filter((s) => s.isDue && !s.checked);
    if (serviceFilter === 'done') return enrichedServices.filter((s) => s.checked);
    return enrichedServices;
  }, [enrichedServices, serviceFilter]);

  const dueCount = enrichedServices.filter((s) => s.isDue && !s.checked).length;
  const doneCount = enrichedServices.filter((s) => s.checked).length;
  const progressPct =
    relevantServices.length > 0 ? Math.round((doneCount / relevantServices.length) * 100) : 0;

  return (
    <div className="space-y-8">
      {/* Top summary row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-[rgba(148,197,255,0.16)] bg-[#10243e] space-y-1.5">
          <label htmlFor="odometer-input" className="text-xs text-[#9bc4e2]">
            Odometer Saat Ini ({BIKE_PROFILES[bikeType].label})
          </label>
          <div className="flex items-center gap-2">
            <input
              id="odometer-input"
              type="number"
              min={0}
              max={999999}
              step={100}
              value={odometer}
              onChange={(e) => {
                const next = Number(e.target.value);
                if (Number.isFinite(next) && next >= 0) onChangeOdometer(next);
              }}
              className="w-full px-3 py-1.5 rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.24)] font-mono text-lg font-semibold text-[#f0f7ff] tabular-nums focus:border-[#38bdf8] focus:outline-none"
            />
            <span className="font-mono text-xs text-[#9bc4e2] shrink-0">km</span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[rgba(148,197,255,0.16)] bg-[#10243e] flex flex-col justify-between">
          <span className="text-xs text-[#9bc4e2]">Perlu Perhatian Segera</span>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="font-mono text-2xl font-semibold text-[#fcd34d] tabular-nums">
              {dueCount}
            </span>
            <span className="text-xs text-[#9bc4e2]">item mendekati / lewat jadwal</span>
          </div>
        </div>

        <div className="p-4 rounded-xl border border-[rgba(148,197,255,0.16)] bg-[#10243e] flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#9bc4e2]">Progres Cek Servis</span>
            <span className="font-mono text-[#7dd3fc] tabular-nums">{progressPct}%</span>
          </div>
          <div className="h-2 w-full rounded-full bg-[#0b192c] overflow-hidden">
            <div
              className="h-full bg-[#38bdf8] transition-all duration-300"
              style={{width: `${progressPct}%`}}
            />
          </div>
          <span className="text-[11px] text-[#9bc4e2] tabular-nums">
            {doneCount} dari {relevantServices.length} item telah dicek
          </span>
        </div>
      </div>

      {/* Main Split: Periodic Service Checklist + Diagnosis History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Service Checklist */}
        <section className="lg:col-span-7 rounded-xl border border-[rgba(148,197,255,0.18)] bg-[#10243e] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-[rgba(148,197,255,0.14)]">
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-wide text-[#f0f7ff]">
                Daftar Cek Servis Berkala
              </h2>
              <p className="text-xs text-[#9bc4e2]">
                Data tersimpan otomatis di peramban ini · Profil {BIKE_PROFILES[bikeType].label}
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.14)]">
              {(
                [
                  {id: 'all', label: 'Semua'},
                  {id: 'due', label: 'Waktunya Cek'},
                  {id: 'done', label: 'Selesai'},
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setServiceFilter(tab.id)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                    serviceFilter === tab.id
                      ? 'bg-[#38bdf8] text-[#071525]'
                      : 'text-[#9bc4e2] hover:text-[#f0f7ff]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[rgba(148,197,255,0.12)]">
            {filteredServices.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#9bc4e2]">
                Tidak ada item servis pada filter ini.
              </div>
            ) : (
              filteredServices.map((item) => {
                const statusColor = item.checked
                  ? 'text-[#6ee7b7]'
                  : item.isOverdue
                    ? 'text-[#fca5a5]'
                    : item.isDue
                      ? 'text-[#fcd34d]'
                      : 'text-[#9bc4e2]';

                return (
                  <div
                    key={item.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-[#132b4a] transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        onClick={() => onToggleServiceChecked(item.id)}
                        aria-label={`Tandai ${item.name}`}
                        className={`mt-0.5 w-5 h-5 rounded shrink-0 flex items-center justify-center border transition-colors ${
                          item.checked
                            ? 'bg-[#22c55e] border-[#22c55e] text-[#052e16]'
                            : 'border-[rgba(148,197,255,0.38)] bg-[#0b192c] hover:border-[#38bdf8]'
                        }`}
                      >
                        {item.checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </button>

                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`text-sm font-semibold ${
                              item.checked ? 'text-[#9bc4e2] line-through' : 'text-[#f0f7ff]'
                            }`}
                          >
                            {item.name}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono tabular-nums text-[#9bc4e2]">
                          <span>Tiap {item.intervalKm.toLocaleString('id-ID')} km</span>
                          <span aria-hidden="true">·</span>
                          <span>Terakhir {item.lastServicedKm.toLocaleString('id-ID')} km</span>
                          <span aria-hidden="true">·</span>
                          <span className={`inline-flex items-center gap-1 font-sans font-medium ${statusColor}`}>
                            {item.checked ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" /> Selesai dicek
                              </>
                            ) : item.isOverdue ? (
                              <>
                                <ShieldAlert className="w-3 h-3" /> Lewat {Math.abs(item.remainingKm).toLocaleString('id-ID')} km
                              </>
                            ) : item.isDue ? (
                              <>
                                <AlertTriangle className="w-3 h-3" /> Sisa {item.remainingKm.toLocaleString('id-ID')} km
                              </>
                            ) : (
                              <>
                                <CalendarClock className="w-3 h-3" /> Sisa {item.remainingKm.toLocaleString('id-ID')} km
                              </>
                            )}
                          </span>
                        </div>
                        <p className="text-xs text-[#b5d4ec] leading-relaxed">{item.actionNote}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pl-8 sm:pl-0 shrink-0">
                      <button
                        onClick={() => onMarkServicedToday(item.id)}
                        className="px-2.5 py-1.5 text-[11px] font-medium rounded border border-[rgba(148,197,255,0.22)] text-[#e0f2fe] hover:bg-[#1a3a61] transition-colors whitespace-nowrap"
                      >
                        Reset ke {odometer.toLocaleString('id-ID')} km
                      </button>
                      <button
                        onClick={() => onOpenPartsInVisual([item.relatedPartId], bikeType)}
                        className="p-1.5 rounded border border-[rgba(148,197,255,0.22)] text-[#7dd3fc] hover:bg-[#1a3a61] transition-colors"
                        title="Lihat lokasi komponen di diagram"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Saved Diagnosis History */}
        <section className="lg:col-span-5 rounded-xl border border-[rgba(148,197,255,0.18)] bg-[#10243e] overflow-hidden">
          <div className="px-5 py-4 border-b border-[rgba(148,197,255,0.14)]">
            <h2 className="font-display text-2xl font-semibold tracking-wide text-[#f0f7ff]">
              Riwayat Diagnosa
            </h2>
            <p className="text-xs text-[#9bc4e2]">
              {history.length} catatan tersimpan dari inspeksi, gejala, dan AI
            </p>
          </div>

          <div className="divide-y divide-[rgba(148,197,255,0.12)] max-h-[600px] overflow-y-auto blueprint-scroll">
            {history.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-[#e0f2fe]">Belum ada riwayat tersimpan</p>
                <p className="text-xs text-[#9bc4e2] leading-relaxed">
                  Saat Anda mengecek komponen atau meminta analisa AI, tekan tombol Simpan agar riwayat kerusakan tercatat di sini.
                </p>
              </div>
            ) : (
              history.map((rec) => {
                const sev = SEVERITY_META[rec.severity];
                const dateLabel = new Date(rec.createdAt).toLocaleDateString('id-ID', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                });
                const sourceLabel =
                  rec.source === 'ai'
                    ? 'Tanya AI'
                    : rec.source === 'gejala'
                      ? 'Gejala Terpandu'
                      : 'Inspeksi Visual';
                const partNames = rec.partIds
                  .map((id) => PART_BY_ID[id]?.name.split(' (')[0])
                  .filter(Boolean)
                  .join(', ');

                return (
                  <div key={rec.id} className="p-4 space-y-2 hover:bg-[#132b4a] transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <div className="text-sm font-semibold text-[#f0f7ff] leading-snug">
                          {rec.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#9bc4e2]">
                          <span>{dateLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{rec.bikeLabel || BIKE_PROFILES[rec.bikeType].label}</span>
                          <span aria-hidden="true">·</span>
                          <span>{sourceLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span className={sev.textClass}>{sev.shortLabel}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => onDeleteRecord(rec.id)}
                        className="p-1.5 rounded text-[#9bc4e2] hover:text-[#fca5a5] hover:bg-[#ef4444]/10 transition-colors shrink-0"
                        title="Hapus catatan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-xs text-[#c5def0] leading-relaxed">{rec.summary}</p>
                    {partNames && (
                      <div className="text-[11px] font-mono text-[#7dd3fc]">
                        Komponen: {partNames}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        onClick={() => onToggleRecordStatus(rec.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium rounded border transition-colors ${
                          rec.status === 'selesai'
                            ? 'border-[#22c55e]/45 text-[#6ee7b7] bg-[#22c55e]/10'
                            : 'border-[#f59e0b]/40 text-[#fcd34d] bg-[#f59e0b]/10'
                        }`}
                      >
                        {rec.status === 'selesai' ? (
                          <>
                            <CheckCircle2 className="w-3 h-3" /> Selesai Diperbaiki
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3 h-3" /> Perlu Dicek
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => onOpenPartsInVisual(rec.partIds, rec.bikeType)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7dd3fc] hover:underline whitespace-nowrap"
                      >
                        <MapPin className="w-3 h-3" />
                        Tampilkan di Skema
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Real Mechanic Field Knowledge & AI Memory */}
      <MechanicMemoryPanel
        bikeType={bikeType}
        bikeSpec={bikeSpec}
        entries={mechanicNotes}
        onAddEntry={onAddMechanicNote}
        onDeleteEntry={onDeleteMechanicNote}
      />
    </div>
  );
}
