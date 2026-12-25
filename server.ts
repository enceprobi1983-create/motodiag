import dotenv from 'dotenv';
import express, {NextFunction, Request, Response} from 'express';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.disable('x-powered-by');
app.set('trust proxy', 1);

// Basic response hardening headers (omits X-Frame-Options to remain iframe-compatible)
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Tight body size limit for text-based diagnosis & chat requests
app.use(express.json({limit: '64kb'}));

// Handle malformed JSON payloads with clean JSON 400 instead of default HTML trace
app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (
    err instanceof SyntaxError &&
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    (err as {status?: unknown}).status === 400
  ) {
    res.status(400).json({error: 'Format permintaan JSON tidak valid.'});
    return;
  }
  if (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    (err as {type?: unknown}).type === 'entity.too.large'
  ) {
    res.status(413).json({error: 'Ukuran permintaan terlalu besar (maksimal 64 KB).'});
    return;
  }
  next(err);
});

const VALID_BIKE_TYPES = ['matic', 'bebek', 'sport'] as const;
type BikeType = (typeof VALID_BIKE_TYPES)[number];
const VALID_BIKE_SET = new Set<string>(VALID_BIKE_TYPES);

const VALID_SEVERITIES = ['low', 'medium', 'high'] as const;
type SeverityLevel = (typeof VALID_SEVERITIES)[number];

const VALID_SYSTEMS = ['engine', 'electrical', 'transmission', 'brakes'] as const;
type CutawaySystem = (typeof VALID_SYSTEMS)[number];

const VALID_DIFFICULTIES = ['Mudah', 'Menengah', 'Lanjutan'] as const;

const ALLOWED_PART_IDS = [
  'busi',
  'piston',
  'katup',
  'noken_as',
  'rantai_keteng',
  'kruk_as',
  'injektor',
  'filter_udara',
  'aki',
  'spul',
  'kiprok',
  'ecu',
  'koil',
  'sekring',
  'lampu_depan',
  'dinamo_starter',
  'roller_cvt',
  'vbelt',
  'kampas_ganda',
  'gardan',
  'rantai_roda',
  'kampas_kopling',
  'master_rem',
  'selang_rem',
  'kaliper',
  'cakram',
  'suspensi_depan',
  'suspensi_belakang',
  'radiator',
  'knalpot',
  'pompa_bensin',
] as const;

const ALLOWED_PART_ID_SET = new Set<string>(ALLOWED_PART_IDS);

// Lightweight in-memory sliding-window rate limiter per IP for AI endpoints
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const requestHits = new Map<string, number[]>();

const cleanupTimer = setInterval(() => {
  const cutoff = Date.now() - RATE_LIMIT_WINDOW_MS;
  for (const [key, timestamps] of requestHits.entries()) {
    const active = timestamps.filter((t) => t > cutoff);
    if (active.length === 0) requestHits.delete(key);
    else requestHits.set(key, active);
  }
}, RATE_LIMIT_WINDOW_MS);
cleanupTimer.unref();

function aiRateLimiter(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const cutoff = now - RATE_LIMIT_WINDOW_MS;
  const recent = (requestHits.get(ip) ?? []).filter((t) => t > cutoff);

  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    res.setHeader('Retry-After', '60');
    res.status(429).json({
      error: 'Terlalu banyak permintaan dalam 1 menit. Mohon tunggu sebentar lalu coba kembali.',
    });
    return;
  }

  recent.push(now);
  requestHits.set(ip, recent);
  next();
}

// Reuse a single SDK client instance when key stays configured
let cachedKey = '';
let cachedClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedKey = apiKey;
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
    });
  }
  return cachedClient;
}

function clampString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function clampStringArray(value: unknown, maxItems: number, maxItemLen: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxItemLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function filterValidPartIds(ids: unknown, maxCount: number): string[] {
  if (!Array.isArray(ids)) return [];
  return Array.from(
    new Set(ids.filter((id): id is string => typeof id === 'string' && ALLOWED_PART_ID_SET.has(id))),
  ).slice(0, maxCount);
}

function parseJsonObject(raw: string | undefined): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw.trim());
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

interface SanitizedBikeProfileContext {
  brand: string;
  model: string;
  year: string;
  detectedType: BikeType;
  engine: string;
  fuelSystem: string;
  transmission: string;
  oilCapacity: string;
  gearOilCapacity: string;
  coolingSystem: string;
  sparkPlug: string;
  tireFront: string;
  tireRear: string;
  brakeFront: string;
  brakeRear: string;
  battery: string;
}

function sanitizeBikeProfileContext(raw: unknown): SanitizedBikeProfileContext | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const brand = clampString(obj.brand, 60);
  const model = clampString(obj.model, 80);
  if (!brand && !model) return null;
  const rawType = clampString(obj.detectedType, 20);
  const detectedType: BikeType = VALID_BIKE_SET.has(rawType) ? (rawType as BikeType) : 'matic';
  return {
    brand,
    model,
    year: clampString(obj.year, 20),
    detectedType,
    engine: clampString(obj.engine, 160),
    fuelSystem: clampString(obj.fuelSystem, 100),
    transmission: clampString(obj.transmission, 100),
    oilCapacity: clampString(obj.oilCapacity, 80),
    gearOilCapacity: clampString(obj.gearOilCapacity, 80),
    coolingSystem: clampString(obj.coolingSystem, 80),
    sparkPlug: clampString(obj.sparkPlug, 80),
    tireFront: clampString(obj.tireFront, 80),
    tireRear: clampString(obj.tireRear, 80),
    brakeFront: clampString(obj.brakeFront, 80),
    brakeRear: clampString(obj.brakeRear, 80),
    battery: clampString(obj.battery, 80),
  };
}

