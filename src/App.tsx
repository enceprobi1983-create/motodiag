import {useEffect, useMemo, useState} from 'react';
import {Box, Check, Layers, ScanLine} from 'lucide-react';
import {AiDiagnosePanel} from './components/AiDiagnosePanel';
import {BikeProfileBar} from './components/BikeProfileBar';
import {Blueprint2DViewer} from './components/Blueprint2DViewer';
import {CutawayViewer} from './components/CutawayViewer';
import {MechanicChatbot} from './components/MechanicChatbot';
import {Motorcycle3DViewer} from './components/Motorcycle3DViewer';
import {PartDetailDrawer} from './components/PartDetailDrawer';
import {ServiceAndHistoryView} from './components/ServiceAndHistoryView';
import {SymptomPanel} from './components/SymptomPanel';
import {WorkshopToolsView} from './components/WorkshopToolsView';
import {
  BIKE_PROFILES,
  getPartsForBike,
  getSymptomsForBike,
  PART_BY_ID,
  rankFaultsBySymptoms,
} from './data/motorcycleCatalog';
import {
  AiDiagnosisResult,
  AppSection,
  BikeSpecProfile,
  BikeType,
  ComponentPart,
  CutawaySystem,
  DiagnosisRecord,
  MechanicKnowledgeEntry,
  ServiceItem,
  VisualMode,
} from './types';
import {
  loadBikeSpec,
  loadBikeType,
  loadGarage,
  loadHistory,
  loadMechanicKnowledge,
  loadOdometer,
  loadServices,
  loadWorkshopMode,
  loadWorkshopProgress,
  saveBikeSpec,
  saveBikeType,
  saveGarage,
  saveHistory,
  saveMechanicKnowledge,
  saveOdometer,
  saveServices,
  saveWorkshopMode,
  saveWorkshopProgress,
  WorkshopProgressMap,
} from './utils/storage';

const NAV_ITEMS: Array<{id: AppSection; label: string}> = [
  {id: 'diagnosa', label: 'Diagnosa'},
  {id: 'skema', label: 'Skema Visual'},
  {id: 'ai', label: 'Tanya AI'},
  {id: 'bengkel', label: 'Bengkel'},
  {id: 'servis', label: 'Servis'},
];

const VISUAL_MODES: Array<{id: VisualMode; label: string; icon: typeof ScanLine}> = [
  {id: 'xray2d', label: '2D X-Ray', icon: ScanLine},
  {id: 'model3d', label: 'Model 3D', icon: Box},
  {id: 'cutaway', label: 'Cutaway', icon: Layers},
];

