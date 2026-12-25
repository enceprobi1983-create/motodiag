import {FormEvent, useState} from 'react';
import {
  ChevronDown,
  ChevronUp,
  Database,
  ExternalLink,
  Globe,
  Loader2,
  RotateCcw,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import {BIKE_PROFILES} from '../data/motorcycleCatalog';
import {BikeSpecProfile, BikeType} from '../types';

interface BikeProfileBarProps {
  bikeType: BikeType;
  bikeSpec: BikeSpecProfile | null;
  garage: BikeSpecProfile[];
  onApplySpec: (spec: BikeSpecProfile) => void;
  onSelectSaved: (spec: BikeSpecProfile) => void;
  onDeleteSaved: (spec: BikeSpecProfile) => void;
  onClearSpec: () => void;
  onDiagnoseKnownIssue?: (issue: string) => void;
}

const QUICK_MODELS: Array<{brand: string; model: string; year: string; type: BikeType}> = [
  {brand: 'Honda', model: 'Vario 160 ABS', year: '2024', type: 'matic'},
  {brand: 'Yamaha', model: 'NMAX 155 Connected', year: '2023', type: 'matic'},
  {brand: 'Honda', model: 'Supra X 125 FI', year: '2022', type: 'bebek'},
  {brand: 'Yamaha', model: 'YZF-R15 V4', year: '2023', type: 'sport'},
];

function isSafeExternalUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function BikeProfileBar({
  bikeType,
  bikeSpec,
  garage,
  onApplySpec,
  onSelectSaved,
  onDeleteSaved,
  onClearSpec,
  onDiagnoseKnownIssue,
}: BikeProfileBarProps) {
  const [editing, setEditing] = useState(!bikeSpec);
  const [expanded, setExpanded] = useState(false);
  const [showGarage, setShowGarage] = useState(false);

  const [brand, setBrand] = useState(bikeSpec?.brand ?? '');
  const [model, setModel] = useState(bikeSpec?.model ?? '');
  const [year, setYear] = useState(bikeSpec?.year ?? '');
  const [deepResearch, setDeepResearch] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBikeProfile = async (
    targetBrand: string,
    targetModel: string,
    targetYear: string,
    hintType: BikeType,
  ) => {
    const cleanBrand = targetBrand.trim();
    const cleanModel = targetModel.trim();
    const cleanYear = targetYear.trim();
    if ((cleanBrand.length < 2 && cleanModel.length < 2) || loading) return;

    setLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/bike-profile', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          brand: cleanBrand,
          model: cleanModel,
          year: cleanYear,
          bikeType: hintType,
          deepResearch,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Tidak dapat memuat spesifikasi resmi motor saat ini.');
        return;
      }
      onApplySpec(data as BikeSpecProfile);
      setBrand(data.brand || cleanBrand);
      setModel(data.model || cleanModel);
      setYear(data.year || cleanYear);
      setEditing(false);
      setExpanded(true);
      setShowGarage(false);
    } catch {
      setError('Gagal terhubung ke server AI. Periksa koneksi lalu coba kembali.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    fetchBikeProfile(brand, model, year, bikeType);
  };

  const handleQuickPick = (preset: (typeof QUICK_MODELS)[number]) => {
    setBrand(preset.brand);
    setModel(preset.model);
    setYear(preset.year);
    fetchBikeProfile(preset.brand, preset.model, preset.year, preset.type);
  };

  const specRows: Array<{label: string; value: string; mono?: boolean}> = bikeSpec
    ? [
        {label: 'Mesin', value: bikeSpec.engine},
        {label: 'Sistem BBM', value: bikeSpec.fuelSystem},
        {label: 'Transmisi', value: bikeSpec.transmission},
        {label: 'Pendingin', value: bikeSpec.coolingSystem},
        {label: 'Tenaga Maks.', value: bikeSpec.maxPower, mono: true},
        {label: 'Torsi Maks.', value: bikeSpec.maxTorque, mono: true},
        {label: 'Oli Mesin', value: bikeSpec.oilCapacity, mono: true},
        {label: 'Oli Gardan', value: bikeSpec.gearOilCapacity, mono: true},
        {label: 'Busi Standar', value: bikeSpec.sparkPlug, mono: true},
        {label: 'Aki Standar', value: bikeSpec.battery, mono: true},
        {label: 'Rem Depan', value: bikeSpec.brakeFront},
        {label: 'Rem Belakang', value: bikeSpec.brakeRear},
        {label: 'Ban Depan', value: bikeSpec.tireFront, mono: true},
        {label: 'Ban Belakang', value: bikeSpec.tireRear, mono: true},
        {label: 'Tangki Bensin', value: bikeSpec.fuelTank, mono: true},
        {label: 'Berat Resmi', value: bikeSpec.curbWeight, mono: true},
      ]
    : [];

  const visualTags: string[] = [];
  if (bikeSpec?.visualSpec) {
    const v = bikeSpec.visualSpec;
    visualTags.push(v.valveTrain);
    visualTags.push(`${v.cylinders} Silinder`);
    visualTags.push(v.fuelSystemType === 'carburetor' ? 'Karburator' : 'Injeksi');
    if (v.hasRadiator) visualTags.push('Radiator');
    if (v.hasRearDisc) visualTags.push('Cakram Belakang');
    if (v.hasAbs) visualTags.push('ABS');
  }

  return (
    <section
      aria-label="Identitas, database, dan spesifikasi resmi motor"
      className="rounded-xl border border-[rgba(148,197,255,0.2)] bg-[#10243e]/95 overflow-hidden"
    >
      {/* Collapsed Active Bar */}
      {bikeSpec && !editing && (
        <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#f0f7ff]">
              <Wrench className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />
              <span className="truncate">
                {bikeSpec.brand} {bikeSpec.model}
                {bikeSpec.year && bikeSpec.year !== '-' ? ` (${bikeSpec.year})` : ''}
              </span>
            </span>
            <span className="hidden md:inline text-[11px] font-mono text-[#7dd3fc] tabular-nums">
              {BIKE_PROFILES[bikeSpec.detectedType].label} · Oli {bikeSpec.oilCapacity} · Busi {bikeSpec.sparkPlug}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {garage.length > 0 && (
              <button
                type="button"
                onClick={() => setShowGarage((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[rgba(148,197,255,0.22)] bg-[#0b192c] text-[11px] font-medium text-[#c5def0] hover:bg-[#163254] transition-colors whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5 text-[#38bdf8]" />
                Database ({garage.length})
              </button>
            )}
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#38bdf8]/40 bg-[#0b192c] text-[11px] font-medium text-[#e0f2fe] hover:bg-[#16385f] transition-colors whitespace-nowrap"
            >
              {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {expanded ? 'Tutup Spek' : 'Detail Spek'}
            </button>
            <button
              type="button"
              onClick={() => {
                setBrand(bikeSpec.brand);
                setModel(bikeSpec.model);
                setYear(bikeSpec.year);
                setError(null);
                setEditing(true);
              }}
              className="px-2.5 py-1.5 rounded-md border border-[rgba(148,197,255,0.22)] text-[11px] font-medium text-[#9bc4e2] hover:text-[#f0f7ff] hover:bg-[#163254] transition-colors whitespace-nowrap"
            >
              Ganti Motor
            </button>
          </div>
        </div>
      )}

      {/* Search / Input Form */}
      {(!bikeSpec || editing) && (
        <form onSubmit={handleSubmit} className="px-4 py-3 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold text-[#f0f7ff]">
              Database &amp; Spesifikasi Resmi Motor (Merek &amp; Model)
            </div>
            <div className="flex items-center gap-3">
              {garage.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowGarage((v) => !v)}
                  className="inline-flex items-center gap-1 text-[11px] text-[#7dd3fc] hover:text-[#f0f7ff]"
                >
                  <Database className="w-3.5 h-3.5" />
                  Tersimpan ({garage.length})
                </button>
              )}
              {bikeSpec && (
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-[#9bc4e2] hover:text-[#f0f7ff]"
                >
                  <X className="w-3.5 h-3.5" />
                  Batal
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Merek (cth. Honda, Yamaha, Kawasaki)"
              disabled={loading}
              maxLength={60}
              className="sm:col-span-3 px-3 py-2 text-xs rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] placeholder:text-[#6e99bc] focus:border-[#38bdf8] focus:outline-none disabled:opacity-60"
            />
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="Model / tipe (cth. Vario 160 ABS, NMAX 155)"
              disabled={loading}
              maxLength={80}
              className="sm:col-span-5 px-3 py-2 text-xs rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] placeholder:text-[#6e99bc] focus:border-[#38bdf8] focus:outline-none disabled:opacity-60"
            />
            <input
              type="text"
              value={year}
              onChange={(e) => setYear(e.target.value)}
              placeholder="Tahun (opsional)"
              disabled={loading}
              maxLength={20}
              className="sm:col-span-2 px-3 py-2 text-xs rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] placeholder:text-[#6e99bc] focus:border-[#38bdf8] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || (brand.trim().length < 2 && model.trim().length < 2)}
              className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md bg-[#38bdf8] text-[#071525] hover:bg-[#7dd3fc] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
              {loading ? 'Mencari…' : 'Cek Spek AI'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[#7fa9cc]">Contoh cepat:</span>
              {QUICK_MODELS.map((preset) => (
                <button
                  key={`${preset.brand}-${preset.model}`}
                  type="button"
                  disabled={loading}
                  onClick={() => handleQuickPick(preset)}
                  className="px-2 py-1 rounded border border-[rgba(148,197,255,0.18)] bg-[#0b192c]/80 text-[#c5def0] hover:border-[#38bdf8]/60 hover:text-[#f0f7ff] transition-colors disabled:opacity-50"
                >
                  {preset.brand} {preset.model}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 text-[#9bc4e2] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={deepResearch}
                onChange={(e) => setDeepResearch(e.target.checked)}
                className="accent-[#38bdf8]"
              />
              <Globe className="w-3.5 h-3.5 text-[#38bdf8]" />
              Riset multi-sumber web
            </label>
          </div>

          {error && <p className="text-[11px] text-[#fca5a5]">{error}</p>}
        </form>
      )}

      {/* Saved Garage / Motorcycle Database Drawer */}
      {showGarage && garage.length > 0 && (
        <div className="px-4 py-3 border-t border-[rgba(148,197,255,0.14)] bg-[#0a182b] space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-[#7dd3fc] text-[11px]">
              Database Motor Tersimpan di Perangkat Ini
            </span>
            <button
              type="button"
              onClick={() => setShowGarage(false)}
              className="text-[11px] text-[#9bc4e2] hover:text-[#f0f7ff]"
            >
              Tutup
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {garage.map((item) => {
              const key = `${item.brand}|${item.model}|${item.year}`.toLowerCase();
              const isCurrent =
                bikeSpec &&
                `${bikeSpec.brand}|${bikeSpec.model}|${bikeSpec.year}`.toLowerCase() === key;
              return (
                <div
                  key={key}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border ${
                    isCurrent
                      ? 'border-[#38bdf8] bg-[#16385f]/70'
                      : 'border-[rgba(148,197,255,0.14)] bg-[#10243e]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSaved(item);
                      setEditing(false);
                      setShowGarage(false);
                      setExpanded(true);
                    }}
                    className="text-left min-w-0 flex-1"
                  >
                    <div className="font-semibold text-[#f0f7ff] truncate">
                      {item.brand} {item.model}
                    </div>
                    <div className="text-[10px] font-mono text-[#9bc4e2] truncate">
                      {BIKE_PROFILES[item.detectedType].label} · {item.year}
                    </div>
                  </button>
                  <button
                    type="button"
                    title="Hapus dari database"
                    onClick={() => onDeleteSaved(item)}
                    className="p-1 text-[#7fa9cc] hover:text-[#fca5a5] transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Expanded Official Specification Grid */}
      {bikeSpec && expanded && !editing && (
        <div className="px-4 pb-4 pt-3 border-t border-[rgba(148,197,255,0.14)] bg-[#0b192c]/70 space-y-3 text-xs">
          {bikeSpec.summary && (
            <p className="text-[#d8ecfa] leading-relaxed">{bikeSpec.summary}</p>
          )}

          {visualTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
              <span className="text-[#7fa9cc]">Konfigurasi diagram aktif:</span>
              {visualTags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 rounded border border-[#38bdf8]/35 bg-[#102948] text-[#7dd3fc]"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {specRows.map((row) => (
              <div
                key={row.label}
                className="p-2.5 rounded-lg border border-[rgba(148,197,255,0.12)] bg-[#0d1f36]"
              >
                <div className="text-[10px] text-[#8ab4d6]">{row.label}</div>
                <div
                  className={`text-[11px] font-medium text-[#f0f7ff] mt-0.5 leading-snug ${
                    row.mono ? 'font-mono tabular-nums' : ''
                  }`}
                >
                  {row.value}
                </div>
              </div>
            ))}
          </div>

          {bikeSpec.knownIssues && bikeSpec.knownIssues.length > 0 && (
            <div className="p-3 rounded-lg border border-[#f59e0b]/30 bg-[#1a2232] space-y-2">
              <div className="font-semibold text-[#fcd34d] text-[11px]">
                Penyakit / Keluhan Umum Model Ini (Klik untuk analisa)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {bikeSpec.knownIssues.map((issue) => (
                  <button
                    key={issue}
                    type="button"
                    onClick={() => onDiagnoseKnownIssue?.(issue)}
                    className="text-left px-2.5 py-1.5 rounded-md border border-[#f59e0b]/35 bg-[#0d1f36] text-[11px] text-[#fde68a] hover:bg-[#2a2b36] transition-colors"
                  >
                    {issue}
                  </button>
                ))}
              </div>
            </div>
          )}

          {bikeSpec.commonNotes.length > 0 && (
            <div className="p-3 rounded-lg border border-[rgba(148,197,255,0.14)] bg-[#0d1f36] space-y-1.5">
              <div className="font-semibold text-[#7dd3fc] text-[11px]">
                Catatan Teknis Khas Model Ini
              </div>
              <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#c5def0] leading-relaxed">
                {bikeSpec.commonNotes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#8ab4d6]">
            <div className="space-y-1">
              {bikeSpec.confidenceNote && <p>{bikeSpec.confidenceNote}</p>}
              {bikeSpec.sources.length > 0 && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="text-[#7fa9cc]">Sumber referensi:</span>
                  {bikeSpec.sources
                    .filter((s) => isSafeExternalUrl(s.url))
                    .map((s) => (
                      <a
                        key={s.url}
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#7dd3fc] hover:underline"
                      >
                        {s.title}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onClearSpec();
                setBrand('');
                setModel('');
                setYear('');
                setExpanded(false);
                setEditing(true);
              }}
              className="inline-flex items-center gap-1 text-[11px] text-[#9bc4e2] hover:text-[#fca5a5] transition-colors shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              Reset ke Umum
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