function formatBikeProfileContext(profile: SanitizedBikeProfileContext | null): string {
  if (!profile) return '';
  const name = [profile.brand, profile.model, profile.year ? `(${profile.year})` : ''].filter(Boolean).join(' ');
  const lines = [
    `Motor spesifik pengguna: ${name}`,
    profile.engine ? `- Mesin: ${profile.engine}` : '',
    profile.fuelSystem ? `- Sistem BBM: ${profile.fuelSystem}` : '',
    profile.transmission ? `- Transmisi: ${profile.transmission}` : '',
    profile.oilCapacity ? `- Oli mesin: ${profile.oilCapacity}` : '',
    profile.gearOilCapacity && profile.gearOilCapacity !== '-' ? `- Oli gardan: ${profile.gearOilCapacity}` : '',
    profile.coolingSystem ? `- Pendingin: ${profile.coolingSystem}` : '',
    profile.sparkPlug ? `- Busi: ${profile.sparkPlug}` : '',
    profile.battery ? `- Aki: ${profile.battery}` : '',
    profile.brakeFront || profile.brakeRear ? `- Rem: depan ${profile.brakeFront || '-'} / belakang ${profile.brakeRear || '-'}` : '',
    profile.tireFront || profile.tireRear ? `- Ban: depan ${profile.tireFront || '-'} / belakang ${profile.tireRear || '-'}` : '',
  ].filter(Boolean);
  return lines.join('\n');
}

interface SanitizedMechanicNote {
  bikeLabel: string;
  partId: string;
  symptom: string;
  rootCause: string;
  solution: string;
  specMeasurement: string;
  mechanicName: string;
}

function sanitizeMechanicNotesContext(raw: unknown): SanitizedMechanicNote[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item))
    .slice(0, 8)
    .map((item) => {
      const partId = clampString(item.partId, 40);
      return {
        bikeLabel: clampString(item.bikeLabel, 80) || 'Umum',
        partId: ALLOWED_PART_ID_SET.has(partId) ? partId : '',
        symptom: clampString(item.symptom, 200),
        rootCause: clampString(item.rootCause, 200),
        solution: clampString(item.solution, 320),
        specMeasurement: clampString(item.specMeasurement, 120),
        mechanicName: clampString(item.mechanicName, 60) || 'Mekanik',
      };
    })
    .filter((n) => n.symptom.length > 0 && n.solution.length > 0);
}

