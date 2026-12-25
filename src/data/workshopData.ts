import {BikeType, MotoBrandKey, RidingCondition} from '../types';

export interface RidingConditionMeta {
  id: RidingCondition;
  label: string;
}

export const RIDING_CONDITIONS: RidingConditionMeta[] = [
  {id: 'all', label: 'Semua'},
  {id: 'dingin', label: 'Mesin Dingin'},
  {id: 'langsam', label: 'Langsam'},
  {id: 'tarikan_awal', label: 'Tarikan Awal'},
  {id: 'kecepatan_tinggi', label: 'Top Speed'},
  {id: 'menanjak', label: 'Menanjak'},
  {id: 'pengereman', label: 'Pengereman'},
];

export const SYMPTOM_CONDITIONS: Record<string, RidingCondition[]> = {
  susah_starter: ['dingin', 'langsam'],
  mati_mendadak: ['langsam', 'kecepatan_tinggi', 'menanjak'],
  brebet_tarikan: ['tarikan_awal', 'kecepatan_tinggi', 'menanjak'],
  overheat: ['kecepatan_tinggi', 'menanjak', 'langsam'],
  gredeg_matic: ['tarikan_awal', 'menanjak'],
  matic_loyo: ['kecepatan_tinggi', 'menanjak', 'tarikan_awal'],
  gardan_dengung: ['kecepatan_tinggi', 'tarikan_awal'],
  kopling_selip: ['tarikan_awal', 'menanjak', 'kecepatan_tinggi'],
  rantai_berisik: ['tarikan_awal', 'kecepatan_tinggi', 'pengereman'],
  aki_sering_tekor: ['dingin', 'langsam'],
  lampu_mati_kedip: ['langsam', 'kecepatan_tinggi'],
  mil_berkedip: ['dingin', 'langsam', 'tarikan_awal', 'kecepatan_tinggi'],
  rem_decit: ['pengereman'],
  rem_ngempos: ['pengereman', 'menanjak'],
  setang_getar_rem: ['pengereman', 'kecepatan_tinggi'],
  shock_jedug: ['pengereman', 'kecepatan_tinggi'],
  asap_putih: ['dingin', 'tarikan_awal', 'kecepatan_tinggi'],
  suara_mesin_kasar: ['dingin', 'langsam', 'menanjak'],
  knalpot_nembak: ['pengereman', 'kecepatan_tinggi', 'langsam'],
};

export interface BrandWireConvention {
  brand: MotoBrandKey;
  label: string;
  ground: {name: string; hex: string};
  batteryPlus: {name: string; hex: string};
  ignitionPlus: {name: string; hex: string};
  acCharge: {name: string; hex: string};
  lampAc: {name: string; hex: string};
  pulser: {name: string; hex: string};
  coilSignal: {name: string; hex: string};
  note: string;
}

export const BRAND_WIRE_CONVENTIONS: Record<MotoBrandKey, BrandWireConvention> = {
  honda: {
    brand: 'honda',
    label: 'Honda',
    ground: {name: 'Hijau', hex: '#22c55e'},
    batteryPlus: {name: 'Merah', hex: '#ef4444'},
    ignitionPlus: {name: 'Hitam', hex: '#94a3b8'},
    acCharge: {name: 'Putih', hex: '#f8fafc'},
    lampAc: {name: 'Kuning', hex: '#eab308'},
    pulser: {name: 'Biru / Kuning', hex: '#38bdf8'},
    coilSignal: {name: 'Hitam / Kuning', hex: '#f59e0b'},
    note: 'Pada motor injeksi Honda (PGM-FI), kabel massa utama selalu Hijau dan output kontak 12V adalah Hitam.',
  },
  yamaha: {
    brand: 'yamaha',
    label: 'Yamaha',
    ground: {name: 'Hitam', hex: '#94a3b8'},
    batteryPlus: {name: 'Merah', hex: '#ef4444'},
    ignitionPlus: {name: 'Cokelat', hex: '#d97706'},
    acCharge: {name: 'Putih', hex: '#f8fafc'},
    lampAc: {name: 'Kuning / Merah', hex: '#eab308'},
    pulser: {name: 'Putih / Merah', hex: '#38bdf8'},
    coilSignal: {name: 'Oranye', hex: '#fb923c'},
    note: 'Yamaha memakai Hitam untuk massa bodi dan Cokelat sebagai arus 12V setelah kunci kontak ON.',
  },
  suzuki: {
    brand: 'suzuki',
    label: 'Suzuki',
    ground: {name: 'Hitam / Putih', hex: '#cbd5e1'},
    batteryPlus: {name: 'Merah', hex: '#ef4444'},
    ignitionPlus: {name: 'Oranye', hex: '#fb923c'},
    acCharge: {name: 'Putih / Merah', hex: '#f8fafc'},
    lampAc: {name: 'Kuning / Putih', hex: '#eab308'},
    pulser: {name: 'Biru / Kuning', hex: '#38bdf8'},
    coilSignal: {name: 'Putih / Biru', hex: '#60a5fa'},
    note: 'Suzuki menandai massa dengan Hitam strip Putih dan jalur 12V kontak dengan Oranye.',
  },
  kawasaki: {
    brand: 'kawasaki',
    label: 'Kawasaki',
    ground: {name: 'Hitam / Kuning', hex: '#94a3b8'},
    batteryPlus: {name: 'Putih', hex: '#f8fafc'},
    ignitionPlus: {name: 'Cokelat', hex: '#d97706'},
    acCharge: {name: 'Kuning', hex: '#eab308'},
    lampAc: {name: 'Merah / Kuning', hex: '#f97316'},
    pulser: {name: 'Putih / Hijau', hex: '#4ade80'},
    coilSignal: {name: 'Hitam', hex: '#64748b'},
    note: 'Kawasaki menggunakan Hitam strip Kuning sebagai massa rangka dan Putih untuk suplai aki utama.',
  },
};

