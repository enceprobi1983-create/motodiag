import {useState} from 'react';
import {AlertTriangle, Play} from 'lucide-react';
import {ComponentPart} from '../types';

interface PartMechanismDiagramProps {
  part: ComponentPart;
}

type MechanismFamily =
  | 'spark'
  | 'piston'
  | 'valvetrain'
  | 'fuel'
  | 'cvt'
  | 'chain_clutch'
  | 'brake'
  | 'electrical'
  | 'cooling'
  | 'suspension'
  | 'exhaust';

function getFamily(partId: string): MechanismFamily {
  if (partId === 'busi' || partId === 'koil') return 'spark';
  if (partId === 'piston' || partId === 'kruk_as') return 'piston';
  if (partId === 'katup' || partId === 'noken_as' || partId === 'rantai_keteng') return 'valvetrain';
  if (partId === 'injektor' || partId === 'pompa_bensin' || partId === 'filter_udara') return 'fuel';
  if (partId === 'roller_cvt' || partId === 'vbelt' || partId === 'kampas_ganda' || partId === 'gardan') return 'cvt';
  if (partId === 'rantai_roda' || partId === 'kampas_kopling') return 'chain_clutch';
  if (partId === 'master_rem' || partId === 'selang_rem' || partId === 'kaliper' || partId === 'cakram') return 'brake';
  if (partId === 'radiator') return 'cooling';
  if (partId === 'suspensi_depan' || partId === 'suspensi_belakang') return 'suspension';
  if (partId === 'knalpot') return 'exhaust';
  return 'electrical';
}

const MECHANISM_COPY: Record<
  MechanismFamily,
  {working: string; damage: string; faultLabel: string}
> = {
  spark: {
    working: 'Tegangan tinggi dari koil melompati celah elektroda membentuk percikan biru fokus untuk membakar campuran udara-bensin.',
    damage: 'Kerak karbon/oli menumpuk di isolator dan celah melebar, membuat percikan membelok, melemah, atau hilang (mesin brebet/susah hidup).',
    faultLabel: 'Kerak karbon & loncatan api melemah',
  },
  piston: {
    working: 'Piston bergerak naik-turun di dalam silinder dengan ring rapat untuk memampatkan udara-bensin dan memutar kruk as secara halus.',
    damage: 'Ring piston aus atau dinding silinder baret menimbulkan celah bocor (blow-by): kompresi turun, oli ikut terbakar, dan muncul asap putih.',
    faultLabel: 'Ring aus & kebocoran kompresi',
  },
  valvetrain: {
    working: 'Rantai keteng memutar noken as selaras dengan kruk as; tonjolan cam menekan katup membuka/menutup tepat waktu.',
    damage: 'Rantai keteng mulur/tensioner lemah atau celah klep longgar memicu bunyi klotok/ticking dan timing pembakaran meleset.',
    faultLabel: 'Rantai mulur & celah katup longgar',
  },
  fuel: {
    working: 'Pompa mengirim bensin bertekanan melalui injektor sehingga terkabut halus bercampur udara bersih dari filter menuju ruang bakar.',
    damage: 'Nozzle injektor kotor membuat semprotan menetes kasar; filter udara tersumbat debu memicu tarikan berat dan boros BBM.',
    faultLabel: 'Nozzle mampet / aliran tersumbat',
  },
  cvt: {
    working: 'Putaran mesin melontarkan roller ke luar sehingga V-belt naik rasio; kampas ganda menggigit mangkok saat RPM menanjak.',
    damage: 'Roller peyang, V-belt retak, atau mangkok & kampas ganda licin/berdebu menyebabkan getar kasar (gredeg) dan tarikan awal selip.',
    faultLabel: 'Roller peyang, belt retak & kampas selip',
  },
  chain_clutch: {
    working: 'Kampas kopling menjepit pelat baja untuk menyalurkan torsi halus ke gir depan dan memutar rantai menuju roda belakang.',
    damage: 'Kampas kopling aus membuat mesin meraung tapi laju lambat; rantai kering/kendur memicu bunyi klatak dan hentakan.',
    faultLabel: 'Kopling selip & rantai kendur',
  },
  brake: {
    working: 'Tuas menekan piston master rem mendorong minyak rem hidrolik, menjepit kaliper dan kampas tepat pada permukaan cakram.',
    damage: 'Gelembung udara di selang membuat tuas ngempos; kampas habis/cakram aus menimbulkan gesekan panas dan daya rem menurun.',
    faultLabel: 'Udara palsu & kampas/cakram panas',
  },
  electrical: {
    working: 'Spul menghasilkan arus AC yang distabilkan kiprok menjadi DC untuk mengisi aki, menyalakan ECU, injeksi, starter, dan lampu.',
    damage: 'Spul gosong, kiprok overcharge, atau sekring putus menyebabkan aki tekor, lampu berkedip/putus, hingga mesin mati mendadak.',
    faultLabel: 'Putus arus / tegangan tidak stabil',
  },
  cooling: {
    working: 'Cairan pendingin bersirkulasi melewati sirip aluminium radiator sementara kipas membuang panas agar suhu mesin tetap ideal.',
    damage: 'Kisi radiator tersumbat lumpur, cairan berkurang, atau kipas macet menyebabkan suhu melonjak drastis (overheat).',
    faultLabel: 'Aliran panas tersumbat & overheat',
  },
  suspension: {
    working: 'Pegas menahan beban sementara oli peredam di dalam tabung meredam pantulan agar ban selalu menapak rata di jalan.',
    damage: 'Sil oli sobek membuat oli merembes keluar sehingga redaman hilang, setang mengayun liar, dan shock terasa mentok.',
    faultLabel: 'Rembesan sil oli & redaman lemah',
  },
  exhaust: {
    working: 'Gas sisa pembakaran keluar melalui leher knalpot, katalis, dan sekat peredam dengan aliran lancar dan suara teredam.',
    damage: 'Kerak karbon/penyumbatan sekat atau paking bocor memicu suara nembak/bising, tenaga tertahan, serta asap berlebih.',
    faultLabel: 'Jelaga menumpuk & gas balik',
  },
};

