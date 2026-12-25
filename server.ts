import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({limit: '1mb'}));

const VALID_BIKE_TYPES = ['matic', 'bebek', 'sport'] as const;
type BikeType = (typeof VALID_BIKE_TYPES)[number];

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
];

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });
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
  ],
};

app.get('/api/health', (_req, res) => {
  res.json({ok: true});
});

app.post('/api/diagnose', async (req, res) => {
  try {
    const rawSymptom = typeof req.body?.symptom === 'string' ? req.body.symptom.trim() : '';
    const rawBikeType = typeof req.body?.bikeType === 'string' ? req.body.bikeType : 'matic';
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

    const bikeType: BikeType = VALID_BIKE_TYPES.includes(rawBikeType as BikeType)
      ? (rawBikeType as BikeType)
      : 'matic';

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
        (item: unknown): item is {role: string; text: string} =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as {role?: unknown}).role === 'string' &&
          typeof (item as {text?: unknown}).text === 'string',
      )
      .map((item: {role: string; text: string}) => `${item.role === 'user' ? 'Pengguna' : 'Diagnosa'}: ${item.text.slice(0, 300)}`)
      .join('\n');

    const promptText = [
      `Jenis sepeda motor: ${bikeLabel}`,
      historyLines ? `Riwayat percakapan sebelumnya:\n${historyLines}` : '',
      `Keluhan pengguna: "${rawSymptom}"`,
      `Daftar ID komponen valid (HANYA pilih dari daftar ini untuk relatedPartIds): ${ALLOWED_PART_IDS.join(', ')}`,
      'Berikan analisa teknis yang praktis, ramah, aman, dan mudah diikuti pemilik motor maupun mekanik.',
    ]
      .filter(Boolean)
      .join('\n\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptText,
      system_instruction:
        'Anda adalah mekanik senior sepeda motor di Indonesia yang sangat ahli menangani motor Matic, Bebek, dan Sport (injeksi maupun karburator). Jawablah dalam bahasa Indonesia yang ringkas, lugas, dan akurat. Pilih 1 sampai 4 ID komponen paling relevan dari daftar ID valid agar aplikasi dapat menyorot letak kerusakannya secara visual di diagram motor. Hindari mengarang ID di luar daftar. Untuk motor Matic prioritaskan komponen CVT (roller_cvt, vbelt, kampas_ganda, gardan) bila relevan; untuk Bebek dan Sport prioritaskan rantai_roda atau kampas_kopling.',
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

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      res.status(502).json({
        error: 'Model AI tidak mengembalikan hasil diagnosa. Silakan coba kembali.',
      });
      return;
    }

    const parsed = JSON.parse(outputText) as {
      summary: string;
      severity: 'low' | 'medium' | 'high';
      recommendedSystem: 'engine' | 'electrical' | 'transmission' | 'brakes';
      relatedPartIds: string[];
      possibleCauses: Array<{title: string; likelihood: 'Tinggi' | 'Sedang' | 'Rendah'; reason: string}>;
      inspectionSteps: string[];
      repairSteps: string[];
      workshopAdvice: string;
      safetyWarning: string;
    };

    const allowedSet = new Set(ALLOWED_PART_IDS);
    const filteredIds = Array.isArray(parsed.relatedPartIds)
      ? Array.from(new Set(parsed.relatedPartIds.filter((id) => typeof id === 'string' && allowedSet.has(id)))).slice(0, 4)
      : [];

    res.json({
      ...parsed,
      relatedPartIds: filteredIds.length > 0 ? filteredIds : ['busi'],
      bikeType,
      query: rawSymptom,
      diagnosedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof (err as {status?: unknown}).status === 'number'
        ? (err as {status: number}).status
        : 500;
    const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat menganalisa keluhan.';
    console.error('AI Diagnose error:', message);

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
    res.status(500).json({
      error: 'Gagal menganalisa keluhan motor saat ini. Silakan coba beberapa saat lagi.',
    });
  }
});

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