export interface WiringNodeInfo {
  id: string;
  label: string;
  shortLabel: string;
  x: number;
  y: number;
  w: number;
  h: number;
  partId: string;
  wireKey: keyof Pick<
    BrandWireConvention,
    'batteryPlus' | 'ignitionPlus' | 'acCharge' | 'lampAc' | 'pulser' | 'coilSignal'
  >;
  meterMode: string;
  normalRange: string;
  faultRange: string;
  functionDesc: string;
  checkTip: string;
}

export const WIRING_NODES: WiringNodeInfo[] = [
  {
    id: 'aki',
    label: 'Aki 12V (Battery)',
    shortLabel: 'AKI 12V',
    x: 56,
    y: 78,
    w: 112,
    h: 58,
    partId: 'aki',
    wireKey: 'batteryPlus',
    meterMode: 'DC V (20V)',
    normalRange: '12,5 – 12,8 V (OFF) · 13,5 – 14,5 V (HIDUP)',
    faultRange: '< 12,0 V (tekor) atau > 15,0 V (overcharge)',
    functionDesc: 'Sumber arus searah (DC) utama untuk starter, ECU/injeksi, klakson, dan stabilisasi tegangan.',
    checkTip: 'Ukur langsung di kutub (+) dan (–) dengan multimeter mode DC Volt. Turun di bawah 10 V saat starter menandakan aki lemah.',
  },
  {
    id: 'sekring',
    label: 'Sekring Utama (Fuse)',
    shortLabel: 'SEKRING',
    x: 224,
    y: 82,
    w: 102,
    h: 50,
    partId: 'sekring',
    wireKey: 'batteryPlus',
    meterMode: 'Continuity / DC V',
    normalRange: '0,0 – 0,2 Ω (tersambung) · Tegangan sama dgn aki',
    faultRange: 'OL / putus · Tegangan keluar 0 V',
    functionDesc: 'Pengaman korsleting jalur utama sebelum masuk ke kunci kontak, ECU, dan beban lampu.',
    checkTip: 'Cek kedua kaki sekring saat terpasang; jika satu sisi 12,6 V dan sisi lain 0 V, sekring putus. Cari penyebab korslet sebelum ganti baru.',
  },
  {
    id: 'kontak',
    label: 'Kunci Kontak (Ignition)',
    shortLabel: 'KONTAK',
    x: 382,
    y: 82,
    w: 108,
    h: 50,
    partId: 'sekring',
    wireKey: 'ignitionPlus',
    meterMode: 'DC V (20V)',
    normalRange: 'OFF: 0 V · ON: ≥ 12,2 V',
    faultRange: 'ON tapi tegangan drop > 1 V / putus-putus',
    functionDesc: 'Saklar utama pemutus dan penyambung arus 12V DC ke ECU, pompa bensin, koil, dan lampu.',
    checkTip: 'Goyangkan kabel bawah rumah kontak saat ON; jika lampu spidometer berkedip, periksa soket/pin yang korosi atau kendor.',
  },
  {
    id: 'spul',
    label: 'Spul / Stator & Pulser',
    shortLabel: 'SPUL / STATOR',
    x: 56,
    y: 228,
    w: 126,
    h: 62,
    partId: 'spul',
    wireKey: 'acCharge',
    meterMode: 'AC V / Ohm (200Ω)',
    normalRange: 'Pengisian: 0,2 – 1,2 Ω · 14 – 60 V AC (digas)',
    faultRange: 'Tahanan 0 Ω (korslet massa) atau OL (lilitan putus)',
    functionDesc: 'Pembangkit listrik arus bolak-balik (AC) dari putaran magnet kruk as sekaligus sinyal waktu pengapian (CKP/Pulser).',
    checkTip: 'Cabut soket spul, ukur antar fasa dan pastikan tidak ada kontinuitas ke massa bodi mesin.',
  },
  {
    id: 'kiprok',
    label: 'Kiprok / Regulator',
    shortLabel: 'KIPROK',
    x: 242,
    y: 228,
    w: 120,
    h: 62,
    partId: 'kiprok',
    wireKey: 'acCharge',
    meterMode: 'DC V (20V)',
    normalRange: 'Output ke aki: 13,5 – 14,5 V DC @ 4.000 RPM',
    faultRange: '< 13,0 V (tidak ngecas) atau > 15,0 V (aki melembung)',
    functionDesc: 'Menyearahkan arus AC dari spul menjadi DC dan membatasi tegangan agar aki & lampu tidak rusak.',
    checkTip: 'Hidupkan mesin lalu naikkan RPM sedang. Jika tegangan aki tidak naik atau justru tembus 15 V lebih, kiprok bermasalah.',
  },
  {
    id: 'ecu',
    label: 'ECU / ECM / CDI',
    shortLabel: 'ECU / CDI',
    x: 422,
    y: 222,
    w: 120,
    h: 66,
    partId: 'ecu',
    wireKey: 'pulser',
    meterMode: 'DC V / Sensor 5V',
    normalRange: 'Suplai 12V stabil · Referensi sensor 4,8 – 5,2 V DC',
    faultRange: 'Tegangan referensi hilang / lampu MIL berkedip',
    functionDesc: 'Otak pengatur waktu pengapian, durasi semprot injektor, bacaan sensor, dan manajemen lampu indikator MIL.',
    checkTip: 'Selalu cek massa rangka dan tegangan aki terlebih dulu sebelum menyimpulkan ECU/ECM rusak.',
  },
  {
    id: 'koil',
    label: 'Koil & Busi',
    shortLabel: 'KOIL / BUSI',
    x: 598,
    y: 226,
    w: 112,
    h: 58,
    partId: 'koil',
    wireKey: 'coilSignal',
    meterMode: 'Ohm (20kΩ)',
    normalRange: 'Primer: 0,5 – 3,5 Ω · Sekunder: 6 – 18 kΩ',
    faultRange: 'OL (kumparan putus) atau percikan api lemah/merah',
    functionDesc: 'Menaikkan pulsa tegangan rendah dari ECU/CDI menjadi ribuan volt agar busi memercik biru di ruang bakar.',
    checkTip: 'Cek kop busi yang retak/kendor dan pastikan kabel massa koil menempel bersih pada rangka.',
  },
  {
    id: 'lampu',
    label: 'Lampu, Sein & Klakson',
    shortLabel: 'LAMPU & BEBAN',
    x: 556,
    y: 80,
    w: 146,
    h: 54,
    partId: 'lampu_depan',
    wireKey: 'lampAc',
    meterMode: 'DC V / AC V',
    normalRange: '12,0 – 14,2 V stabil saat saklar ON',
    faultRange: 'Drop < 11 V (redup) atau lonjakan > 15 V (putus)',
    functionDesc: 'Beban penerangan utama, rem, sein, dan klakson yang mengandalkan stabilitas tegangan dari kiprok/aki.',
    checkTip: 'Jika lampu depan sering putus saat RPM tinggi, curigai kiprok gagal membatasi tegangan atau soket massa berkarat.',
  },
];

