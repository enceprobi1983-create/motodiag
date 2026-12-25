export type BikeType = 'matic' | 'bebek' | 'sport';

export type VisualMode = 'xray2d' | 'model3d' | 'cutaway';

export type CutawaySystem = 'engine' | 'electrical' | 'transmission' | 'brakes';

export type AppSection = 'diagnosa' | 'skema' | 'ai' | 'bengkel' | 'servis';

export type WorkshopTab = 'kelistrikan' | 'mil' | 'kalkulator' | 'checklist';

export type MotoBrandKey = 'honda' | 'yamaha' | 'suzuki' | 'kawasaki';

export type RidingCondition =
  | 'all'
  | 'dingin'
  | 'langsam'
  | 'tarikan_awal'
  | 'kecepatan_tinggi'
  | 'menanjak'
  | 'pengereman';

export type SeverityLevel = 'low' | 'medium' | 'high';

export type Group3DId =
  | 'front_wheel_brake'
  | 'rear_wheel_brake'
  | 'front_fork'
  | 'rear_suspension'
  | 'engine_core'
  | 'transmission_box'
  | 'electrical_core'
  | 'fuel_intake'
  | 'exhaust'
  | 'headlight';

export interface Coord2D {
  x: number;
  y: number;
}

export interface CutawayPin {
  system: CutawaySystem;
  xPercent: number;
  yPercent: number;
  labelAlign?: 'left' | 'right' | 'top' | 'bottom';
}

export interface ComponentPart {
  id: string;
  code: string;
  name: string;
  system: CutawaySystem;
  systemLabel: string;
  bikeTypes: BikeType[];
  group3D: Group3DId;
  coords2D: Record<BikeType, Coord2D>;
  cutawayPin?: CutawayPin;
  functionSummary: string;
  commonFailures: string[];
  severityDefault: SeverityLevel;
  estimatedTime: string;
  difficulty: 'Mudah' | 'Menengah' | 'Lanjutan';
  specNote: string;
  tools: string[];
  repairSteps: string[];
  safetyTip: string;
}

export interface SymptomItem {
  id: string;
  label: string;
  category: 'Mesin & Starter' | 'Tarikan & Transmisi' | 'Kelistrikan & Lampu' | 'Rem & Kaki-kaki' | 'Suara & Asap';
  bikeTypes: BikeType[];
  hint: string;
  relatedParts: Array<{partId: string; weight: number}>;
}

export interface RankedFault {
  part: ComponentPart;
  score: number;
  matchedSymptoms: string[];
}

export type ConditionEffectType =
  | 'normal'
  | 'overheat'
  | 'vibration'
  | 'spark_misfire'
  | 'smoke'
  | 'wear_slip'
  | 'electrical_flicker'
  | 'brake_fade';

export interface ConditionAnimationState {
  effect: ConditionEffectType;
  targetPartIds: string[];
  intensity: 1 | 2 | 3;
  statusLabel: string;
}

export interface BikeVisualSpec {
  hasRadiator: boolean;
  transmissionType: 'cvt' | 'chain';
  hasRearDisc: boolean;
  hasAbs: boolean;
  valveTrain: 'SOHC' | 'DOHC' | 'OHV' | 'Lainnya';
  cylinders: number;
  stroke: '4-stroke' | '2-stroke';
  fuelSystemType: 'injection' | 'carburetor';
}

export interface AiDiagnosisResult {
  summary: string;
  severity: SeverityLevel;
  recommendedSystem: CutawaySystem;
  relatedPartIds: string[];
  possibleCauses: Array<{
    title: string;
    likelihood: 'Tinggi' | 'Sedang' | 'Rendah';
    reason: string;
  }>;
  inspectionSteps: string[];
  repairSteps: string[];
  workshopAdvice: string;
  safetyWarning: string;
  conditionAnimation?: ConditionAnimationState;
  sources?: BikeSpecSource[];
  bikeType: BikeType;
  query: string;
  diagnosedAt: string;
}

export interface DiagnosisRecord {
  id: string;
  createdAt: string;
  bikeType: BikeType;
  bikeLabel?: string;
  source: 'gejala' | 'inspeksi' | 'ai';
  title: string;
  summary: string;
  partIds: string[];
  severity: SeverityLevel;
  status: 'perlu_dicek' | 'selesai';
  notes: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  system: CutawaySystem;
  bikeTypes: BikeType[];
  intervalKm: number;
  lastServicedKm: number;
  checked: boolean;
  actionNote: string;
  relatedPartId: string;
}

export interface CutawayMeta {
  id: CutawaySystem;
  title: string;
  subtitle: string;
  imagePath: string;
  description: string;
}

export interface RepairGuideStep {
  title: string;
  action: string;
  tip: string;
  checkCriteria: string;
}

export interface RepairGuideResponse {
  partId: string;
  issue: string;
  overview: string;
  estimatedTime: string;
  difficulty: 'Mudah' | 'Menengah' | 'Lanjutan';
  tools: string[];
  safetyChecks: string[];
  steps: RepairGuideStep[];
  partsToCheck: string[];
  whenToVisitWorkshop: string;
  generatedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  suggestedPartIds?: string[];
  recommendedSystem?: CutawaySystem;
  followUpSuggestions?: string[];
  timestamp: string;
}

export interface BikeSpecSource {
  title: string;
  url: string;
}

export interface BikeSpecProfile {
  brand: string;
  model: string;
  year: string;
  detectedType: BikeType;
  summary: string;
  engine: string;
  fuelSystem: string;
  transmission: string;
  maxPower: string;
  maxTorque: string;
  oilCapacity: string;
  gearOilCapacity: string;
  coolingSystem: string;
  sparkPlug: string;
  tireFront: string;
  tireRear: string;
  brakeFront: string;
  brakeRear: string;
  fuelTank: string;
  battery: string;
  curbWeight: string;
  commonNotes: string[];
  knownIssues?: string[];
  visualSpec?: BikeVisualSpec;
  confidenceNote: string;
  sources: BikeSpecSource[];
  fetchedAt: string;
}

export interface MechanicKnowledgeEntry {
  id: string;
  createdAt: string;
  bikeType: BikeType;
  bikeLabel: string;
  partId: string;
  symptom: string;
  rootCause: string;
  solution: string;
  specMeasurement?: string;
  mechanicName: string;
}