export function PartMechanismDiagram({part}: PartMechanismDiagramProps) {
  const [faultMode, setFaultMode] = useState(false);
  const family = getFamily(part.id);
  const copy = MECHANISM_COPY[family];

  const renderSvg = () => {
    switch (family) {
      case 'spark':
        return (
          <g>
            {/* Ceramic insulator & threads */}
            <rect x="135" y="18" width="50" height="46" rx="6" fill="#1e3a5f" stroke="#9bc4e2" strokeWidth="1.8" />
            <rect x="122" y="64" width="76" height="14" rx="2" fill="#3b6e9c" stroke="#cbd5e1" strokeWidth="1.5" />
            <rect x="132" y="78" width="56" height="36" fill="#20354f" stroke="#9bc4e2" strokeWidth="1.5" />
            {[86, 94, 102, 110].map((y) => (
              <line key={y} x1="132" y1={y} x2="188" y2={y + 3} stroke="#7dd3fc" strokeWidth="1" opacity="0.55" />
            ))}
            {/* Center & ground electrode */}
            <rect x="155" y="114" width="10" height="22" fill="#e2e8f0" />
            <path d="M 182 114 L 182 146 L 154 146" fill="none" stroke="#94a3b8" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />

            {/* Carbon fouling layer in fault mode */}
            {faultMode && (
              <g className="animate-cond-overheat">
                <circle cx="160" cy="126" r="17" fill="rgba(239,68,68,0.28)" stroke="#ef4444" strokeDasharray="4 3" strokeWidth="1.8" />
                <ellipse cx="160" cy="133" rx="14" ry="6" fill="#111827" stroke="#f59e0b" strokeWidth="1" />
              </g>
            )}

            {/* Live spark arc */}
            <path
              d={
                faultMode
                  ? 'M 160 136 L 171 140 L 166 144'
                  : 'M 160 136 L 156 140 L 164 142 L 159 145'
              }
              fill="none"
              stroke={faultMode ? '#f59e0b' : '#38bdf8'}
              strokeWidth={faultMode ? '2' : '3'}
              className={faultMode ? 'animate-cond-flicker' : 'animate-spark-flash'}
            />
            <text x="22" y="40" fill="#9bc4e2" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              INSULATOR
            </text>
            <line x1="88" y1="36" x2="134" y2="36" stroke="rgba(148,197,255,0.45)" strokeWidth="1" />
            <text x="212" y="138" fill={faultMode ? '#fca5a5' : '#7dd3fc'} fontSize="10" fontFamily="IBM Plex Mono, monospace">
              {faultMode ? 'KERAK / LEMAH' : 'GAP 0,7–0,9 mm'}
            </text>
          </g>
        );

      case 'piston':
        return (
          <g>
            {/* Cylinder walls */}
            <rect x="118" y="20" width="84" height="106" fill="rgba(16,36,62,0.55)" stroke="#7dd3fc" strokeWidth="2" />
            <g className="animate-piston-bob">
              {/* Piston crown + rings */}
              <rect x="122" y="44" width="76" height="44" rx="4" fill="#3b6e9c" stroke="#e0f2fe" strokeWidth="1.6" />
              <line x1="122" y1="53" x2="198" y2="53" stroke={faultMode ? '#ef4444' : '#f59e0b'} strokeWidth="2.5" />
              <line x1="122" y1="60" x2="198" y2="60" stroke={faultMode ? '#ef4444' : '#f59e0b'} strokeWidth="2.2" />
              <circle cx="160" cy="72" r="7" fill="#0b192c" stroke="#cbd5e1" strokeWidth="1.5" />
              {/* Conrod */}
              <line x1="160" y1="72" x2="160" y2="128" stroke="#cbd5e1" strokeWidth="7" strokeLinecap="round" />
            </g>
            {/* Crankshaft circle */}
            <circle cx="160" cy="134" r="24" fill="rgba(56,189,248,0.12)" stroke="#9bc4e2" strokeWidth="2" />
            <g className="animate-wheel-spin" style={{transformOrigin: '160px 134px', animationDuration: '2s'}}>
              <line x1="160" y1="134" x2="160" y2="115" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
              <circle cx="160" cy="115" r="4" fill="#f59e0b" />
            </g>
            {faultMode && (
              <g pointerEvents="none">
                <circle cx="122" cy="56" r="10" fill="rgba(239,68,68,0.45)" className="animate-cond-overheat" />
                <circle cx="198" cy="56" r="10" fill="rgba(239,68,68,0.45)" className="animate-cond-overheat" />
                <circle cx="150" cy="30" r="8" fill="rgba(203,213,225,0.4)" className="animate-cond-smoke" />
                <text x="16" y="64" fill="#fca5a5" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                  RING AUS / BOCOR
                </text>
              </g>
            )}
            <text x="214" y="54" fill="#7dd3fc" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              KOMPRESI
            </text>
            <text x="214" y="138" fill="#9bc4e2" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              KRUK AS
            </text>
          </g>
        );

      case 'valvetrain':
        return (
          <g>
            {/* Camshaft sprocket + cam lobe */}
            <circle cx="110" cy="48" r="26" fill="rgba(56,189,248,0.12)" stroke="#7dd3fc" strokeWidth="2" />
            <g className="animate-wheel-spin" style={{transformOrigin: '110px 48px', animationDuration: '2.6s'}}>
              <ellipse cx="110" cy="48" rx="18" ry="12" fill="#3b6e9c" stroke="#e0f2fe" strokeWidth="1.5" />
            </g>
            {/* Timing chain linking cam & lower crank */}
            <path
              d="M 88 52 L 96 142 L 124 142 L 132 52"
              fill="none"
              stroke={faultMode ? '#ef4444' : '#f59e0b'}
              strokeWidth="3"
              strokeDasharray="6 4"
              className={faultMode ? 'animate-cond-vibration' : 'animate-flow-dash'}
            />
            {/* Valve & spring */}
            <g className="animate-piston-bob" style={{animationDuration: '1.3s'}}>
              <line x1="215" y1="36" x2="215" y2="118" stroke="#e0f2fe" strokeWidth="5" />
              <path d="M 196 118 L 234 118 L 222 128 L 208 128 Z" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="1.5" />
            </g>
            {/* Valve spring coils */}
            <path d="M 203 52 L 227 60 L 203 68 L 227 76 L 203 84 L 227 92" fill="none" stroke="#9bc4e2" strokeWidth="2" />
            {faultMode && (
              <g>
                <circle cx="90" cy="100" r="14" fill="rgba(239,68,68,0.32)" className="animate-cond-overheat" />
                <text x="14" y="102" fill="#fca5a5" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                  MULUR / KENDOR
                </text>
              </g>
            )}
            <text x="146" y="42" fill="#7dd3fc" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              NOKEN AS
            </text>
            <text x="240" y="124" fill="#9bc4e2" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              KATUP
            </text>
          </g>
        );

      case 'fuel':
        return (
          <g>
            {/* Fuel rail / air body */}
            <rect x="44" y="34" width="76" height="44" rx="6" fill="#1e3a5f" stroke="#7dd3fc" strokeWidth="1.8" />
            {/* Air/fuel line */}
            <line x1="120" y1="56" x2="180" y2="56" stroke="#f59e0b" strokeWidth="5" strokeDasharray="6 4" className="animate-flow-dash" />
            {/* Injector nozzle */}
            <path d="M 180 34 L 208 34 L 208 78 L 198 92 L 190 92 L 180 78 Z" fill="#3b6e9c" stroke="#e0f2fe" strokeWidth="1.6" />
            {/* Spray mist */}
            {faultMode ? (
              <g>
                <circle cx="194" cy="96" r="10" fill="rgba(239,68,68,0.35)" className="animate-cond-overheat" />
                <line x1="194" y1="92" x2="194" y2="146" stroke="#f59e0b" strokeWidth="3.5" strokeDasharray="3 8" className="animate-flow-dash" />
                <text x="216" y="112" fill="#fca5a5" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                  MAMPET / MENETES
                </text>
              </g>
            ) : (
              <g>
                <path d="M 194 92 L 154 148 L 234 148 Z" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="4 4" className="animate-spark-flash" />
                <text x="220" y="128" fill="#7dd3fc" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                  KABUT HALUS
                </text>
              </g>
            )}
            <text x="50" y="60" fill="#e0f2fe" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              {part.id === 'filter_udara' ? 'SARINGAN' : 'POMPA BBM'}
            </text>
          </g>
        );

      case 'cvt':
        return (
          <g className={faultMode ? 'animate-cond-vibration' : undefined}>
            {/* Front variator pulley + rollers */}
            <circle cx="90" cy="84" r="42" fill="rgba(16,36,62,0.72)" stroke="#7dd3fc" strokeWidth="2.5" />
            <g className="animate-wheel-spin" style={{transformOrigin: '90px 84px', animationDuration: '3.2s'}}>
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <circle
                  key={deg}
                  cx={90 + Math.cos((deg * Math.PI) / 180) * 26}
                  cy={84 + Math.sin((deg * Math.PI) / 180) * 26}
                  r="6"
                  fill={faultMode && deg % 120 === 0 ? '#ef4444' : '#f59e0b'}
                />
              ))}
            </g>
            {/* Rear clutch bell */}
            <circle cx="232" cy="84" r="46" fill="rgba(16,36,62,0.72)" stroke="#38bdf8" strokeWidth="2.5" />
            <circle cx="232" cy="84" r="30" fill="none" stroke={faultMode ? '#ef4444' : '#a78bfa'} strokeWidth="4" strokeDasharray="16 10" className="animate-wheel-spin" style={{transformOrigin: '232px 84px', animationDuration: faultMode ? '6s' : '2.8s'}} />
            {/* V-belt */}
            <line x1="90" y1="43" x2="232" y2="39" stroke={faultMode ? '#ef4444' : '#e0f2fe'} strokeWidth="4" strokeDasharray="10 5" className="animate-flow-dash" />
            <line x1="90" y1="125" x2="232" y2="129" stroke={faultMode ? '#ef4444' : '#e0f2fe'} strokeWidth="4" strokeDasharray="10 5" className="animate-flow-dash" />
            <text x="58" y="148" fill="#9bc4e2" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              VARIATOR &amp; ROLLER
            </text>
            <text x="192" y="148" fill={faultMode ? '#fca5a5' : '#9bc4e2'} fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              {faultMode ? 'GREDEG / SELIP' : 'KAMPAS GANDA'}
            </text>
          </g>
        );

      case 'chain_clutch':
        return (
          <g>
            <circle cx="88" cy="84" r="24" fill="rgba(56,189,248,0.14)" stroke="#7dd3fc" strokeWidth="2" className="animate-wheel-spin" style={{transformOrigin: '88px 84px', animationDuration: '2.5s'}} />
            <circle cx="232" cy="84" r="38" fill="rgba(56,189,248,0.14)" stroke="#38bdf8" strokeWidth="2" strokeDasharray="6 4" className="animate-wheel-spin" style={{transformOrigin: '232px 84px', animationDuration: '3.8s'}} />
            <path
              d={
                faultMode
                  ? 'M 88 60 L 232 46 M 88 108 Q 160 138 232 122'
                  : 'M 88 60 L 232 46 M 88 108 L 232 122'
              }
              fill="none"
              stroke={faultMode ? '#ef4444' : '#f59e0b'}
              strokeWidth="4.5"
              strokeDasharray="7 5"
              className="animate-flow-dash"
            />
            <text x="122" y="148" fill={faultMode ? '#fca5a5' : '#9bc4e2'} fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              {faultMode ? 'RANTAI KENDUR / SELIP' : 'RANTAI & KOPLING'}
            </text>
          </g>
        );

      case 'brake':
        return (
          <g>
            {/* Spinning disc rotor */}
            <circle
              cx="206"
              cy="84"
              r="54"
              fill="rgba(30,58,95,0.55)"
              stroke={faultMode ? '#ef4444' : '#cbd5e1'}
              strokeWidth="3"
            />
            <circle
              cx="206"
              cy="84"
              r="34"
              fill="none"
              stroke={faultMode ? '#f97316' : '#38bdf8'}
              strokeWidth="2"
              strokeDasharray="8 6"
              className="animate-wheel-spin"
              style={{transformOrigin: '206px 84px', animationDuration: faultMode ? '9s' : '3.5s'}}
            />
            {/* Master cylinder + hydraulic line */}
            <rect x="24" y="42" width="54" height="24" rx="4" fill="#3b6e9c" stroke="#e0f2fe" strokeWidth="1.5" />
            <path d="M 78 54 L 136 54 L 154 78" fill="none" stroke={faultMode ? '#f59e0b' : '#38bdf8'} strokeWidth="4" strokeDasharray="6 4" className="animate-flow-dash" />
            {/* Caliper clamping rotor */}
            <rect x="138" y="64" width="32" height="40" rx="5" fill={faultMode ? '#991b1b' : '#d97706'} stroke="#fef3c7" strokeWidth="1.5" />
            {faultMode && (
              <circle cx="164" cy="84" r="24" fill="rgba(239,68,68,0.3)" className="animate-cond-overheat" />
            )}
            <text x="20" y="34" fill="#9bc4e2" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              MASTER REM
            </text>
            <text x="114" y="148" fill={faultMode ? '#fca5a5' : '#7dd3fc'} fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              {faultMode ? 'PANAS / NGEMPOS' : 'TEKANAN HIDROLIK'}
            </text>
          </g>
        );

      case 'cooling':
        return (
          <g>
            {/* Radiator core fins */}
            <rect x="64" y="32" width="136" height="96" rx="8" fill="rgba(16,36,62,0.8)" stroke={faultMode ? '#ef4444' : '#38bdf8'} strokeWidth="2.2" />
            {[48, 66, 84, 102, 120].map((y) => (
              <line
                key={y}
                x1="74"
                y1={y}
                x2="190"
                y2={y}
                stroke={faultMode ? '#f97316' : '#38bdf8'}
                strokeWidth="3"
                strokeDasharray="10 6"
                className="animate-flow-dash"
              />
            ))}
            {/* Cooling fan */}
            <circle cx="242" cy="80" r="32" fill="rgba(16,36,62,0.65)" stroke="#9bc4e2" strokeWidth="1.8" />
            <g className={faultMode ? undefined : 'animate-wheel-spin'} style={{transformOrigin: '242px 80px', animationDuration: '1.1s'}}>
              {[0, 90, 180, 270].map((deg) => (
                <rect
                  key={deg}
                  x="238"
                  y="54"
                  width="8"
                  height="26"
                  rx="3"
                  fill={faultMode ? '#64748b' : '#7dd3fc'}
                  transform={`rotate(${deg} 242 80)`}
                />
              ))}
            </g>
            {faultMode && (
              <circle cx="132" cy="80" r="46" fill="rgba(239,68,68,0.28)" className="animate-cond-overheat" />
            )}
            <text x="64" y="148" fill={faultMode ? '#fca5a5' : '#7dd3fc'} fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              {faultMode ? 'KIPAS MACET / OVERHEAT' : 'SIRKULASI COOLANT'}
            </text>
          </g>
        );

      case 'suspension':
        return (
          <g>
            <rect x="130" y="18" width="60" height="22" rx="4" fill="#3b6e9c" stroke="#e0f2fe" strokeWidth="1.5" />
            <rect x="148" y="40" width="24" height="58" fill="#cbd5e1" />
            <g className="animate-piston-bob" style={{animationDuration: faultMode ? '0.6s' : '1.8s'}}>
              <path d="M 134 46 L 186 58 L 134 70 L 186 82 L 134 94" fill="none" stroke={faultMode ? '#f97316' : '#38bdf8'} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            </g>
            <rect x="140" y="96" width="40" height="46" rx="4" fill="#20354f" stroke="#9bc4e2" strokeWidth="2" />
            {faultMode && (
              <g>
                <ellipse cx="160" cy="96" rx="28" ry="6" fill="rgba(245,158,11,0.55)" className="animate-cond-overheat" />
                <path d="M 180 98 L 184 134" stroke="#f59e0b" strokeWidth="3" strokeDasharray="4 4" className="animate-flow-dash" />
                <text x="200" y="114" fill="#fca5a5" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                  SIL OLI REMBES
                </text>
              </g>
            )}
            <text x="28" y="88" fill="#9bc4e2" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              PEGAS &amp; OLI
            </text>
          </g>
        );

      case 'exhaust':
        return (
          <g>
            <path d="M 28 92 L 106 92 L 130 62 L 246 62 L 256 76 L 256 106 L 246 118 L 128 118 L 104 102 L 28 102 Z" fill="rgba(30,58,95,0.8)" stroke="#9bc4e2" strokeWidth="2" />
            <line x1="36" y1="97" x2="246" y2="90" stroke={faultMode ? '#f97316' : '#38bdf8'} strokeWidth="3.5" strokeDasharray="8 6" className="animate-flow-dash" />
            {faultMode && (
              <g>
                <circle cx="262" cy="88" r="14" fill="rgba(203,213,225,0.5)" className="animate-cond-smoke" />
                <circle cx="272" cy="78" r="16" fill="rgba(148,163,184,0.4)" className="animate-cond-smoke-delayed" />
                <text x="148" y="144" fill="#fca5a5" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                  KERAK / ASAP TEBAL
                </text>
              </g>
            )}
            <text x="36" y="144" fill="#9bc4e2" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
              ALIRAN GAS BUANG
            </text>
          </g>
        );

      default:
        // electrical
        return (
          <g className={faultMode ? 'animate-cond-flicker' : undefined}>
            <rect x="24" y="54" width="60" height="54" rx="6" fill="#1e3a5f" stroke="#7dd3fc" strokeWidth="1.8" />
            <text x="54" y="84" textAnchor="middle" fill="#e0f2fe" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              SPUL
            </text>
            <line x1="84" y1="81" x2="128" y2="81" stroke={faultMode ? '#ef4444' : '#38bdf8'} strokeWidth="3.5" strokeDasharray="6 4" className="animate-flow-dash" />
            <rect x="128" y="54" width="64" height="54" rx="6" fill="#20354f" stroke={faultMode ? '#f59e0b' : '#22c55e'} strokeWidth="1.8" />
            <text x="160" y="84" textAnchor="middle" fill="#f0f7ff" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              KIPROK
            </text>
            <line x1="192" y1="81" x2="236" y2="81" stroke={faultMode ? '#ef4444' : '#22c55e'} strokeWidth="3.5" strokeDasharray="6 4" className="animate-flow-dash" />
            <rect x="236" y="54" width="58" height="54" rx="6" fill="#1e3a5f" stroke="#38bdf8" strokeWidth="1.8" />
            <text x="265" y="84" textAnchor="middle" fill="#f0f7ff" fontSize="10" fontFamily="IBM Plex Mono, monospace">
              AKI
            </text>
            {faultMode && (
              <g>
                <circle cx="160" cy="81" r="24" fill="rgba(239,68,68,0.28)" className="animate-cond-overheat" />
                <text x="160" y="138" textAnchor="middle" fill="#fca5a5" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                  TEGANGAN DROP / PUTUS
                </text>
              </g>
            )}
            {!faultMode && (
              <text x="160" y="138" textAnchor="middle" fill="#6ee7b7" fontSize="9.5" fontFamily="IBM Plex Mono, monospace">
                AC → DC STABIL (13,5–14,5V)
              </text>
            )}
          </g>
        );
    }
  };

  return (
    <div className="rounded-lg border border-[rgba(148,197,255,0.18)] bg-[#0b192c] overflow-hidden">
      <div className="px-3 py-2 border-b border-[rgba(148,197,255,0.12)] flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-[#f0f7ff]">
          Animasi Cara Kerja Komponen
        </span>
        <div className="inline-flex rounded bg-[#10243e] p-0.5 border border-[rgba(148,197,255,0.16)]">
          <button
            type="button"
            onClick={() => setFaultMode(false)}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded transition-colors ${
              !faultMode ? 'bg-[#38bdf8] text-[#071525]' : 'text-[#9bc4e2] hover:text-[#f0f7ff]'
            }`}
          >
            <Play className="w-2.5 h-2.5" />
            Normal
          </button>
          <button
            type="button"
            onClick={() => setFaultMode(true)}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-semibold rounded transition-colors ${
              faultMode ? 'bg-[#ef4444] text-white' : 'text-[#9bc4e2] hover:text-[#f0f7ff]'
            }`}
          >
            <AlertTriangle className="w-2.5 h-2.5" />
            Kerusakan
          </button>
        </div>
      </div>

      <div className="blueprint-grid px-2 py-2 flex items-center justify-center">
        <svg viewBox="0 0 320 162" className="w-full h-[142px] select-none" role="img" aria-label={`Animasi cara kerja ${part.name}`}>
          {renderSvg()}
        </svg>
      </div>

      <div className="px-3 py-2.5 border-t border-[rgba(148,197,255,0.12)] bg-[#0f223b] space-y-1 text-[11px]">
        {faultMode && (
          <div className="font-mono text-[10px] text-[#fca5a5]">
            Titik rawan: {copy.faultLabel}
          </div>
        )}
        <p className="text-[#c5def0] leading-relaxed">
          {faultMode ? copy.damage : copy.working}
        </p>
      </div>
    </div>
  );
}