export interface MilCodeEntry {
  brand: MotoBrandKey;
  code: string;
  longBlinks: number;
  shortBlinks: number;
  dtc: string;
  sensor: string;
  partId: string;
  symptom: string;
  checks: string[];
  resetTip: string;
}

export const MIL_CODES: MilCodeEntry[] = [
  // HONDA PGM-FI
  {
    brand: 'honda',
    code: '1',
    longBlinks: 0,
    shortBlinks: 1,
    dtc: 'P0105 / P0107',
    sensor: 'Sensor MAP (Manifold Absolute Pressure)',
    partId: 'injektor',
    symptom: 'Langsam tidak stabil, tarikan tersendat, konsumsi BBM boros.',
    checks: ['Cek selang vakum/soket sensor MAP di throttle body', 'Pastikan kabel sinyal referensi 5V tidak putus', 'Bersihkan kotoran kerak di jalur intake'],
    resetTip: 'Jumper soket DLC (kabel cokelat–hijau), putar kontak ON, cabut jumper 3 detik lalu pasang lagi hingga MIL berkedip cepat.',
  },
  {
    brand: 'honda',
    code: '7',
    longBlinks: 0,
    shortBlinks: 7,
    dtc: 'P0117 / P0118',
    sensor: 'Sensor ECT / EOT (Suhu Mesin / Oli)',
    partId: 'radiator',
    symptom: 'Sulit starter saat dingin, kipas radiator menyala terus atau mati.',
    checks: ['Periksa soket sensor suhu di sisi blok silinder', 'Ukur tahanan sensor (menurun saat mesin panas)', 'Cek kabel apakah terjepit atau putus'],
    resetTip: 'Setelah soket/sensor diperbaiki, reset memori ECM lewat soket DLC dan panaskan mesin 5 menit.',
  },
  {
    brand: 'honda',
    code: '8',
    longBlinks: 0,
    shortBlinks: 8,
    dtc: 'P0122 / P0123',
    sensor: 'Sensor TPS (Throttle Position Sensor)',
    partId: 'injektor',
    symptom: 'Brebet saat bukaan gas awal/tengah, RPM telat turun.',
    checks: ['Cek tegangan keluaran TPS (sekitar 0,5 V gas tutup → 4,5 V gas penuh)', 'Periksa soket TPS dari air/korosi', 'Lakukan reset posisi throttle setelah pembersihan TB'],
    resetTip: 'Reset ECM & reset bukaan TP (jumper DLC + sensor EOT sesuai manual servis Honda).',
  },
  {
    brand: 'honda',
    code: '9',
    longBlinks: 0,
    shortBlinks: 9,
    dtc: 'P0112 / P0113',
    sensor: 'Sensor IAT (Intake Air Temperature)',
    partId: 'filter_udara',
    symptom: 'Sedikit brebet saat cuaca dingin/hujan, campuran kurang ideal.',
    checks: ['Pastikan soket sensor udara di kotak filter/throttle body terpasang rapat', 'Periksa kabel warna abu-abu/hijau-oranye dari gigitan tikus'],
    resetTip: 'Hapus histori kedipan via jumper soket DLC setelah soket terpasang rapat.',
  },
  {
    brand: 'honda',
    code: '12',
    longBlinks: 1,
    shortBlinks: 2,
    dtc: 'P0201',
    sensor: 'Injektor Bahan Bakar',
    partId: 'injektor',
    symptom: 'Mesin tidak mau hidup atau pincang parah.',
    checks: ['Ukur tahanan koil injektor (normal sekitar 10 – 13 Ω)', 'Cek suplai 12V ke konektor injektor saat kontak ON', 'Periksa sambungan kabel ke ECM'],
    resetTip: 'Hapus kode DLC; pastikan injektor berbunyi "tik-tik" halus saat starter.',
  },
  {
    brand: 'honda',
    code: '21',
    longBlinks: 2,
    shortBlinks: 1,
    dtc: 'P0131 / P0132',
    sensor: 'Sensor O2 (Oksigen / Lambda)',
    partId: 'knalpot',
    symptom: 'BBM lebih boros, tenaga agak berat, kadang knalpot nembak.',
    checks: ['Periksa soket sensor O2 di leher knalpot/head silinder', 'Pastikan kabel tidak meleleh kena pipa knalpot', 'Cek apakah ada kebocoran paking knalpot'],
    resetTip: 'Bersihkan ujung sensor dari kerak kering bila tidak putus, lalu reset ECM via DLC.',
  },
  {
    brand: 'honda',
    code: '29',
    longBlinks: 2,
    shortBlinks: 9,
    dtc: 'P0505',
    sensor: 'IACV (Katup Langsam Otomatis)',
    partId: 'injektor',
    symptom: 'Langsam terlalu tinggi atau mudah mati saat gas dilepas.',
    checks: ['Bersihkan kerak karbon pada katup & saluran udara IACV di throttle body', 'Cek konektor 4 pin IACV'],
    resetTip: 'Setelah dibersihkan, lakukan reset ECM dan biarkan langsam 10 menit agar ECM kalibrasi ulang.',
  },
  {
    brand: 'honda',
    code: '33',
    longBlinks: 3,
    shortBlinks: 3,
    dtc: 'P0601',
    sensor: 'Memori Internal ECM / ECU',
    partId: 'ecu',
    symptom: 'MIL berkedip terus meski semua sensor normal, mesin kadang pincang.',
    checks: ['Cek kestabilan tegangan aki dan pengisian kiprok', 'Periksa massa bodi & konektor ECM dari lembap/jamur'],
    resetTip: 'Jika kode 33 tetap muncul setelah reset DLC & aki sehat, ECM perlu pemeriksaan spesialis.',
  },
  {
    brand: 'honda',
    code: '52',
    longBlinks: 5,
    shortBlinks: 2,
    dtc: 'P0335',
    sensor: 'Sensor CKP (Crankshaft Position)',
    partId: 'spul',
    symptom: 'Mesin mati mendadak atau tidak mau distarter sama sekali.',
    checks: ['Periksa soket CKP (dekat spul/stator) dari gosong atau leleh', 'Cek kotoran gram besi di ujung magnet pulser/CKP', 'Ukur kontinuitas kabel menuju ECM'],
    resetTip: 'Kode 52 sering disebabkan soket spul/CKP panas & gosong pada matic Honda — ganti soket & reset DLC.',
  },
  {
    brand: 'honda',
    code: '54',
    longBlinks: 5,
    shortBlinks: 4,
    dtc: 'P1000',
    sensor: 'Sensor Kemiringan (Bank Angle Sensor)',
    partId: 'ecu',
    symptom: 'Mesin tidak bisa hidup setelah motor jatuh atau terguncang keras.',
    checks: ['Pastikan posisi sensor kemiringan tegak dan panah menghadap ke atas', 'Cek soket sensor di area depan/bodi'],
    resetTip: 'Putar kontak OFF selama 10 detik, tegakkan motor, lalu putar ON kembali.',
  },

  // YAMAHA FI
  {
    brand: 'yamaha',
    code: '12',
    longBlinks: 1,
    shortBlinks: 2,
    dtc: 'P0335',
    sensor: 'Sensor CKP / Pulser',
    partId: 'spul',
    symptom: 'Motor mogok total, tidak ada percikan api busi.',
    checks: ['Cek soket CKP/spul dan kabel di dekat blok kiri', 'Periksa celah & kebersihan pickup pulser dari gram besi'],
    resetTip: 'Pada Yamaha FI, perbaiki kabel/sensor lalu hapus histori lewat mode Diagnostik spidometer atau scanner.',
  },
  {
    brand: 'yamaha',
    code: '13',
    longBlinks: 1,
    shortBlinks: 3,
    dtc: 'P0105',
    sensor: 'Sensor Tekanan Udara Intake (IAPS)',
    partId: 'injektor',
    symptom: 'Putaran mesin kasar, berebet di bukaan gas rendah.',
    checks: ['Periksa selang dan konektor sensor di throttle body', 'Pastikan sensor tidak terendam bensin/oli'],
    resetTip: 'Hapus error dengan scanner OBD/Diag Yamaha setelah perbaikan.',
  },
  {
    brand: 'yamaha',
    code: '14',
    longBlinks: 1,
    shortBlinks: 4,
    dtc: 'P0108',
    sensor: 'Selang Sensor Tekanan Intake Tersumbat / Bocor',
    partId: 'filter_udara',
    symptom: 'Gas ngempos dan langsam naik-turun.',
    checks: ['Periksa selang kecil intake dari retak atau terlipat', 'Bersihkan lubang vakum throttle body'],
    resetTip: 'Reset memori error setelah selang vakum dipastikan rapat.',
  },
  {
    brand: 'yamaha',
    code: '15',
    longBlinks: 1,
    shortBlinks: 5,
    dtc: 'P0122',
    sensor: 'Sensor TPS (Throttle Position Sensor)',
    partId: 'injektor',
    symptom: 'Akselerasi tersendat, lampu MIL menyala saat gas ditarik.',
    checks: ['Cek nilai bukaan TPS lewat mode Diag (normal 14–18 saat tutup, 95–102 saat penuh)', 'Bersihkan konektor 3 pin TPS'],
    resetTip: 'Ganti/stel TPS bila angka meloncat-loncat, lalu reset kode.',
  },
  {
    brand: 'yamaha',
    code: '21',
    longBlinks: 2,
    shortBlinks: 1,
    dtc: 'P0117',
    sensor: 'Sensor Suhu Mesin / Coolant (WTS)',
    partId: 'radiator',
    symptom: 'Mesin sulit hidup pagi hari, kipas radiator tidak normal.',
    checks: ['Periksa kabel & soket sensor suhu di dekat kepala silinder', 'Cek volume coolant radiator'],
    resetTip: 'Reset melalui scanner setelah sensor terbaca normal.',
  },
  {
    brand: 'yamaha',
    code: '30',
    longBlinks: 3,
    shortBlinks: 0,
    dtc: 'P1601',
    sensor: 'Lean Angle Sensor (Motor Pernah Jatuh)',
    partId: 'ecu',
    symptom: 'Mesin tidak mau hidup setelah terjatuh.',
    checks: ['Tegakkan motor dan pastikan sensor kemiringan tidak lepas dari dudukannya'],
    resetTip: 'Matikan kunci kontak 10 detik, lalu hidupkan kembali.',
  },
  {
    brand: 'yamaha',
    code: '37',
    longBlinks: 3,
    shortBlinks: 7,
    dtc: 'P0505',
    sensor: 'ISC (Idle Speed Control)',
    partId: 'injektor',
    symptom: 'Langsam sangat tinggi atau mati saat berhenti di lampu merah.',
    checks: ['Bersihkan ujung plunger ISC & jalurnya di throttle body', 'Pastikan O-ring tidak sobek'],
    resetTip: 'Gunakan scanner untuk reset ISC learning setelah pembersihan.',
  },
  {
    brand: 'yamaha',
    code: '42',
    longBlinks: 4,
    shortBlinks: 2,
    dtc: 'P0500',
    sensor: 'Sensor Kecepatan (Speed Sensor)',
    partId: 'cakram',
    symptom: 'Angka spidometer diam di 0 km/jam saat motor berjalan.',
    checks: ['Cek kabel sensor kecepatan di hub roda depan / gearbox / roda belakang', 'Periksa ring pulser ABS/speed dari kotoran'],
    resetTip: 'Setelah kabel disambung, jalankan motor beberapa ratus meter dan hapus kode jika perlu.',
  },
  {
    brand: 'yamaha',
    code: '46',
    longBlinks: 4,
    shortBlinks: 6,
    dtc: 'P0560',
    sensor: 'Tegangan Suplai Sistem Pengisian Tidak Normal',
    partId: 'kiprok',
    symptom: 'Lampu redup/terang tidak stabil, aki cepat tekor atau panas.',
    checks: ['Ukur tegangan aki saat mesin hidup (normal 13,5 – 14,5 V)', 'Cek soket kiprok & lilitan spul'],
    resetTip: 'Perbaiki sistem pengisian (aki/kiprok/spul); kode 46 hilang begitu tegangan stabil.',
  },

  // SUZUKI FI
  {
    brand: 'suzuki',
    code: 'C12',
    longBlinks: 1,
    shortBlinks: 2,
    dtc: 'P0335',
    sensor: 'Sensor CKP (Crankshaft Position)',
    partId: 'spul',
    symptom: 'Mesin tidak bisa distarter atau mati tiba-tiba.',
    checks: ['Ukur tahanan pickup pulser/CKP', 'Periksa soket dari spul ke ECU'],
    resetTip: 'Masuk Dealer Mode Suzuki, perbaiki gangguan, lalu hapus histori dengan scanner.',
  },
  {
    brand: 'suzuki',
    code: 'C14',
    longBlinks: 1,
    shortBlinks: 4,
    dtc: 'P0122',
    sensor: 'Sensor TPS (Throttle Position)',
    partId: 'injektor',
    symptom: 'Tarikan tersendat di putaran bawah-tengah.',
    checks: ['Cek posisi garis indikator TPS pada Dealer Mode (posisi tengah)', 'Periksa soket TPS'],
    resetTip: 'Setel ulang posisi TPS dan pastikan kabel sinyal stabil.',
  },
  {
    brand: 'suzuki',
    code: 'C15',
    longBlinks: 1,
    shortBlinks: 5,
    dtc: 'P0117',
    sensor: 'Sensor ECT (Suhu Mesin)',
    partId: 'radiator',
    symptom: 'Boros bensin dan susah hidup saat dingin.',
    checks: ['Cek kabel & tahanan sensor suhu mesin', 'Pastikan soket tidak longgar'],
    resetTip: 'Bersihkan pin konektor, ganti sensor bila tahanan di luar spesifikasi.',
  },
  {
    brand: 'suzuki',
    code: 'C24',
    longBlinks: 2,
    shortBlinks: 4,
    dtc: 'P0351',
    sensor: 'Sinyal Pengapian / Koil Primer',
    partId: 'koil',
    symptom: 'Api busi hilang atau mesin pincang.',
    checks: ['Ukur tahanan primer/sekunder koil', 'Pastikan kabel Oranye & Putih/Biru tidak putus'],
    resetTip: 'Periksa pengapian dan massa koil, lalu restart kontak.',
  },
  {
    brand: 'suzuki',
    code: 'C32',
    longBlinks: 3,
    shortBlinks: 2,
    dtc: 'P0201',
    sensor: 'Injektor Bahan Bakar',
    partId: 'injektor',
    symptom: 'Mesin sulit hidup / tidak ada semprotan bensin.',
    checks: ['Ukur tahanan injektor (~11–13 Ω)', 'Periksa suplai 12V dari sekring & relay'],
    resetTip: 'Pastikan konektor mengunci rapat dan uji suara klik injektor.',
  },
  {
    brand: 'suzuki',
    code: 'C41',
    longBlinks: 4,
    shortBlinks: 1,
    dtc: 'P0230',
    sensor: 'Relay / Jalur Pompa Bensin (Fuel Pump)',
    partId: 'pompa_bensin',
    symptom: 'Tidak ada suara dengung pompa bensin saat kontak ON.',
    checks: ['Cek sekring fuel pump & relay', 'Ukur tegangan 12V di soket tangki saat kontak ON'],
    resetTip: 'Pastikan tidak ada kabel pompa bensin terjepit di bawah jok/tangki.',
  },

  // KAWASAKI FI
  {
    brand: 'kawasaki',
    code: '11',
    longBlinks: 1,
    shortBlinks: 1,
    dtc: 'P0122',
    sensor: 'Main Throttle Sensor (TPS)',
    partId: 'injektor',
    symptom: 'Respons gas terlambat atau brebet.',
    checks: ['Cek voltase output TPS saat tutup dan gas penuh', 'Periksa kabel sensor di throttle body'],
    resetTip: 'Hubungkan kabel diagnosa ke massa untuk membaca/hapus kode servis sesuai buku Kawasaki.',
  },
  {
    brand: 'kawasaki',
    code: '12',
    longBlinks: 1,
    shortBlinks: 2,
    dtc: 'P0105',
    sensor: 'Sensor Tekanan Udara Masuk (IAP)',
    partId: 'injektor',
    symptom: 'Putaran langsam kasar dan tenaga turun.',
    checks: ['Periksa selang vakum sensor IAP dan soketnya'],
    resetTip: 'Pastikan tidak ada kebocoran vakum pada intake manifold.',
  },
  {
    brand: 'kawasaki',
    code: '14',
    longBlinks: 1,
    shortBlinks: 4,
    dtc: 'P0117',
    sensor: 'Sensor Suhu Air Radiator (Water Temp)',
    partId: 'radiator',
    symptom: 'Indikator suhu tidak akurat & kipas tidak sesuai.',
    checks: ['Periksa tahanan sensor suhu & level cairan pendingin', 'Cek kabel di area thermostat'],
    resetTip: 'Reset kode setelah suhu dan sensor terbaca normal.',
  },
  {
    brand: 'kawasaki',
    code: '21',
    longBlinks: 2,
    shortBlinks: 1,
    dtc: 'P0335',
    sensor: 'Crankshaft Sensor (CKP)',
    partId: 'spul',
    symptom: 'Mesin tidak menyala saat distarter.',
    checks: ['Ukur tahanan pickup sensor crankshaft', 'Cek soket dari magnet ke ECU'],
    resetTip: 'Pastikan rotor magnet bersih dan jarak celah sesuai standar.',
  },
  {
    brand: 'kawasaki',
    code: '32',
    longBlinks: 3,
    shortBlinks: 2,
    dtc: 'P0201',
    sensor: 'Subthrottle / Injektor',
    partId: 'injektor',
    symptom: 'Tarikan tersendat pada putaran menengah-atas.',
    checks: ['Cek soket & pergerakan katup kupu-kupu di throttle body', 'Ukur tahanan motor aktuator'],
    resetTip: 'Periksa konektor bersih dari air sebelum menghapus kode.',
  },
  {
    brand: 'kawasaki',
    code: '51',
    longBlinks: 5,
    shortBlinks: 1,
    dtc: 'P0351',
    sensor: 'Stick Coil / Ignition Coil #1',
    partId: 'koil',
    symptom: 'Mesin pincang, satu silinder tidak bekerja optimal.',
    checks: ['Ukur tahanan koil & periksa karet isolator dari retak/bocor api', 'Cek kabel sinyal menuju ECU'],
    resetTip: 'Ganti koil yang bocor/lemah dan bersihkan busi.',
  },
];