app.post('/api/repair-guide', async (req, res) => {
  try {
    const rawBikeType = typeof req.body?.bikeType === 'string' ? req.body.bikeType : 'matic';
    const partId = typeof req.body?.partId === 'string' ? req.body.partId.trim() : '';
    const partName = typeof req.body?.partName === 'string' ? req.body.partName.trim() : partId;
    const specNote = typeof req.body?.specNote === 'string' ? req.body.specNote.trim() : '';
    const issue = typeof req.body?.issue === 'string' ? req.body.issue.trim() : '';
    const symptoms = Array.isArray(req.body?.symptoms)
      ? req.body.symptoms.filter((s: unknown): s is string => typeof s === 'string').slice(0, 6)
      : [];

    if (!partId || !ALLOWED_PART_IDS.includes(partId)) {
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

    const bikeType: BikeType = VALID_BIKE_TYPES.includes(rawBikeType as BikeType)
      ? (rawBikeType as BikeType)
      : 'matic';

    const promptText = [
      `Tipe motor: ${bikeType.toUpperCase()}`,
      `Komponen yang diperiksa: ${partName} (ID: ${partId})`,
      specNote ? `Spesifikasi acuan: ${specNote}` : '',
      issue ? `Masalah spesifik: ${issue.slice(0, 400)}` : 'Masalah spesifik: Pemeriksaan dan perbaikan gangguan umum.',
      symptoms.length > 0 ? `Gejala yang dipilih pengguna: ${symptoms.join(', ')}` : '',
      'Susun panduan perbaikan langkah demi langkah yang sangat praktis, aman, dan jelas untuk pengguna di Indonesia.',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: promptText,
      system_instruction:
        'Anda adalah instruktur teknik sepeda motor senior di Indonesia. Buat panduan troubleshoot dan perbaikan langkah demi langkah yang mudah diikuti, mencantumkan kunci/alat nyata, ukuran atau kriteria normal yang konkret, tips mekanik lapangan, dan batas aman kapan harus dibawa ke bengkel.',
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

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      res.status(502).json({error: 'AI tidak mengembalikan panduan perbaikan. Silakan coba lagi.'});
      return;
    }

    const parsed = JSON.parse(outputText);
    res.json({
      ...parsed,
      partId,
      issue: issue || 'Gangguan umum komponen',
      generatedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof (err as {status?: unknown}).status === 'number'
        ? (err as {status: number}).status
        : 500;
    console.error('AI Repair Guide error:', err instanceof Error ? err.message : err);
    if (status === 429) {
      res.status(429).json({error: 'Kuota layanan AI sedang penuh. Tunggu sebentar lalu coba lagi.'});
      return;
    }
    res.status(500).json({error: 'Gagal menyusun panduan perbaikan saat ini.'});
  }
});

app.post('/api/chat', async (req, res) => {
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

    const bikeType: BikeType = VALID_BIKE_TYPES.includes(context.bikeType as BikeType)
      ? (context.bikeType as BikeType)
      : 'matic';
    const selectedPartName = typeof context.selectedPartName === 'string' ? context.selectedPartName.slice(0, 100) : '';
    const selectedSymptoms = Array.isArray(context.selectedSymptoms)
      ? context.selectedSymptoms.filter((s: unknown): s is string => typeof s === 'string').slice(0, 6)
      : [];
    const odometer = typeof context.odometer === 'number' && Number.isFinite(context.odometer) ? Math.round(context.odometer) : null;

    const contextSummary = [
      `Profil motor aktif: ${bikeType.toUpperCase()}`,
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
        'Anda adalah Asisten Mekanik MotoSkema berbahasa Indonesia yang ramah, ringkas, dan mengingat seluruh riwayat obrolan. Bantu pengguna mendiagnosa kerusakan motor bertahap (ajukan pertanyaan klarifikasi bila perlu), beri tips perawatan, estimasi servis, dan rekomendasi komponen yang dapat langsung disorot pada diagram 2D/3D/Cutaway. Selalu gunakan hanya ID dari daftar valid untuk suggestedPartIds.',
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

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      res.status(502).json({error: 'Asisten AI tidak memberikan balasan. Silakan ulangi pertanyaan.'});
      return;
    }

    const parsed = JSON.parse(outputText) as {
      reply: string;
      suggestedPartIds: string[];
      recommendedSystem: 'engine' | 'electrical' | 'transmission' | 'brakes';
      followUpSuggestions: string[];
    };

    const allowedSet = new Set(ALLOWED_PART_IDS);
    const filteredIds = Array.isArray(parsed.suggestedPartIds)
      ? Array.from(new Set(parsed.suggestedPartIds.filter((id) => typeof id === 'string' && allowedSet.has(id)))).slice(0, 3)
      : [];

    res.json({
      reply: parsed.reply,
      suggestedPartIds: filteredIds,
      recommendedSystem: parsed.recommendedSystem || 'engine',
      followUpSuggestions: Array.isArray(parsed.followUpSuggestions)
        ? parsed.followUpSuggestions.filter((s) => typeof s === 'string').slice(0, 3)
        : [],
      timestamp: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const status =
      typeof err === 'object' && err !== null && 'status' in err && typeof (err as {status?: unknown}).status === 'number'
        ? (err as {status: number}).status
        : 500;
    console.error('AI Chat error:', err instanceof Error ? err.message : err);
    if (status === 429) {
      res.status(429).json({error: 'Kuota layanan AI sedang penuh. Tunggu sebentar lalu coba lagi.'});
      return;
    }
    res.status(500).json({error: 'Gagal menghubungi asisten mekanik AI.'});
  }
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
