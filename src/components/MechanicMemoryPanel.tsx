import {FormEvent, useMemo, useState} from 'react';
import {BrainCircuit, Plus, Trash2, Wrench} from 'lucide-react';
import {BIKE_PROFILES, COMPONENT_PARTS, PART_BY_ID} from '../data/motorcycleCatalog';
import {BikeSpecProfile, BikeType, MechanicKnowledgeEntry} from '../types';

interface MechanicMemoryPanelProps {
  bikeType: BikeType;
  bikeSpec: BikeSpecProfile | null;
  entries: MechanicKnowledgeEntry[];
  onAddEntry: (entry: MechanicKnowledgeEntry) => void;
  onDeleteEntry: (id: string) => void;
}

export function MechanicMemoryPanel({
  bikeType,
  bikeSpec,
  entries,
  onAddEntry,
  onDeleteEntry,
}: MechanicMemoryPanelProps) {
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(entries.length === 0);

  const defaultBikeLabel = bikeSpec
    ? `${bikeSpec.brand} ${bikeSpec.model}${bikeSpec.year && bikeSpec.year !== '-' ? ` (${bikeSpec.year})` : ''}`
    : BIKE_PROFILES[bikeType].label;

  const [partId, setPartId] = useState('busi');
  const [bikeLabel, setBikeLabel] = useState(defaultBikeLabel);
  const [symptom, setSymptom] = useState('');
  const [rootCause, setRootCause] = useState('');
  const [solution, setSolution] = useState('');
  const [specMeasurement, setSpecMeasurement] = useState('');
  const [mechanicName, setMechanicName] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) => {
      const partName = PART_BY_ID[e.partId]?.name.toLowerCase() ?? '';
      return (
        e.bikeLabel.toLowerCase().includes(q) ||
        e.symptom.toLowerCase().includes(q) ||
        e.solution.toLowerCase().includes(q) ||
        e.rootCause.toLowerCase().includes(q) ||
        e.mechanicName.toLowerCase().includes(q) ||
        partName.includes(q)
      );
    });
  }, [entries, search]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!symptom.trim() || !solution.trim()) return;
    const entry: MechanicKnowledgeEntry = {
      id: `mk_${Date.now()}`,
      createdAt: new Date().toISOString(),
      bikeType,
      bikeLabel: bikeLabel.trim() || defaultBikeLabel,
      partId,
      symptom: symptom.trim().slice(0, 200),
      rootCause: rootCause.trim().slice(0, 200),
      solution: solution.trim().slice(0, 320),
      specMeasurement: specMeasurement.trim().slice(0, 120) || undefined,
      mechanicName: mechanicName.trim().slice(0, 60) || 'Mekanik Bengkel',
    };
    onAddEntry(entry);
    setSymptom('');
    setRootCause('');
    setSolution('');
    setSpecMeasurement('');
    setShowForm(false);
  };

  return (
    <section className="rounded-xl border border-[rgba(148,197,255,0.2)] bg-[#10243e] overflow-hidden">
      <div className="px-5 py-4 border-b border-[rgba(148,197,255,0.14)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl font-semibold tracking-wide text-[#f0f7ff] inline-flex items-center gap-2">
            <BrainCircuit className="w-5 h-5 text-[#38bdf8]" />
            Ingatan &amp; Catatan Mekanik Sungguhan
          </h2>
          <p className="text-xs text-[#9bc4e2] mt-0.5">
            {entries.length} solusi lapangan tersimpan — otomatis dijadikan referensi prioritas oleh Mekanik AI
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setBikeLabel(defaultBikeLabel);
            setShowForm((v) => !v);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-[#38bdf8] text-[#071525] hover:bg-[#7dd3fc] transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          {showForm ? 'Tutup Form' : 'Tambah Solusi Mekanik'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 border-b border-[rgba(148,197,255,0.14)] bg-[#0b192c]/70 space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] text-[#9bc4e2]">Merek / Model Motor</label>
              <input
                type="text"
                value={bikeLabel}
                onChange={(e) => setBikeLabel(e.target.value)}
                placeholder="cth. Honda Vario 160 ABS"
                className="w-full px-3 py-2 rounded-md bg-[#10243e] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-[#9bc4e2]">Komponen Terkait</label>
              <select
                value={partId}
                onChange={(e) => setPartId(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#10243e] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
              >
                {COMPONENT_PARTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-[#9bc4e2]">Nama Mekanik / Bengkel</label>
              <input
                type="text"
                value={mechanicName}
                onChange={(e) => setMechanicName(e.target.value)}
                placeholder="cth. Pak Budi - Bengkel Jaya"
                className="w-full px-3 py-2 rounded-md bg-[#10243e] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] text-[#9bc4e2]">Gejala / Keluhan *</label>
              <input
                type="text"
                required
                value={symptom}
                onChange={(e) => setSymptom(e.target.value)}
                placeholder="cth. Gredeg parah saat tarikan awal 20-40 km/jam"
                className="w-full px-3 py-2 rounded-md bg-[#10243e] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-[#9bc4e2]">Penyebab Nyata di Lapangan</label>
              <input
                type="text"
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
                placeholder="cth. Debu menumpuk + mangkok ganda gosong/licin"
                className="w-full px-3 py-2 rounded-md bg-[#10243e] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] text-[#9bc4e2]">Solusi Terbukti yang Berhasil *</label>
              <textarea
                required
                rows={2}
                value={solution}
                onChange={(e) => setSolution(e.target.value)}
                placeholder="Jelaskan tindakan perbaikan, urutan, atau part pengganti yang terbukti menyelesaikan masalah…"
                className="w-full px-3 py-2 rounded-md bg-[#10243e] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-[#9bc4e2]">Ukuran / Torsi / Kode Part</label>
              <textarea
                rows={2}
                value={specMeasurement}
                onChange={(e) => setSpecMeasurement(e.target.value)}
                placeholder="cth. Roller 15g, celah busi 0,8 mm, torsi 59 Nm"
                className="w-full px-3 py-2 rounded-md bg-[#10243e] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-md bg-[#22c55e] text-[#052e16] hover:bg-[#4ade80] transition-colors"
            >
              Simpan ke Ingatan AI
            </button>
          </div>
        </form>
      )}

      <div className="p-4 border-b border-[rgba(148,197,255,0.1)]">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari berdasarkan merek motor, komponen, gejala, atau nama mekanik…"
          className="w-full px-3 py-2 text-xs rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.18)] text-[#f0f7ff] placeholder:text-[#6e99bc] focus:border-[#38bdf8] focus:outline-none"
        />
      </div>

      <div className="divide-y divide-[rgba(148,197,255,0.12)] max-h-[380px] overflow-y-auto blueprint-scroll">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#9bc4e2] space-y-1">
            <p className="font-medium text-[#e0f2fe]">Belum ada catatan mekanik yang cocok</p>
            <p>Tambahkan penyelesaian nyata dari bengkel agar AI semakin tepat saat mendiagnosa.</p>
          </div>
        ) : (
          filtered.map((entry) => {
            const part = PART_BY_ID[entry.partId];
            return (
              <div key={entry.id} className="p-4 space-y-1.5 text-xs hover:bg-[#132b4a] transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[#f0f7ff]">
                      <Wrench className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
                      <span>{entry.symptom}</span>
                    </div>
                    <div className="text-[11px] font-mono text-[#7dd3fc]">
                      {entry.bikeLabel}
                      {part ? ` · ${part.name.split(' (')[0]}` : ''}
                      {` · ${entry.mechanicName}`}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    title="Hapus catatan"
                    className="p-1.5 rounded text-[#9bc4e2] hover:text-[#fca5a5] hover:bg-[#ef4444]/10 transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                {entry.rootCause && (
                  <p className="text-[#9bc4e2]">
                    <span className="font-semibold text-[#e0f2fe]">Penyebab:</span> {entry.rootCause}
                  </p>
                )}
                <p className="text-[#d8ecfa] leading-relaxed">
                  <span className="font-semibold text-[#6ee7b7]">Solusi terbukti:</span> {entry.solution}
                </p>
                {entry.specMeasurement && (
                  <p className="font-mono text-[11px] text-[#fcd34d]">
                    Ukuran/acuan: {entry.specMeasurement}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