export interface WorkshopProcedureStep {
  title: string;
  action: string;
  toolOrTorque: string;
}

export interface WorkshopProcedure {
  id: string;
  title: string;
  subtitle: string;
  bikeTypes: BikeType[];
  estimatedMinutes: number;
  steps: WorkshopProcedureStep[];
}

export const WORKSHOP_PROCEDURES: WorkshopProcedure[] = [
  {
    id: 'servis_cvt',
    title: 'Servis CVT Lengkap (Anti-Gredeg)',
    subtitle: 'Buka cover, bersihkan rumah roller & kampas ganda, cek v-belt',
    bikeTypes: ['matic'],
    estimatedMinutes: 45,
    steps: [
      {title: 'Siapkan motor & lepas cover CVT', action: 'Standar tengah motor di tempat rata, lepas baut cover CVT menggunakan kunci T8 secara silang lalu simpan baut berurutan sesuai panjangnya.', toolOrTorque: 'Kunci T8 · Torsi rakit 8–10 Nm'},
      {title: 'Lepas mur puli depan & belakang', action: 'Tahan puli dengan tracker CVT (hindari pukul paksa) lalu kendurkan mur pengunci puli depan dan mangkok ganda.', toolOrTorque: 'Tracker CVT + Kunci 22/19 mm'},
      {title: 'Inspeksi v-belt & roller', action: 'Tekuk balik v-belt untuk mencari retak rambut, ukur lebarnya, dan cek permukaan roller apakah sudah peyang/rata.', toolOrTorque: 'Ganti roller bila peyang · V-belt tiap ~24.000 km'},
      {title: 'Bersihkan debu mangkok & kampas ganda', action: 'Semprot bersih area puli dari debu karbon, amplas halus permukaan kampas ganda yang mengilap, lalu bersihkan permukaan dalam mangkok.', toolOrTorque: 'Amplasan 240–400 · Tanpa pelumas di kampas'},
      {title: 'Beri gemuk CVT secukupnya & cek seal', action: 'Oles tipis grease CVT tahan panas pada pin sliding/bearing, hindari mengenai area v-belt atau kampas.', toolOrTorque: 'Grease CVT High-Temp'},
      {title: 'Rakit & kencangkan sesuai torsi', action: 'Pastikan v-belt tidak terjepit di puli depan saat mengencangkan mur. Pasang cover lalu uji putar roda belakang.', toolOrTorque: 'Mur puli: 55–59 Nm · Baut cover: 8–10 Nm'},
    ],
  },
  {
    id: 'tune_up_ringan',
    title: 'Tune-Up Ringan & Cek Ruang Bakar',
    subtitle: 'Busi, filter udara, throttle body / karburator, oli mesin',
    bikeTypes: ['matic', 'bebek', 'sport'],
    estimatedMinutes: 40,
    steps: [
      {title: 'Periksa kondisi & celah busi', action: 'Buka busi saat mesin sudah hangat-dingin. Cek warna elektroda (cokelat bata = normal, hitam basah = terlalu kaya/oli naik).', toolOrTorque: 'Kunci Busi · Celah 0,7–0,9 mm · Torsi 12–16 Nm'},
      {title: 'Cek / ganti filter udara', action: 'Filter kertas/viscous yang sudah hitam penuh debu wajib diganti — jangan disemprot angin terlalu keras agar pori tidak robek.', toolOrTorque: 'Obeng (+) / T8'},
      {title: 'Bersihkan throttle body / karburator', action: 'Lepas selang intake, bersihkan kerak hitam di sekitar koin kupu-kupu dan jalur idle dengan cairan pembersih injeksi.', toolOrTorque: 'Throttle Body Cleaner + lap microfiber'},
      {title: 'Cek tegangan aki & pengisian', action: 'Ukur aki kondisi OFF (12,5–12,8 V) lalu saat mesin hidup putaran sedang (13,5–14,5 V).', toolOrTorque: 'Multimeter DC Volt'},
      {title: 'Setel langsam & reset bila injeksi', action: 'Hidupkan mesin 3–5 menit, pastikan putaran langsam stabil tanpa bunyi ngempos atau pincang.', toolOrTorque: 'Standar idle 1.400–1.700 RPM'},
    ],
  },
  {
    id: 'servis_rem',
    title: 'Ganti Kampas & Kuras Minyak Rem',
    subtitle: 'Pengereman depan/belakang cakram & bleeding udara',
    bikeTypes: ['matic', 'bebek', 'sport'],
    estimatedMinutes: 35,
    steps: [
      {title: 'Lepas pin & kampas rem lama', action: 'Lepas baut kaliper, cabut pin pengunci kampas, keluarkan kampas lama. Jangan tekan tuas rem selama kaliper terbuka.', toolOrTorque: 'Kunci L / T12 · Kunci 8 mm'},
      {title: 'Bersihkan piston & bracket kaliper', action: 'Sikat kerak debu di piston kaliper dan beri sedikit grease khusus karet pada pin slider (jangan mengenai piringan/kampas).', toolOrTorque: 'Brake cleaner + grease silikon'},
      {title: 'Dorong piston kembali & pasang kampas baru', action: 'Tekan piston lurus dan rata ke dalam kaliper. Pasang kampas baru dan kencangkan pin serta baut kaliper.', toolOrTorque: 'Baut kaliper 25–30 Nm'},
      {title: 'Kuras / bleeding minyak rem', action: 'Buka tutup master rem, isi DOT 4 baru, pasang selang bening di nepel bleeder, pompa tuas lalu tahan–buka nepel hingga gelembung udara habis.', toolOrTorque: 'Minyak Rem DOT 3/4 · Lindungi cat bodi'},
      {title: 'Uji tekan & putar roda', action: 'Pompa tuas hingga terasa padat, pastikan roda bebas berputar tanpa seret parah.', toolOrTorque: 'Uji rem pelan di tempat aman'},
    ],
  },
  {
    id: 'ganti_oli',
    title: 'Ganti Oli Mesin, Filter & Cek Gardan',
    subtitle: 'Perawatan pelumasan rutin dengan pengecekan kebocoran',
    bikeTypes: ['matic', 'bebek', 'sport'],
    estimatedMinutes: 20,
    steps: [
      {title: 'Panaskan mesin 2–3 menit', action: 'Agar oli lebih encer dan endapan mudah turun seluruhnya, lalu matikan mesin.', toolOrTorque: 'Wadah penampung oli'},
      {title: 'Buka baut pembuangan & saringan oli', action: 'Lepas baut drain bawah dan tutup dipstick. Bersihkan filter kasa/ganti filter kertas bila sudah jadwalnya.', toolOrTorque: 'Kunci 12/14/17 mm sesuai model'},
      {title: 'Cek ring washer & kencangkan baut', action: 'Periksa kondisi ring aluminium baut drain (ganti bila gepeng). Kencangkan jangan berlebihan agar drat kalter tidak selek.', toolOrTorque: 'Torsi baut oli: 20–24 Nm'},
      {title: 'Isi oli baru sesuai takaran resmi', action: 'Gunakan takaran dan kekentalan sesuai spesifikasi merek/model motor aktif. Cek dipstick pada posisi motor tegak.', toolOrTorque: 'Sesuai kartu spek motor'},
      {title: 'Khusus matic: ganti oli gardan bila jadwalnya', action: 'Buka baut drain & pengisian gardan belakang, tunggu tiris lalu isi 100–120 ml (atau sesuai spek).', toolOrTorque: 'Tiap 8.000 km · Torsi 12–15 Nm'},
    ],
  },
  {
    id: 'bongkar_mesin_atas',
    title: 'Top Overhaul (Cek Piston, Ring & Klep)',
    subtitle: 'Pemeriksaan kompresi, rantai keteng, skir klep & paking',
    bikeTypes: ['matic', 'bebek', 'sport'],
    estimatedMinutes: 120,
    steps: [
      {title: 'Posisikan TDC (Titik Mati Atas)', action: 'Putar magnet hingga tanda T sejajar garis bak mesin dan garis gigi sentrik sejajar kepala silinder.', toolOrTorque: 'Kunci Sok 14/17 mm'},
      {title: 'Lepas tensioner, gigi sentrik & head', action: 'Kendurkan tensioner rantai keteng, ikat rantai agar tidak jatuh ke karter, lalu buka 4 mur head secara menyilang.', toolOrTorque: 'Kunci T10/12 · Torsi rakit 22–28 Nm (silang)'},
      {title: 'Bersihkan kerak & cek kebocoran klep', action: 'Bersihkan kerak kubah ruang bakar dan puncak piston, tuang sedikit bensin ke lubang intake/exhaust untuk cek rembesan klep.', toolOrTorque: 'Skir klep bila rembes'},
      {title: 'Periksa ring piston & dinding silinder', action: 'Cek baret vertikal pada boring, periksa celah ring piston dan seal klep (ganti seal klep jika keras).', toolOrTorque: 'Feeler gauge · Ukur diameter boring'},
      {title: 'Rakit dengan paking baru & setel klep', action: 'Ganti paking head & blok baru, kencangkan silang bertahap, cek ulang tanda TOP, lalu setel celah klep saat mesin dingin.', toolOrTorque: 'Celah klep umum 0,08–0,15 mm (cek spek model)'},
    ],
  },
  {
    id: 'cek_kelistrikan',
    title: 'Audit Kelistrikan & Sistem Pengisian',
    subtitle: 'Urus aki tekor, lampu redup, atau pengisian lemah',
    bikeTypes: ['matic', 'bebek', 'sport'],
    estimatedMinutes: 30,
    steps: [
      {title: 'Ukur tegangan aki kondisi diam', action: 'Motor OFF minimal 1 jam: ukur DC Volt. Di bawah 12,3 V perlu di-charge ulang atau cek kesehatan sel.', toolOrTorque: 'Multimeter DC 20V'},
      {title: 'Cek tegangan saat tombol starter ditekan', action: 'Aki sehat umumnya tetap ≥ 10,0 V saat mesin diputar starter. Jika turun di bawah 9 V, aki drop.', toolOrTorque: 'Multimeter DC 20V'},
      {title: 'Cek pengisian kiprok pada 4.000 RPM', action: 'Nyalakan mesin dan lampu utama: normalnya 13,5 – 14,5 V DC. Lebih dari 15 V = overcharge (kiprok rusak).', toolOrTorque: 'Multimeter DC 20V'},
      {title: 'Ukur tahanan spul & cek kebocoran massa', action: 'Cabut soket spul, ukur antar fasa (0,2–1,2 Ω) dan pastikan OL terhadap massa bodi.', toolOrTorque: 'Multimeter Ohm 200Ω'},
      {title: 'Cek arus bocor (parasitic draw)', action: 'Lepas kutub negatif aki, pasang multimeter seri mode mA saat kontak OFF. Normal < 1–3 mA.', toolOrTorque: 'Multimeter mA DC'},
    ],
  },
];

export function detectBrandKey(brandName?: string | null): MotoBrandKey {
  const s = (brandName || '').toLowerCase();
  if (s.includes('yamaha')) return 'yamaha';
  if (s.includes('suzuki')) return 'suzuki';
  if (s.includes('kawasaki')) return 'kawasaki';
  return 'honda';
}