function formatMechanicNotesContext(notes: SanitizedMechanicNote[]): string {
  if (notes.length === 0) return '';
  const rows = notes.map((n, idx) =>
    [
      `${idx + 1}. [${n.bikeLabel}${n.partId ? ` | Komponen: ${n.partId}` : ''} | Oleh: ${n.mechanicName}]`,
      `   Gejala: ${n.symptom}`,
      n.rootCause ? `   Penyebab nyata: ${n.rootCause}` : '',
      `   Solusi terbukti: ${n.solution}`,
      n.specMeasurement ? `   Ukuran/acuan: ${n.specMeasurement}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
  );
  return `Ingatan solusi lapangan dari mekanik sungguhan:\n${rows.join('\n')}`;
}

function extractSafeSources(steps: unknown): Array<{title: string; url: string}> {
  if (!Array.isArray(steps)) return [];
  const seen = new Set<string>();
  const sources: Array<{title: string; url: string}> = [];

  for (const step of steps) {
    if (!step || typeof step !== 'object') continue;
    const s = step as {type?: unknown; content?: unknown};
    if (s.type !== 'model_output' || !Array.isArray(s.content)) continue;
    for (const block of s.content) {
      if (!block || typeof block !== 'object') continue;
      const b = block as {type?: unknown; annotations?: unknown};
      if (b.type !== 'text' || !Array.isArray(b.annotations)) continue;
      for (const ann of b.annotations) {
        if (!ann || typeof ann !== 'object') continue;
        const a = ann as {type?: unknown; url?: unknown; title?: unknown};
        if (a.type !== 'url_citation' || typeof a.url !== 'string') continue;
        try {
          const parsedUrl = new URL(a.url);
          if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') continue;
          const href = parsedUrl.toString();
          if (seen.has(href)) continue;
          seen.add(href);
          sources.push({
            title: clampString(a.title, 100) || parsedUrl.hostname,
            url: href,
          });
          if (sources.length >= 4) return sources;
        } catch {
          // ignore malformed URLs
        }
      }
    }
  }
  return sources;
}

function handleAiError(res: Response, err: unknown, label: string, fallbackMessage: string) {
  const status =
    typeof err === 'object' && err !== null && 'status' in err && typeof (err as {status?: unknown}).status === 'number'
      ? (err as {status: number}).status
      : 500;
  const message = err instanceof Error ? err.message : fallbackMessage;
  console.error(`${label} error:`, message);

  if (status === 429) {
    res.status(429).json({
      error: 'Kuota layanan AI sedang penuh. Mohon tunggu sebentar lalu coba kembali.',
    });
    return;
  }
  if (status === 401 || status === 403) {
    res.status(403).json({
      error: 'Akses layanan AI ditolak. Periksa kembali konfigurasi GEMINI_API_KEY di panel Secrets.',
    });
    return;
  }
  res.status(500).json({error: fallbackMessage});
}

const DIAGNOSIS_SCHEMA = {
  type: 'object',
  properties: {
    summary: {
      type: 'string',
      description: 'Ringkasan diagnosa utama yang jelas dalam 1-2 kalimat bahasa Indonesia.',
    },
    severity: {
      type: 'string',
      enum: ['low', 'medium', 'high'],
      description: 'Tingkat urgensi: low (aman dipantau), medium (periksa segera), high (prioritas tinggi/bahaya keselamatan).',
    },
    recommendedSystem: {
      type: 'string',
      enum: ['engine', 'electrical', 'transmission', 'brakes'],
      description: 'Sistem cutaway utama yang paling relevan untuk diperiksa.',
    },
    relatedPartIds: {
      type: 'array',
      items: {type: 'string'},
      description: 'Daftar 1-4 ID komponen yang paling tepat dari daftar ID valid.',
    },
    possibleCauses: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: {type: 'string'},
          likelihood: {type: 'string', enum: ['Tinggi', 'Sedang', 'Rendah']},
          reason: {type: 'string'},
        },
        required: ['title', 'likelihood', 'reason'],
      },
      description: 'Daftar 2-4 kemungkinan penyebab beserta alasan teknis singkat.',
    },
    inspectionSteps: {
      type: 'array',
      items: {type: 'string'},
      description: 'Langkah pemeriksaan mandiri yang aman dan berurutan.',
    },
    repairSteps: {
      type: 'array',
      items: {type: 'string'},
      description: 'Solusi perbaikan konkret langkah demi langkah.',
    },
    workshopAdvice: {
      type: 'string',
      description: 'Saran kapan harus membawa ke bengkel dan estimasi perkiraan waktu atau hal yang perlu diperhatikan.',
    },
    safetyWarning: {
      type: 'string',
      description: 'Peringatan keselamatan penting saat melakukan pengecekan.',
    },
    conditionAnimation: {
      type: 'object',
      properties: {
        effect: {
          type: 'string',
          enum: [
            'normal',
            'overheat',
            'vibration',
            'spark_misfire',
            'smoke',
            'wear_slip',
            'electrical_flicker',
            'brake_fade',
          ],
          description: 'Efek animasi visual yang paling cocok menggambarkan kondisi kerusakan motor.',
        },
        intensity: {
          type: 'integer',
          enum: [1, 2, 3],
          description: 'Intensitas gejala: 1 ringan, 2 sedang, 3 parah.',
        },
        statusLabel: {
          type: 'string',
          description: 'Label singkat kondisi motor, misal Panas Berlebih / Overheat atau Getaran CVT / Gredeg.',
        },
      },
      required: ['effect', 'intensity', 'statusLabel'],
    },
  },
  required: [
    'summary',
    'severity',
    'recommendedSystem',
    'relatedPartIds',
    'possibleCauses',
    'inspectionSteps',
    'repairSteps',
    'workshopAdvice',
    'safetyWarning',
    'conditionAnimation',
  ],
};

const REPAIR_GUIDE_SCHEMA = {
  type: 'object',
  properties: {
    overview: {type: 'string', description: 'Ringkasan penanganan masalah dalam 1-2 kalimat bahasa Indonesia.'},
    estimatedTime: {type: 'string', description: 'Perkiraan durasi kerja, misal 30 - 45 menit.'},
    difficulty: {type: 'string', enum: ['Mudah', 'Menengah', 'Lanjutan']},
    tools: {type: 'array', items: {type: 'string'}, description: 'Daftar kunci atau alat yang diperlukan.'},
    safetyChecks: {type: 'array', items: {type: 'string'}, description: '2-3 langkah keselamatan sebelum membongkar.'},
    steps: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: {type: 'string'},
          action: {type: 'string'},
          tip: {type: 'string'},
          checkCriteria: {type: 'string'},
        },
        required: ['title', 'action', 'tip', 'checkCriteria'],
      },
      description: '4-6 langkah perbaikan berurutan yang jelas dan praktis.',
    },
    partsToCheck: {type: 'array', items: {type: 'string'}, description: 'Komponen sekitar yang sebaiknya ikut dicek.'},
    whenToVisitWorkshop: {type: 'string', description: 'Tanda kapan sebaiknya pekerjaan diserahkan ke bengkel resmi.'},
  },
  required: [
    'overview',
    'estimatedTime',
    'difficulty',
    'tools',
    'safetyChecks',
    'steps',
    'partsToCheck',
    'whenToVisitWorkshop',
  ],
};

const CHAT_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description: 'Jawaban ramah, jelas, dan teknis dari mekanik AI dalam bahasa Indonesia.',
    },
    suggestedPartIds: {
      type: 'array',
      items: {type: 'string'},
      description: '0-3 ID komponen valid yang relevan untuk disorot di diagram motor.',
    },
    recommendedSystem: {
      type: 'string',
      enum: ['engine', 'electrical', 'transmission', 'brakes'],
      description: 'Sistem cutaway yang paling relevan.',
    },
    followUpSuggestions: {
      type: 'array',
      items: {type: 'string'},
      description: '2-3 contoh pertanyaan lanjutan singkat dalam bahasa Indonesia.',
    },
  },
  required: ['reply', 'suggestedPartIds', 'recommendedSystem', 'followUpSuggestions'],
};

const BIKE_PROFILE_SCHEMA = {
  type: 'object',
  properties: {
    brand: {type: 'string', description: 'Nama resmi merek motor, misal Honda, Yamaha, Suzuki, Kawasaki, Vespa.'},
    model: {type: 'string', description: 'Nama resmi model/varian motor, misal Vario 160 ABS, NMAX 155 Connected.'},
    year: {type: 'string', description: 'Tahun atau rentang generasi motor, misal 2023 atau 2021-2024.'},
    detectedType: {
      type: 'string',
      enum: ['matic', 'bebek', 'sport'],
      description: 'Kategori bodi/transmisi utama motor: matic (skuter CVT), bebek (cub semi-otomatis), atau sport (kopling manual/naked/fairing).',
    },
    summary: {type: 'string', description: 'Gambaran singkat karakter dan posisi model motor dalam 1-2 kalimat bahasa Indonesia.'},
    engine: {type: 'string', description: 'Kapasitas cc, konfigurasi silinder, katup, SOHC/DOHC, 4-langkah/2-langkah.'},
    fuelSystem: {type: 'string', description: 'Sistem bahan bakar resmi, misal PGM-FI, Blue Core FI, Karburator.'},
    transmission: {type: 'string', description: 'Tipe transmisi resmi, misal Otomatis V-Matic/CVT, 4-percepatan rotari, 6-percepatan manual.'},
    maxPower: {type: 'string', description: 'Tenaga maksimum resmi beserta RPM, misal 15,4 PS @ 8.500 rpm.'},
    maxTorque: {type: 'string', description: 'Torsi maksimum resmi beserta RPM, misal 13,8 Nm @ 7.000 rpm.'},
    oilCapacity: {type: 'string', description: 'Kapasitas oli mesin penggantian berkala dan rekomendasi viskositas bila diketahui.'},
    gearOilCapacity: {type: 'string', description: 'Kapasitas oli gardan untuk matic, atau tanda "-" untuk non-matic.'},
    coolingSystem: {type: 'string', description: 'Pendingin udara, pendingin udara paksa (kipas), oli, atau cairan/radiator.'},
    sparkPlug: {type: 'string', description: 'Kode busi standar pabrik bila diketahui.'},
    tireFront: {type: 'string', description: 'Ukuran ban depan standar dan tipe (tubeless/tube).'},
    tireRear: {type: 'string', description: 'Ukuran ban belakang standar dan tipe (tubeless/tube).'},
    brakeFront: {type: 'string', description: 'Spesifikasi rem depan (cakram/tromol, CBS/ABS).'},
    brakeRear: {type: 'string', description: 'Spesifikasi rem belakang (cakram/tromol).'},
    fuelTank: {type: 'string', description: 'Kapasitas tangki bensin dalam liter.'},
    battery: {type: 'string', description: 'Spesifikasi aki standar pabrik, misal MF 12V - 5 Ah.'},
    curbWeight: {type: 'string', description: 'Berat isi/kering resmi dalam kg.'},
    commonNotes: {
      type: 'array',
      items: {type: 'string'},
      description: '2-3 catatan perawatan khas atau titik rawan yang identik pada model motor ini.',
    },
    knownIssues: {
      type: 'array',
      items: {type: 'string'},
      description: '3-5 penyakit umum/keluhan yang sering dilaporkan pada model motor ini.',
    },
    visualSpec: {
      type: 'object',
      properties: {
        hasRadiator: {type: 'boolean', description: 'true jika motor memakai pendingin cairan/radiator.'},
        transmissionType: {type: 'string', enum: ['cvt', 'chain']},
        hasRearDisc: {type: 'boolean', description: 'true jika rem belakang memakai cakram.'},
        hasAbs: {type: 'boolean', description: 'true jika varian memiliki ABS.'},
        valveTrain: {type: 'string', enum: ['SOHC', 'DOHC', 'OHV', 'Lainnya']},
        cylinders: {type: 'integer', description: 'Jumlah silinder mesin, umumnya 1, 2, atau 4.'},
        stroke: {type: 'string', enum: ['4-stroke', '2-stroke']},
        fuelSystemType: {type: 'string', enum: ['injection', 'carburetor']},
      },
      required: [
        'hasRadiator',
        'transmissionType',
        'hasRearDisc',
        'hasAbs',
        'valveTrain',
        'cylinders',
        'stroke',
        'fuelSystemType',
      ],
    },
    confidenceNote: {
      type: 'string',
      description: 'Catatan singkat sumber/kecocokan varian pasar Indonesia dan apakah ada perbedaan tipis antar tahun.',
    },
  },
  required: [
    'brand',
    'model',
    'year',
    'detectedType',
    'summary',
    'engine',
    'fuelSystem',
    'transmission',
    'maxPower',
    'maxTorque',
    'oilCapacity',
    'gearOilCapacity',
    'coolingSystem',
    'sparkPlug',
    'tireFront',
    'tireRear',
    'brakeFront',
    'brakeRear',
    'fuelTank',
    'battery',
    'curbWeight',
    'commonNotes',
    'knownIssues',
    'visualSpec',
    'confidenceNote',
  ],
};

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(getAiClient()),
  });
});

app.post('/api/bike-profile', aiRateLimiter, async (req, res) => {
  try {
    const brand = clampString(req.body?.brand, 60);
    const model = clampString(req.body?.model, 80);
    const year = clampString(req.body?.year, 20);
    const rawBikeType = clampString(req.body?.bikeType, 20);

    if (model.length < 2 && brand.length < 2) {
      res.status(400).json({
        error: 'Mohon masukkan merek dan/atau model motor terlebih dahulu (minimal 2 karakter).',
      });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Layanan AI belum dikonfigurasi. Pastikan GEMINI_API_KEY telah diatur pada panel Secrets.',
      });
      return;
    }

    const queryLabel = [brand, model, year].filter(Boolean).join(' ');
    const promptText = [
      `Cari dan susun spesifikasi resmi/identik untuk sepeda motor pasar Indonesia berikut: ${queryLabel}`,
      VALID_BIKE_SET.has(rawBikeType) ? `Perkiraan kategori awal dari pengguna: ${rawBikeType}` : '',
      'Prioritaskan data resmi pabrikan (Astra Honda Motor, Yamaha Indonesia, Suzuki Indomobil, Kawasaki Indonesia, Vespa/Piaggio Indonesia, dsb).',
      'Jika ada perbedaan antar varian (misal CBS vs ABS, Standard vs Connected), jelaskan secara ringkas pada confidenceNote. Jangan mengarang angka jika tidak pasti — tulis "Perlu cek buku manual" atau estimasi yang diberi keterangan jelas.',
    ]
      .filter(Boolean)
      .join('\n');

    const deepResearch = Boolean(req.body?.deepResearch);

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptText,
      system_instruction:
        'Anda adalah analis teknis dan mekanik senior sepeda motor di Indonesia. Susun spesifikasi resmi sepeda motor secara akurat, padat, dan rapi dalam bahasa Indonesia berdasarkan data faktual pabrikan pasar Indonesia dan referensi teknis otomotif. Sertakan konfigurasi visualSpec agar diagram 2D/3D dapat menyesuaikan radiator, rem belakang cakram/tromol, ABS, jenis transmisi CVT/rantai, dan sistem BBM. Sertakan knownIssues berisi penyakit/keluhan umum yang sering terjadi pada model ini.',
      ...(deepResearch ? {tools: [{type: 'google_search' as const}]} : {}),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: BIKE_PROFILE_SCHEMA,
      },
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const parsed = parseJsonObject(interaction.output_text);
    if (!parsed) {
      res.status(502).json({
        error: 'AI tidak mengembalikan profil spesifikasi motor yang valid. Silakan coba lagi.',
      });
      return;
    }

    const detectedType: BikeType = VALID_BIKE_SET.has(parsed.detectedType as string)
      ? (parsed.detectedType as BikeType)
      : VALID_BIKE_SET.has(rawBikeType)
        ? (rawBikeType as BikeType)
        : 'matic';

    const sources = extractSafeSources(interaction.steps);
    const rawVisual =
      parsed.visualSpec && typeof parsed.visualSpec === 'object' && !Array.isArray(parsed.visualSpec)
        ? (parsed.visualSpec as Record<string, unknown>)
        : {};
    const VALID_VALVETRAINS = new Set(['SOHC', 'DOHC', 'OHV', 'Lainnya']);
    const rawCyl = typeof rawVisual.cylinders === 'number' && Number.isFinite(rawVisual.cylinders) ? Math.round(rawVisual.cylinders) : 1;
    const visualSpec = {
      hasRadiator: Boolean(rawVisual.hasRadiator),
      transmissionType: rawVisual.transmissionType === 'cvt' || (rawVisual.transmissionType !== 'chain' && detectedType === 'matic') ? 'cvt' : 'chain',
      hasRearDisc: Boolean(rawVisual.hasRearDisc),
      hasAbs: Boolean(rawVisual.hasAbs),
      valveTrain: VALID_VALVETRAINS.has(rawVisual.valveTrain as string) ? rawVisual.valveTrain : 'SOHC',
      cylinders: Math.min(4, Math.max(1, rawCyl)),
      stroke: rawVisual.stroke === '2-stroke' ? '2-stroke' : '4-stroke',
      fuelSystemType: rawVisual.fuelSystemType === 'carburetor' ? 'carburetor' : 'injection',
    };

    res.json({
      brand: clampString(parsed.brand, 60) || brand || 'Tidak diketahui',
      model: clampString(parsed.model, 80) || model || queryLabel,
      year: clampString(parsed.year, 20) || year || 'Terbaru / Umum',
      detectedType,
      summary: clampString(parsed.summary, 400),
      engine: clampString(parsed.engine, 160) || '-',
      fuelSystem: clampString(parsed.fuelSystem, 100) || '-',
      transmission: clampString(parsed.transmission, 100) || '-',
      maxPower: clampString(parsed.maxPower, 100) || '-',
      maxTorque: clampString(parsed.maxTorque, 100) || '-',
      oilCapacity: clampString(parsed.oilCapacity, 100) || '-',
      gearOilCapacity: clampString(parsed.gearOilCapacity, 80) || '-',
      coolingSystem: clampString(parsed.coolingSystem, 100) || '-',
      sparkPlug: clampString(parsed.sparkPlug, 80) || '-',
      tireFront: clampString(parsed.tireFront, 80) || '-',
      tireRear: clampString(parsed.tireRear, 80) || '-',
      brakeFront: clampString(parsed.brakeFront, 80) || '-',
      brakeRear: clampString(parsed.brakeRear, 80) || '-',
      fuelTank: clampString(parsed.fuelTank, 60) || '-',
      battery: clampString(parsed.battery, 80) || '-',
      curbWeight: clampString(parsed.curbWeight, 60) || '-',
      commonNotes: clampStringArray(parsed.commonNotes, 4, 240),
      knownIssues: clampStringArray(parsed.knownIssues, 5, 140),
      visualSpec,
      confidenceNote: clampString(parsed.confidenceNote, 320),
      sources,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    handleAiError(
      res,
      err,
      'AI Bike Profile',
      'Gagal memuat spesifikasi resmi motor saat ini. Silakan coba beberapa saat lagi.',
    );
  }
});

app.post('/api/diagnose', aiRateLimiter, async (req, res) => {
  try {
    const rawSymptom = clampString(req.body?.symptom, 1001);
    const rawBikeType = clampString(req.body?.bikeType, 20);
    const rawContext = Array.isArray(req.body?.history) ? req.body.history : [];

    if (!rawSymptom || rawSymptom.length < 4) {
      res.status(400).json({
        error: 'Mohon jelaskan keluhan motor minimal 4 karakter agar analisa lebih akurat.',
      });
      return;
    }

    if (rawSymptom.length > 1000) {
      res.status(400).json({
        error: 'Deskripsi keluhan terlalu panjang (maksimal 1.000 karakter).',
      });
      return;
    }

    const bikeType: BikeType = VALID_BIKE_SET.has(rawBikeType) ? (rawBikeType as BikeType) : 'matic';

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Layanan AI belum dikonfigurasi. Pastikan GEMINI_API_KEY telah diatur pada panel Secrets.',
      });
      return;
    }

    const bikeLabel =
      bikeType === 'matic'
        ? 'Motor Matic (transmisi otomatis CVT)'
        : bikeType === 'bebek'
          ? 'Motor Bebek (transmisi semi-otomatis dengan rantai)'
          : 'Motor Sport (kopling manual, rantai, beberapa bermesin DOHC/radiator)';

    const historyLines = rawContext
      .slice(-4)
      .filter(
        (item: unknown): item is {role: 'user' | 'assistant'; text: string} =>
          Boolean(item) &&
          typeof item === 'object' &&
          ((item as {role?: unknown}).role === 'user' || (item as {role?: unknown}).role === 'assistant') &&
          typeof (item as {text?: unknown}).text === 'string',
      )
      .map(
        (item: {role: 'user' | 'assistant'; text: string}) =>
          `${item.role === 'user' ? 'Pengguna' : 'Diagnosa'}: ${item.text.trim().slice(0, 300)}`,
      )
      .join('\n');

    const bikeProfile = sanitizeBikeProfileContext(req.body?.bikeProfile);
    const bikeProfileText = formatBikeProfileContext(bikeProfile);
    const mechanicNotes = sanitizeMechanicNotesContext(req.body?.mechanicNotes);
    const mechanicNotesText = formatMechanicNotesContext(mechanicNotes);

    const promptText = [
      `Jenis sepeda motor: ${bikeLabel}`,
      bikeProfileText ? `Spesifikasi motor aktif:\n${bikeProfileText}` : '',
      mechanicNotesText || '',
      historyLines ? `Riwayat percakapan sebelumnya:\n${historyLines}` : '',
      `Keluhan pengguna: "${rawSymptom}"`,
      `Daftar ID komponen valid (HANYA pilih dari daftar ini untuk relatedPartIds): ${ALLOWED_PART_IDS.join(', ')}`,
      'Berikan analisa teknis yang praktis, ramah, aman, dan sesuai karakter/spesifikasi motor di atas.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const deepResearch = Boolean(req.body?.deepResearch);

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptText,
      system_instruction:
        'Anda adalah mekanik senior sepeda motor di Indonesia yang menganalisa secara mendalam dari berbagai sumber referensi teknis (buku manual servis pabrikan, buletin teknis, dan pengalaman diagnosa bengkel). Jika terdapat ingatan solusi lapangan dari mekanik sungguhan yang cocok dengan motor/gejala, prioritaskan sebagai referensi nyata dan sebutkan secara singkat. Jika spesifikasi merek/model motor disediakan, sesuaikan analisa dengan spek resmi motor tersebut. Pilih 1 sampai 4 ID komponen paling relevan dari daftar ID valid untuk sorotan visual, dan pilih conditionAnimation.effect yang paling menggambarkan kondisi fisik motor agar diagram 2D/3D dapat menganimasikan gejalanya.',
      ...(deepResearch ? {tools: [{type: 'google_search' as const}]} : {}),
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: DIAGNOSIS_SCHEMA,
      },
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const parsed = parseJsonObject(interaction.output_text);
    if (!parsed) {
      res.status(502).json({
        error: 'Model AI tidak mengembalikan hasil diagnosa yang valid. Silakan coba kembali.',
      });
      return;
    }

    const severity: SeverityLevel = VALID_SEVERITIES.includes(parsed.severity as SeverityLevel)
      ? (parsed.severity as SeverityLevel)
      : 'medium';
    const recommendedSystem: CutawaySystem = VALID_SYSTEMS.includes(parsed.recommendedSystem as CutawaySystem)
      ? (parsed.recommendedSystem as CutawaySystem)
      : 'engine';
    const filteredIds = filterValidPartIds(parsed.relatedPartIds, 4);
    const targetPartIds = filteredIds.length > 0 ? filteredIds : ['busi'];

    const VALID_EFFECTS = new Set([
      'normal',
      'overheat',
      'vibration',
      'spark_misfire',
      'smoke',
      'wear_slip',
      'electrical_flicker',
      'brake_fade',
    ]);
    const rawAnim =
      parsed.conditionAnimation && typeof parsed.conditionAnimation === 'object' && !Array.isArray(parsed.conditionAnimation)
        ? (parsed.conditionAnimation as Record<string, unknown>)
        : {};
    const animEffect = VALID_EFFECTS.has(rawAnim.effect as string)
      ? (rawAnim.effect as string)
      : 'normal';
    const rawIntensity = typeof rawAnim.intensity === 'number' ? Math.round(rawAnim.intensity) : 2;
    const conditionAnimation = {
      effect: animEffect,
      targetPartIds,
      intensity: (rawIntensity === 1 || rawIntensity === 3 ? rawIntensity : 2) as 1 | 2 | 3,
      statusLabel: clampString(rawAnim.statusLabel, 60) || 'Perlu Pemeriksaan',
    };

    const VALID_LIKELIHOODS = new Set(['Tinggi', 'Sedang', 'Rendah']);
    const possibleCauses = Array.isArray(parsed.possibleCauses)
      ? parsed.possibleCauses
          .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item))
          .slice(0, 4)
          .map((item) => ({
            title: clampString(item.title, 140) || 'Kemungkinan gangguan komponen',
            likelihood: VALID_LIKELIHOODS.has(item.likelihood as string)
              ? (item.likelihood as 'Tinggi' | 'Sedang' | 'Rendah')
              : 'Sedang',
            reason: clampString(item.reason, 400),
          }))
      : [];

    const sources = extractSafeSources(interaction.steps);

    res.json({
      summary: clampString(parsed.summary, 600) || 'Hasil analisa tersedia.',
      severity,
      recommendedSystem,
      relatedPartIds: targetPartIds,
      possibleCauses,
      inspectionSteps: clampStringArray(parsed.inspectionSteps, 8, 400),
      repairSteps: clampStringArray(parsed.repairSteps, 8, 400),
      workshopAdvice: clampString(parsed.workshopAdvice, 500),
      safetyWarning: clampString(parsed.safetyWarning, 400),
      conditionAnimation,
      sources,
      bikeType,
      query: rawSymptom,
      diagnosedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    handleAiError(
      res,
      err,
      'AI Diagnose',
      'Gagal menganalisa keluhan motor saat ini. Silakan coba beberapa saat lagi.',
    );
  }
});

app.post('/api/repair-guide', aiRateLimiter, async (req, res) => {
  try {
    const rawBikeType = clampString(req.body?.bikeType, 20);
    const partId = clampString(req.body?.partId, 40);
    const partName = clampString(req.body?.partName, 80) || partId;
    const specNote = clampString(req.body?.specNote, 140);
    const issue = clampString(req.body?.issue, 400);
    const symptoms = clampStringArray(req.body?.symptoms, 6, 120);

    if (!partId || !ALLOWED_PART_ID_SET.has(partId)) {
      res.status(400).json({error: 'Komponen motor tidak valid untuk membuat panduan perbaikan.'});
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Layanan AI belum dikonfigurasi. Pastikan GEMINI_API_KEY telah diatur pada panel Secrets.',
      });
      return;
    }

    const bikeType: BikeType = VALID_BIKE_SET.has(rawBikeType) ? (rawBikeType as BikeType) : 'matic';
    const bikeProfile = sanitizeBikeProfileContext(req.body?.bikeProfile);
    const bikeProfileText = formatBikeProfileContext(bikeProfile);
    const mechanicNotes = sanitizeMechanicNotesContext(req.body?.mechanicNotes);
    const mechanicNotesText = formatMechanicNotesContext(mechanicNotes);

    const promptText = [
      `Tipe motor: ${bikeType.toUpperCase()}`,
      bikeProfileText ? `Detail motor spesifik:\n${bikeProfileText}` : '',
      mechanicNotesText || '',
      `Komponen yang diperiksa: ${partName} (ID: ${partId})`,
      specNote ? `Spesifikasi acuan umum: ${specNote}` : '',
      issue ? `Masalah spesifik: ${issue}` : 'Masalah spesifik: Pemeriksaan dan perbaikan gangguan umum.',
      symptoms.length > 0 ? `Gejala yang dipilih pengguna: ${symptoms.join(', ')}` : '',
      'Susun panduan perbaikan langkah demi langkah yang sangat praktis, aman, dan disesuaikan dengan merek/model motor serta catatan lapangan mekanik jika tersedia.',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptText,
      system_instruction:
        'Anda adalah instruktur teknik sepeda motor senior di Indonesia. Buat panduan troubleshoot dan perbaikan langkah demi langkah yang mudah diikuti, mencantumkan kunci/alat nyata, ukuran atau kriteria normal yang konkret (utamakan spek model motor & solusi mekanik sungguhan bila disebutkan), tips mekanik lapangan, dan batas aman kapan harus dibawa ke bengkel.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: REPAIR_GUIDE_SCHEMA,
      },
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const parsed = parseJsonObject(interaction.output_text);
    if (!parsed) {
      res.status(502).json({error: 'AI tidak mengembalikan panduan perbaikan yang valid. Silakan coba lagi.'});
      return;
    }

    const difficulty = VALID_DIFFICULTIES.includes(parsed.difficulty as (typeof VALID_DIFFICULTIES)[number])
      ? (parsed.difficulty as (typeof VALID_DIFFICULTIES)[number])
      : 'Menengah';

    const steps = Array.isArray(parsed.steps)
      ? parsed.steps
          .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object' && !Array.isArray(item))
          .slice(0, 8)
          .map((item) => ({
            title: clampString(item.title, 120) || 'Langkah pemeriksaan',
            action: clampString(item.action, 500),
            tip: clampString(item.tip, 300),
            checkCriteria: clampString(item.checkCriteria, 300),
          }))
      : [];

    res.json({
      overview: clampString(parsed.overview, 600),
      estimatedTime: clampString(parsed.estimatedTime, 60) || '30 - 60 menit',
      difficulty,
      tools: clampStringArray(parsed.tools, 12, 80),
      safetyChecks: clampStringArray(parsed.safetyChecks, 5, 250),
      steps,
      partsToCheck: clampStringArray(parsed.partsToCheck, 8, 80),
      whenToVisitWorkshop: clampString(parsed.whenToVisitWorkshop, 500),
      partId,
      issue: issue || 'Gangguan umum komponen',
      generatedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    handleAiError(res, err, 'AI Repair Guide', 'Gagal menyusun panduan perbaikan saat ini.');
  }
});

app.post('/api/chat', aiRateLimiter, async (req, res) => {
  try {
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const context = req.body?.context && typeof req.body.context === 'object' ? req.body.context : {};

    const cleanMessages = rawMessages
      .slice(-10)
      .filter(
        (m: unknown): m is {role: 'user' | 'assistant'; text: string} =>
          Boolean(m) &&
          typeof m === 'object' &&
          ((m as {role?: unknown}).role === 'user' || (m as {role?: unknown}).role === 'assistant') &&
          typeof (m as {text?: unknown}).text === 'string' &&
          (m as {text: string}).text.trim().length > 0,
      )
      .map((m: {role: 'user' | 'assistant'; text: string}) => ({
        role: m.role,
        text: m.text.trim().slice(0, 1200),
      }));

    if (cleanMessages.length === 0 || cleanMessages[cleanMessages.length - 1].role !== 'user') {
      res.status(400).json({error: 'Mohon ketik pesan terlebih dahulu.'});
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Layanan AI belum dikonfigurasi. Pastikan GEMINI_API_KEY telah diatur pada panel Secrets.',
      });
      return;
    }

    const rawBikeType = clampString((context as {bikeType?: unknown}).bikeType, 20);
    const bikeType: BikeType = VALID_BIKE_SET.has(rawBikeType) ? (rawBikeType as BikeType) : 'matic';
    const selectedPartName = clampString((context as {selectedPartName?: unknown}).selectedPartName, 100);
    const selectedSymptoms = clampStringArray((context as {selectedSymptoms?: unknown}).selectedSymptoms, 6, 120);
    const rawOdometer = (context as {odometer?: unknown}).odometer;
    const odometer =
      typeof rawOdometer === 'number' && Number.isFinite(rawOdometer) && rawOdometer >= 0 && rawOdometer <= 999999
        ? Math.round(rawOdometer)
        : null;

    const bikeProfile = sanitizeBikeProfileContext((context as {bikeProfile?: unknown}).bikeProfile);
    const bikeProfileText = formatBikeProfileContext(bikeProfile);
    const mechanicNotes = sanitizeMechanicNotesContext((context as {mechanicNotes?: unknown}).mechanicNotes);
    const mechanicNotesText = formatMechanicNotesContext(mechanicNotes);

    const contextSummary = [
      `Profil motor aktif: ${bikeType.toUpperCase()}`,
      bikeProfileText ? `\n${bikeProfileText}` : '',
      mechanicNotesText ? `\n${mechanicNotesText}` : '',
      odometer !== null ? `Odometer: ${odometer.toLocaleString('id-ID')} km` : '',
      selectedPartName ? `Komponen yang sedang dilihat pengguna: ${selectedPartName}` : '',
      selectedSymptoms.length > 0 ? `Gejala aktif yang dicentang: ${selectedSymptoms.join(', ')}` : '',
      `Daftar ID komponen valid untuk suggestedPartIds: ${ALLOWED_PART_IDS.join(', ')}`,
    ]
      .filter(Boolean)
      .join('\n');

    const inputSteps = cleanMessages.map((m: {role: 'user' | 'assistant'; text: string}, idx: number) => {
      const contentText =
        idx === cleanMessages.length - 1
          ? `[Konteks aplikasi saat ini]\n${contextSummary}\n\n[Pesan pengguna]\n${m.text}`
          : m.text;
      if (m.role === 'user') {
        return {type: 'user_input' as const, content: [{type: 'text' as const, text: contentText}]};
      }
      return {type: 'model_output' as const, content: [{type: 'text' as const, text: contentText}]};
    });

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: inputSteps,
      system_instruction:
        'Anda adalah Asisten Mekanik MotoSkema berbahasa Indonesia yang ramah, ringkas, dan mengingat seluruh riwayat obrolan serta ingatan solusi lapangan dari mekanik sungguhan yang tersimpan di konteks. Apabila ada catatan solusi mekanik sungguhan yang relevan, manfaatkan sebagai referensi utama dan sebutkan secara natural. Apabila pengguna menyebut atau memilih merek/model motor tertentu, langsung berikan gambaran spesifikasi dan detail teknis yang identik sesuai model tersebut. Selalu gunakan hanya ID dari daftar valid untuk suggestedPartIds.',
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: CHAT_SCHEMA,
      },
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
    });

    const parsed = parseJsonObject(interaction.output_text);
    if (!parsed) {
      res.status(502).json({error: 'Asisten AI tidak memberikan balasan yang valid. Silakan ulangi pertanyaan.'});
      return;
    }

    const recommendedSystem: CutawaySystem = VALID_SYSTEMS.includes(parsed.recommendedSystem as CutawaySystem)
      ? (parsed.recommendedSystem as CutawaySystem)
      : 'engine';

    res.json({
      reply: clampString(parsed.reply, 2000) || 'Bisa ceritakan lebih detail keluhan motornya?',
      suggestedPartIds: filterValidPartIds(parsed.suggestedPartIds, 3),
      recommendedSystem,
      followUpSuggestions: clampStringArray(parsed.followUpSuggestions, 3, 120),
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    handleAiError(res, err, 'AI Chat', 'Gagal menghubungi asisten mekanik AI.');
  }
});

// Return clean JSON 404 for unknown API paths
app.use('/api', (_req, res) => {
  res.status(404).json({error: 'Endpoint API tidak ditemukan.'});
});

// Prevent raw HTML stack traces from leaking on unexpected API errors
app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (req.path.startsWith('/api')) {
    console.error('Unhandled API error:', err instanceof Error ? err.message : 'Unknown error');
    if (!res.headersSent) {
      res.status(500).json({error: 'Terjadi gangguan pada server. Silakan coba beberapa saat lagi.'});
    }
    return;
  }
  next(err);
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MotoSkema server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
