import {DEFAULT_SERVICE_ITEMS} from '../data/motorcycleCatalog';
import {
  BikeSpecProfile,
  BikeType,
  DiagnosisRecord,
  MechanicKnowledgeEntry,
  ServiceItem,
} from '../types';

const KEYS = {
  history: 'motoskema_history_v1',
  services: 'motoskema_services_v1',
  odometer: 'motoskema_odometer_v1',
  bikeType: 'motoskema_bike_type_v1',
  bikeSpec: 'motoskema_bike_spec_v1',
  garage: 'motoskema_garage_v1',
  mechanicKb: 'motoskema_mechanic_kb_v1',
  workshopProgress: 'motoskema_workshop_progress_v1',
  workshopMode: 'motoskema_workshop_mode_v1',
};

export function loadBikeType(): BikeType {
  try {
    const raw = localStorage.getItem(KEYS.bikeType);
    if (raw === 'matic' || raw === 'bebek' || raw === 'sport') return raw;
  } catch {
    // ignore storage errors
  }
  return 'matic';
}

export function saveBikeType(bikeType: BikeType): void {
  try {
    localStorage.setItem(KEYS.bikeType, bikeType);
  } catch {
    // ignore storage errors
  }
}

export function loadOdometer(): number {
  try {
    const raw = localStorage.getItem(KEYS.odometer);
    const num = Number(raw);
    if (Number.isFinite(num) && num >= 0 && num <= 999999) return Math.round(num);
  } catch {
    // ignore storage errors
  }
  return 12400;
}

export function saveOdometer(km: number): void {
  try {
    localStorage.setItem(KEYS.odometer, String(Math.max(0, Math.round(km))));
  } catch {
    // ignore storage errors
  }
}

export function loadHistory(): DiagnosisRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(records: DiagnosisRecord[]): void {
  try {
    localStorage.setItem(KEYS.history, JSON.stringify(records.slice(0, 60)));
  } catch {
    // ignore storage errors
  }
}

export function loadServices(): ServiceItem[] {
  try {
    const raw = localStorage.getItem(KEYS.services);
    if (!raw) return DEFAULT_SERVICE_ITEMS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_SERVICE_ITEMS;
    return parsed;
  } catch {
    return DEFAULT_SERVICE_ITEMS;
  }
}

export function saveServices(items: ServiceItem[]): void {
  try {
    localStorage.setItem(KEYS.services, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export function loadBikeSpec(): BikeSpecProfile | null {
  try {
    const raw = localStorage.getItem(KEYS.bikeSpec);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.brand === 'string' &&
      typeof parsed.model === 'string'
    ) {
      return parsed as BikeSpecProfile;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveBikeSpec(profile: BikeSpecProfile | null): void {
  try {
    if (!profile) {
      localStorage.removeItem(KEYS.bikeSpec);
      return;
    }
    localStorage.setItem(KEYS.bikeSpec, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function loadGarage(): BikeSpecProfile[] {
  try {
    const raw = localStorage.getItem(KEYS.garage);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is BikeSpecProfile =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.brand === 'string' &&
        typeof item.model === 'string',
    );
  } catch {
    return [];
  }
}

export function saveGarage(items: BikeSpecProfile[]): void {
  try {
    localStorage.setItem(KEYS.garage, JSON.stringify(items.slice(0, 20)));
  } catch {
    // ignore storage errors
  }
}

export function loadMechanicKnowledge(): MechanicKnowledgeEntry[] {
  try {
    const raw = localStorage.getItem(KEYS.mechanicKb);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is MechanicKnowledgeEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        typeof item.symptom === 'string' &&
        typeof item.solution === 'string',
    );
  } catch {
    return [];
  }
}

export function saveMechanicKnowledge(entries: MechanicKnowledgeEntry[]): void {
  try {
    localStorage.setItem(KEYS.mechanicKb, JSON.stringify(entries.slice(0, 100)));
  } catch {
    // ignore storage errors
  }
}

export type WorkshopProgressMap = Record<string, boolean[]>;

export function loadWorkshopProgress(): WorkshopProgressMap {
  try {
    const raw = localStorage.getItem(KEYS.workshopProgress);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as WorkshopProgressMap) : {};
  } catch {
    return {};
  }
}

export function saveWorkshopProgress(progress: WorkshopProgressMap): void {
  try {
    localStorage.setItem(KEYS.workshopProgress, JSON.stringify(progress));
  } catch {
    // ignore storage errors
  }
}

export function loadWorkshopMode(): boolean {
  try {
    return localStorage.getItem(KEYS.workshopMode) === '1';
  } catch {
    return false;
  }
}

export function saveWorkshopMode(enabled: boolean): void {
  try {
    localStorage.setItem(KEYS.workshopMode, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}