export default function App() {
  const [section, setSection] = useState<AppSection>('diagnosa');
  const [bikeType, setBikeType] = useState<BikeType>(() => loadBikeType());
  const [bikeSpec, setBikeSpec] = useState<BikeSpecProfile | null>(() => loadBikeSpec());
  const [garage, setGarage] = useState<BikeSpecProfile[]>(() => loadGarage());
  const [pendingAiQuery, setPendingAiQuery] = useState<string | null>(null);
  const [visualMode, setVisualMode] = useState<VisualMode>('xray2d');
  const [model3dSceneMode, setModel3dSceneMode] = useState<'bike' | 'engine'>('bike');
  const [cutawaySystem, setCutawaySystem] = useState<CutawaySystem>('engine');

  const [selectedSymptomIds, setSelectedSymptomIds] = useState<string[]>([]);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AiDiagnosisResult | null>(null);
  const [aiTurns, setAiTurns] = useState<Array<{role: 'user' | 'assistant'; text: string}>>([]);

  const [odometer, setOdometer] = useState<number>(() => loadOdometer());
  const [serviceItems, setServiceItems] = useState<ServiceItem[]>(() => loadServices());
  const [history, setHistory] = useState<DiagnosisRecord[]>(() => loadHistory());
  const [mechanicNotes, setMechanicNotes] = useState<MechanicKnowledgeEntry[]>(() =>
    loadMechanicKnowledge(),
  );
  const [workshopProgress, setWorkshopProgress] = useState<WorkshopProgressMap>(() =>
    loadWorkshopProgress(),
  );
  const [workshopMode, setWorkshopMode] = useState<boolean>(() => loadWorkshopMode());

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const parts = useMemo(() => getPartsForBike(bikeType), [bikeType]);
  const symptoms = useMemo(() => getSymptomsForBike(bikeType), [bikeType]);
  const rankedFaults = useMemo(
    () => rankFaultsBySymptoms(bikeType, selectedSymptomIds),
    [bikeType, selectedSymptomIds],
  );

  const selectedPart = useMemo(() => {
    if (!selectedPartId) return null;
    const found = parts.find((p) => p.id === selectedPartId);
    return found ?? null;
  }, [parts, selectedPartId]);

  const activeSymptomLabels = useMemo(
    () =>
      selectedSymptomIds
        .map((id) => symptoms.find((s) => s.id === id)?.label)
        .filter((s): s is string => Boolean(s)),
    [selectedSymptomIds, symptoms],
  );

  const highlightedFaultIds = useMemo(() => {
    if (section === 'ai' && aiResult) {
      return aiResult.relatedPartIds.filter((id) => parts.some((p) => p.id === id));
    }
    if (rankedFaults.length > 0) {
      return rankedFaults.slice(0, 3).map((r) => r.part.id);
    }
    if (aiResult) {
      return aiResult.relatedPartIds.filter((id) => parts.some((p) => p.id === id));
    }
    return [];
  }, [section, aiResult, rankedFaults, parts]);

  useEffect(() => {
    saveBikeType(bikeType);
  }, [bikeType]);

  useEffect(() => {
    saveBikeSpec(bikeSpec);
  }, [bikeSpec]);

  useEffect(() => {
    saveGarage(garage);
  }, [garage]);

  useEffect(() => {
    saveOdometer(odometer);
  }, [odometer]);

  useEffect(() => {
    saveServices(serviceItems);
  }, [serviceItems]);

  useEffect(() => {
    saveHistory(history);
  }, [history]);

  useEffect(() => {
    saveMechanicKnowledge(mechanicNotes);
  }, [mechanicNotes]);

  useEffect(() => {
    saveWorkshopProgress(workshopProgress);
  }, [workshopProgress]);

  useEffect(() => {
    saveWorkshopMode(workshopMode);
  }, [workshopMode]);

  const flashToast = (msg: string) => {
    setToastMessage(msg);
    setSavedFeedback(true);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? null : cur));
      setSavedFeedback(false);
    }, 2400);
  };

  const handleChangeBikeType = (nextType: BikeType) => {
    setBikeType(nextType);
    const nextSymptoms = new Set(getSymptomsForBike(nextType).map((s) => s.id));
    setSelectedSymptomIds((prev) => prev.filter((id) => nextSymptoms.has(id)));
    const nextParts = new Set(getPartsForBike(nextType).map((p) => p.id));
    if (selectedPartId && !nextParts.has(selectedPartId)) {
      setSelectedPartId(null);
    }
    if (nextType !== 'matic' && cutawaySystem === 'transmission') {
      setCutawaySystem('engine');
    }
  };

  const handleApplyBikeSpec = (spec: BikeSpecProfile) => {
    setBikeSpec(spec);
    setGarage((prev) => {
      const targetKey = `${spec.brand}|${spec.model}|${spec.year}`.toLowerCase();
      const filtered = prev.filter(
        (item) => `${item.brand}|${item.model}|${item.year}`.toLowerCase() !== targetKey,
      );
      return [spec, ...filtered].slice(0, 20);
    });
    if (spec.detectedType && spec.detectedType !== bikeType) {
      handleChangeBikeType(spec.detectedType);
    }
    flashToast(`Spek ${spec.brand} ${spec.model} dimuat & disimpan ke database`);
  };

  const handleSelectSavedBike = (spec: BikeSpecProfile) => {
    setBikeSpec(spec);
    if (spec.detectedType && spec.detectedType !== bikeType) {
      handleChangeBikeType(spec.detectedType);
    }
    flashToast(`Beralih ke ${spec.brand} ${spec.model}`);
  };

  const handleDeleteSavedBike = (spec: BikeSpecProfile) => {
    const targetKey = `${spec.brand}|${spec.model}|${spec.year}`.toLowerCase();
    setGarage((prev) =>
      prev.filter(
        (item) => `${item.brand}|${item.model}|${item.year}`.toLowerCase() !== targetKey,
      ),
    );
  };

  const handleClearBikeSpec = () => {
    setBikeSpec(null);
    flashToast('Profil merek/model direset ke mode umum');
  };

  const handleDiagnoseKnownIssue = (issue: string) => {
    setPendingAiQuery(
      bikeSpec
        ? `Motor ${bikeSpec.brand} ${bikeSpec.model}: ${issue}. Bagaimana analisa mendalam & cara mengatasinya?`
        : issue,
    );
    setSection('ai');
  };

  const handleToggleSymptom = (symptomId: string) => {
    setSelectedSymptomIds((prev) =>
      prev.includes(symptomId) ? prev.filter((id) => id !== symptomId) : [...prev, symptomId],
    );
  };

  const handleSelectPart = (partId: string) => {
    const part = PART_BY_ID[partId];
    if (!part) return;
    setSelectedPartId(partId);
    if (section === 'skema') {
      setSection('diagnosa');
    }
  };

  const handleOpenCutaway = (system: CutawaySystem) => {
    setCutawaySystem(system);
    setVisualMode('cutaway');
  };

  const currentBikeLabel = bikeSpec
    ? [bikeSpec.brand, bikeSpec.model, bikeSpec.year && bikeSpec.year !== '-' ? `(${bikeSpec.year})` : '']
        .filter(Boolean)
        .join(' ')
    : undefined;

  const handleSavePartRecord = (part: ComponentPart) => {
    const rec: DiagnosisRecord = {
      id: `rec_${Date.now()}`,
      createdAt: new Date().toISOString(),
      bikeType,
      bikeLabel: currentBikeLabel,
      source: rankedFaults.length > 0 ? 'gejala' : 'inspeksi',
      title: `Cek ${part.name}`,
      summary:
        rankedFaults.length > 0
          ? `Gejala terdeteksi: ${rankedFaults[0].matchedSymptoms.slice(0, 2).join(', ')}. Acuan teknis: ${part.specNote}.`
          : part.functionSummary,
      partIds: [part.id],
      severity: part.severityDefault,
      status: 'perlu_dicek',
      notes: '',
    };
    setHistory((prev) => [rec, ...prev]);
    flashToast(`"${part.name}" disimpan ke Riwayat`);
  };

  const handleSaveAiRecord = (res: AiDiagnosisResult) => {
    const rec: DiagnosisRecord = {
      id: `rec_${Date.now()}`,
      createdAt: new Date().toISOString(),
      bikeType: res.bikeType,
      bikeLabel: currentBikeLabel,
      source: 'ai',
      title: res.query.length > 52 ? `${res.query.slice(0, 52)}…` : res.query,
      summary: res.summary,
      partIds: res.relatedPartIds,
      severity: res.severity,
      status: 'perlu_dicek',
      notes: '',
    };
    setHistory((prev) => [rec, ...prev]);
    flashToast('Hasil diagnosa AI disimpan ke Riwayat');
  };

  const handlePrimarySave = () => {
    if (section === 'ai' && aiResult) {
      handleSaveAiRecord(aiResult);
      return;
    }
    if (selectedPart) {
      handleSavePartRecord(selectedPart);
      return;
    }
    if (rankedFaults.length > 0) {
      const top = rankedFaults[0];
      const rec: DiagnosisRecord = {
        id: `rec_${Date.now()}`,
        createdAt: new Date().toISOString(),
        bikeType,
        bikeLabel: currentBikeLabel,
        source: 'gejala',
        title: `Diagnosa Gejala (${selectedSymptomIds.length} keluhan)`,
        summary: `Fokus utama: ${rankedFaults
          .slice(0, 3)
          .map((r) => r.part.name.split(' (')[0])
          .join(', ')}. Gejala: ${top.matchedSymptoms.slice(0, 2).join(', ')}.`,
        partIds: rankedFaults.slice(0, 3).map((r) => r.part.id),
        severity: top.part.severityDefault,
        status: 'perlu_dicek',
        notes: '',
      };
      setHistory((prev) => [rec, ...prev]);
      flashToast('Ringkasan diagnosa gejala disimpan ke Riwayat');
      return;
    }
    setSection('servis');
  };

  const handleAiResult = (res: AiDiagnosisResult, query: string) => {
    setAiResult(res);
    setAiTurns((prev) => [
      ...prev.slice(-6),
      {role: 'user', text: query},
      {role: 'assistant', text: res.summary},
    ]);
    if (res.relatedPartIds.length > 0) {
      setSelectedPartId(res.relatedPartIds[0]);
      setCutawaySystem(res.recommendedSystem);
    }
  };

  const handleLocateAiParts = (partIds: string[], recommendedSystem: CutawaySystem) => {
    if (partIds.length > 0) setSelectedPartId(partIds[0]);
    setCutawaySystem(recommendedSystem);
    setVisualMode('xray2d');
  };

  const handleToggleServiceChecked = (id: string) => {
    setServiceItems((prev) =>
      prev.map((item) => (item.id === id ? {...item, checked: !item.checked} : item)),
    );
  };

  const handleMarkServicedToday = (id: string) => {
    setServiceItems((prev) =>
      prev.map((item) =>
        item.id === id ? {...item, lastServicedKm: odometer, checked: true} : item,
      ),
    );
    flashToast(`Catatan servis diperbarui ke ${odometer.toLocaleString('id-ID')} km`);
  };

  const handleToggleRecordStatus = (id: string) => {
    setHistory((prev) =>
      prev.map((rec) =>
        rec.id === id
          ? {...rec, status: rec.status === 'selesai' ? 'perlu_dicek' : 'selesai'}
          : rec,
      ),
    );
  };

  const handleDeleteRecord = (id: string) => {
    setHistory((prev) => prev.filter((rec) => rec.id !== id));
  };

  const handleAddMechanicNote = (entry: MechanicKnowledgeEntry) => {
    setMechanicNotes((prev) => [entry, ...prev].slice(0, 100));
    flashToast('Solusi mekanik disimpan ke ingatan AI');
  };

  const handleDeleteMechanicNote = (id: string) => {
    setMechanicNotes((prev) => prev.filter((e) => e.id !== id));
  };

  const handleOpenPartsInVisual = (partIds: string[], recBike: BikeType) => {
    setBikeType(recBike);
    if (partIds[0]) setSelectedPartId(partIds[0]);
    setVisualMode('xray2d');
    setSection('diagnosa');
  };

  const profile = BIKE_PROFILES[bikeType];

  const activeCondition = aiResult?.conditionAnimation ?? null;

  const renderActiveViewer = () => {
    if (visualMode === 'model3d') {
      return (
        <Motorcycle3DViewer
          bikeType={bikeType}
          bikeSpec={bikeSpec}
          conditionState={activeCondition}
          parts={parts}
          selectedPartId={selectedPartId}
          highlightedFaultIds={highlightedFaultIds}
          onSelectPart={handleSelectPart}
          sceneMode={model3dSceneMode}
          onSceneModeChange={setModel3dSceneMode}
        />
      );
    }
    if (visualMode === 'cutaway') {
      return (
        <CutawayViewer
          system={cutawaySystem}
          onChangeSystem={setCutawaySystem}
          parts={parts}
          selectedPartId={selectedPartId}
          highlightedFaultIds={highlightedFaultIds}
          onSelectPart={handleSelectPart}
        />
      );
    }
    return (
      <Blueprint2DViewer
        bikeType={bikeType}
        bikeSpec={bikeSpec}
        conditionState={activeCondition}
        parts={parts}
        selectedPartId={selectedPartId}
        highlightedFaultIds={highlightedFaultIds}
        onSelectPart={handleSelectPart}
      />
    );
  };

  return (
    <div
      className={`min-h-screen flex flex-col blueprint-subtle-grid text-[#f0f7ff] ${
        workshopMode ? 'workshop-mode' : ''
      }`}
    >
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8 border-b border-[rgba(148,197,255,0.16)] bg-[#0b192c]/95">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setSection('diagnosa');
          }}
          className="font-display text-2xl font-bold tracking-wider text-[#f0f7ff] whitespace-nowrap shrink-0"
        >
          MotoSkema
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
          {NAV_ITEMS.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[#38bdf8] text-[#f0f7ff]'
                    : 'border-transparent text-[#9bc4e2] hover:text-[#f0f7ff]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <button
          onClick={handlePrimarySave}
          className="px-4 py-2 text-xs font-semibold rounded-md bg-[#38bdf8] text-[#071525] hover:bg-[#7dd3fc] transition-colors whitespace-nowrap shrink-0"
        >
          Simpan Hasil
        </button>
      </header>

      {/* Mobile compact nav row */}
      <nav className="md:hidden flex items-center justify-around border-b border-[rgba(148,197,255,0.14)] bg-[#0d1f36] px-2 py-1.5">
        {NAV_ITEMS.map((item) => (
          <button
            key={item.id}
            onClick={() => setSection(item.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
              section === item.id
                ? 'bg-[#38bdf8] text-[#071525]'
                : 'text-[#9bc4e2] hover:text-[#f0f7ff]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        {/* Workspace Toolbar (Motorcycle Type + Visual Mode Switcher) */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[rgba(148,197,255,0.14)]">
          <div className="flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.18)]">
              {(['matic', 'bebek', 'sport'] as BikeType[]).map((type) => (
                <button
                  key={type}
                  onClick={() => handleChangeBikeType(type)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    bikeType === type
                      ? 'bg-[#38bdf8] text-[#071525]'
                      : 'text-[#9bc4e2] hover:text-[#f0f7ff]'
                  }`}
                >
                  {BIKE_PROFILES[type].label}
                </button>
              ))}
            </div>

            <div className="hidden sm:flex items-center gap-2 text-xs text-[#9bc4e2]">
              <span>{bikeSpec ? bikeSpec.transmission : profile.transmissionLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                Oli {bikeSpec ? bikeSpec.oilCapacity : profile.oilCapacity}
              </span>
            </div>
          </div>

          {section !== 'servis' && section !== 'bengkel' && (
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.18)]">
              {VISUAL_MODES.map((mode) => {
                const Icon = mode.icon;
                const active = visualMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    onClick={() => setVisualMode(mode.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#16385f] text-[#f0f7ff] border border-[#38bdf8]/50'
                        : 'text-[#9bc4e2] hover:text-[#f0f7ff] border border-transparent'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {mode.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Active Motorcycle Brand/Model & Official Specs Bar */}
        <BikeProfileBar
          bikeType={bikeType}
          bikeSpec={bikeSpec}
          garage={garage}
          onApplySpec={handleApplyBikeSpec}
          onSelectSaved={handleSelectSavedBike}
          onDeleteSaved={handleDeleteSavedBike}
          onClearSpec={handleClearBikeSpec}
          onDiagnoseKnownIssue={handleDiagnoseKnownIssue}
        />

        {/* Active View */}
        {section === 'diagnosa' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-8 flex flex-col min-h-[440px]">
              {renderActiveViewer()}
            </div>

            <aside className="lg:col-span-4 rounded-xl border border-[rgba(148,197,255,0.18)] bg-[#10243e] flex flex-col h-[560px] lg:h-[600px] overflow-hidden">
              {selectedPart ? (
                <PartDetailDrawer
                  part={selectedPart}
                  bikeType={bikeType}
                  bikeSpec={bikeSpec}
                  activeSymptomLabels={activeSymptomLabels}
                  onBack={() => setSelectedPartId(null)}
                  onOpenCutaway={handleOpenCutaway}
                  onOpenEngine3D={() => {
                    setModel3dSceneMode('engine');
                    setVisualMode('model3d');
                  }}
                  onSaveRecord={handleSavePartRecord}
                  savedFeedback={savedFeedback}
                  mechanicNotes={mechanicNotes}
                  onAddMechanicNote={handleAddMechanicNote}
                />
              ) : (
                <SymptomPanel
                  symptoms={symptoms}
                  selectedSymptomIds={selectedSymptomIds}
                  rankedFaults={rankedFaults}
                  selectedPartId={selectedPartId}
                  onToggleSymptom={handleToggleSymptom}
                  onClearSymptoms={() => setSelectedSymptomIds([])}
                  onSelectPart={handleSelectPart}
                  onSwitchToAi={() => setSection('ai')}
                />
              )}
            </aside>
          </div>
        )}

        {section === 'skema' && (
          <div className="space-y-5">
            <div className="h-[540px] lg:h-[600px]">{renderActiveViewer()}</div>

            {/* Quick Component Index */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold tracking-wide text-[#f0f7ff]">
                  Indeks Komponen {profile.label}
                </h2>
                <span className="text-xs text-[#9bc4e2] font-mono tabular-nums">
                  {parts.length} bagian dapat diinspeksi
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {parts.map((part) => {
                  const active = selectedPartId === part.id;
                  return (
                    <button
                      key={part.id}
                      onClick={() => handleSelectPart(part.id)}
                      className={`text-left p-3.5 rounded-lg border transition-colors ${
                        active
                          ? 'bg-[#16385f] border-[#38bdf8]'
                          : 'bg-[#10243e] border-[rgba(148,197,255,0.14)] hover:border-[#38bdf8]/50'
                      }`}
                    >
                      <div className="font-mono text-[11px] text-[#7dd3fc] tabular-nums">
                        {part.code} · {part.difficulty}
                      </div>
                      <div className="text-sm font-semibold text-[#f0f7ff] mt-0.5 truncate">
                        {part.name}
                      </div>
                      <div className="text-[11px] text-[#9bc4e2] mt-0.5 truncate">
                        {part.systemLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {section === 'ai' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <aside className="lg:col-span-5 rounded-xl border border-[rgba(148,197,255,0.18)] bg-[#10243e] flex flex-col h-[560px] lg:h-[600px] overflow-hidden">
              <AiDiagnosePanel
                bikeType={bikeType}
                bikeSpec={bikeSpec}
                pendingQuery={pendingAiQuery}
                onClearPendingQuery={() => setPendingAiQuery(null)}
                result={aiResult}
                historyTurns={aiTurns}
                onResult={handleAiResult}
                onLocateParts={handleLocateAiParts}
                onSelectPart={(id) => {
                  setSelectedPartId(id);
                  setSection('diagnosa');
                }}
                onSaveAiRecord={handleSaveAiRecord}
                savedFeedback={savedFeedback}
                mechanicNotes={mechanicNotes}
              />
            </aside>

            <div className="lg:col-span-7 flex flex-col min-h-[440px]">
              {renderActiveViewer()}
            </div>
          </div>
        )}

        {section === 'bengkel' && (
          <WorkshopToolsView
            bikeType={bikeType}
            bikeSpec={bikeSpec}
            progress={workshopProgress}
            onChangeProgress={setWorkshopProgress}
            workshopMode={workshopMode}
            onToggleWorkshopMode={() => setWorkshopMode((v) => !v)}
            onLocatePart={(partId) => {
              setSelectedPartId(partId);
              setVisualMode('xray2d');
              setSection('diagnosa');
            }}
          />
        )}

        {section === 'servis' && (
          <ServiceAndHistoryView
            bikeType={bikeType}
            bikeSpec={bikeSpec}
            odometer={odometer}
            onChangeOdometer={setOdometer}
            serviceItems={serviceItems}
            onToggleServiceChecked={handleToggleServiceChecked}
            onMarkServicedToday={handleMarkServicedToday}
            history={history}
            onToggleRecordStatus={handleToggleRecordStatus}
            onDeleteRecord={handleDeleteRecord}
            onOpenPartsInVisual={handleOpenPartsInVisual}
            mechanicNotes={mechanicNotes}
            onAddMechanicNote={handleAddMechanicNote}
            onDeleteMechanicNote={handleDeleteMechanicNote}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="mt-8 border-t border-[rgba(148,197,255,0.12)] px-4 sm:px-6 lg:px-8 py-4">
        <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-2 text-xs text-[#7fa9cc]">
          <span>MotoSkema · Panduan diagnosa visual sepeda motor</span>
          <span>Seluruh panduan bersifat edukasi; utamakan keamanan & mekanik bersertifikat untuk perbaikan berat.</span>
        </div>
      </footer>

      {/* Context-Aware Gemini Mechanic Chatbot */}
      <MechanicChatbot
        bikeType={bikeType}
        bikeSpec={bikeSpec}
        selectedPart={selectedPart}
        activeSymptomLabels={activeSymptomLabels}
        odometer={odometer}
        mechanicNotes={mechanicNotes}
        onLocatePart={(partId, recSystem) => {
          setSelectedPartId(partId);
          if (recSystem) setCutawaySystem(recSystem);
          setSection('diagnosa');
          if (['busi', 'piston', 'katup', 'noken_as', 'rantai_keteng', 'kruk_as'].includes(partId)) {
            setModel3dSceneMode('engine');
            setVisualMode('model3d');
          } else {
            setVisualMode('xray2d');
          }
        }}
      />

      {/* Inline Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 right-5 z-50 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#10243e] border border-[#38bdf8]/60 text-xs font-medium text-[#f0f7ff] shadow-2xl"
        >
          <Check className="w-4 h-4 text-[#22c55e]" />
          {toastMessage}
        </div>
      )}
    </div>
  );
}
