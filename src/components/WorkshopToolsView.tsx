import {useState} from 'react';
import {AlertTriangle, Gauge, ListChecks, Zap} from 'lucide-react';
import {BikeSpecProfile, BikeType, WorkshopTab} from '../types';
import {WorkshopProgressMap} from '../utils/storage';
import {MilDecoderPanel} from './MilDecoderPanel';
import {RatioCalculatorPanel} from './RatioCalculatorPanel';
import {WiringDiagramPanel} from './WiringDiagramPanel';
import {WorkshopChecklistPanel} from './WorkshopChecklistPanel';

interface WorkshopToolsViewProps {
  bikeType: BikeType;
  bikeSpec: BikeSpecProfile | null;
  progress: WorkshopProgressMap;
  onChangeProgress: (next: WorkshopProgressMap) => void;
  workshopMode: boolean;
  onToggleWorkshopMode: () => void;
  onLocatePart: (partId: string) => void;
}

const TABS: Array<{id: WorkshopTab; label: string; icon: typeof Zap}> = [
  {id: 'kelistrikan', label: 'Skema Kelistrikan', icon: Zap},
  {id: 'mil', label: 'Kode Kedipan MIL', icon: AlertTriangle},
  {id: 'kalkulator', label: 'Kalkulator CVT & Gir', icon: Gauge},
  {id: 'checklist', label: 'Mode Bengkel', icon: ListChecks},
];

export function WorkshopToolsView({
  bikeType,
  bikeSpec,
  progress,
  onChangeProgress,
  workshopMode,
  onToggleWorkshopMode,
  onLocatePart,
}: WorkshopToolsViewProps) {
  const [tab, setTab] = useState<WorkshopTab>('kelistrikan');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-wide text-[#f0f7ff]">
            Alat &amp; Referensi Bengkel
          </h1>
          <p className="text-xs text-[#9bc4e2]">
            Jalur kabel &amp; multimeter, penerjemah kode MIL/DTC, kalkulator setelan, dan checklist bongkar layar lebar
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.2)] overflow-x-auto blueprint-scroll">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#38bdf8] text-[#071525]'
                    : 'text-[#9bc4e2] hover:text-[#f0f7ff]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'kelistrikan' && (
        <WiringDiagramPanel bikeSpec={bikeSpec} onLocatePart={onLocatePart} />
      )}
      {tab === 'mil' && (
        <MilDecoderPanel bikeSpec={bikeSpec} onLocatePart={onLocatePart} />
      )}
      {tab === 'kalkulator' && <RatioCalculatorPanel bikeType={bikeType} />}
      {tab === 'checklist' && (
        <WorkshopChecklistPanel
          bikeType={bikeType}
          progress={progress}
          onChangeProgress={onChangeProgress}
          workshopMode={workshopMode}
          onToggleWorkshopMode={onToggleWorkshopMode}
        />
      )}
    </div>
  );
}
