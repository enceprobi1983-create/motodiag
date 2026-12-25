export type BikeType = 'matic' | 'bebek' | 'sport';

export type VisualMode = 'xray2d' | 'model3d' | 'cutaway';

export type CutawaySystem = 'engine' | 'electrical' | 'transmission' | 'brakes';

export type AppSection = 'diagnosa' | 'skema' | 'ai' | 'servis';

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
  bikeType: BikeType;
  query: string;
  diagnosedAt: string;
}

export interface DiagnosisRecord {
  id: string;
  createdAt: string;
  bikeType: BikeType;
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

