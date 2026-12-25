import {useMemo, useState} from 'react';
import {Activity, Eye, Flame, Layers} from 'lucide-react';
import {BIKE_PROFILES, SEVERITY_META} from '../data/motorcycleCatalog';
import {
  BikeSpecProfile,
  BikeType,
  ComponentPart,
  ConditionAnimationState,
  ConditionEffectType,
  CutawaySystem,
} from '../types';

interface Blueprint2DViewerProps {
  bikeType: BikeType;
  bikeSpec?: BikeSpecProfile | null;
  conditionState?: ConditionAnimationState | null;
  parts: ComponentPart[];
  selectedPartId: string | null;
  highlightedFaultIds: string[];
  onSelectPart: (partId: string) => void;
}

const CONDITION_OPTIONS: Array<{value: ConditionEffectType; label: string}> = [
  {value: 'normal', label: 'Normal'},
  {value: 'overheat', label: 'Overheat / Panas'},
  {value: 'vibration', label: 'Getaran / Gredeg'},
  {value: 'spark_misfire', label: 'Pengapian / Misfire'},
  {value: 'smoke', label: 'Asap Knalpot'},
  {value: 'wear_slip', label: 'Selip CVT / Rantai'},
  {value: 'electrical_flicker', label: 'Tegangan Drop'},
  {value: 'brake_fade', label: 'Rem Panas'},
];

const SYSTEM_FILTERS: Array<{id: 'all' | CutawaySystem; label: string}> = [
  {id: 'all', label: 'Semua'},
  {id: 'engine', label: 'Mesin'},
  {id: 'electrical', label: 'Kelistrikan'},
  {id: 'transmission', label: 'Transmisi'},
  {id: 'brakes', label: 'Rem & Kaki'},
];

function MotorcycleSilhouette({bikeType, xray}: {bikeType: BikeType; xray: boolean}) {
  const outerOpacity = xray ? 0.24 : 0.72;
  const strokeMain = '#9bc4e2';
  const strokeAccent = '#38bdf8';

  if (bikeType === 'matic') {
    return (
      <g>
        {/* Front & Rear Wheels */}
        <g>
          <circle cx="205" cy="408" r="74" fill="rgba(16,36,62,0.55)" stroke={strokeMain} strokeWidth="2.5" />
          <circle cx="205" cy="408" r="54" fill="none" stroke="rgba(155,196,226,0.45)" strokeWidth="1.5" />
          <circle cx="205" cy="408" r="46" fill="none" stroke="rgba(56,189,248,0.28)" strokeWidth="1" strokeDasharray="6 5" />
          <circle cx="205" cy="408" r="14" fill="rgba(56,189,248,0.18)" stroke={strokeMain} strokeWidth="1.5" />
          <g className="animate-wheel-spin" style={{transformOrigin: '205px 408px', animationDuration: '12s'}}>
            {[0, 72, 144, 216, 288].map((deg) => (
              <line
                key={deg}
                x1="205"
                y1="408"
                x2={205 + Math.cos((deg * Math.PI) / 180) * 52}
                y2={408 + Math.sin((deg * Math.PI) / 180) * 52}
                stroke="rgba(155,196,226,0.35)"
                strokeWidth="3"
              />
            ))}
          </g>
          {/* Disc brake rotor */}
          <circle cx="205" cy="408" r="34" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.65" />
        </g>

        <g>
          <circle cx="775" cy="408" r="72" fill="rgba(16,36,62,0.55)" stroke={strokeMain} strokeWidth="2.5" />
          <circle cx="775" cy="408" r="50" fill="none" stroke="rgba(155,196,226,0.45)" strokeWidth="1.5" />
          <circle cx="775" cy="408" r="14" fill="rgba(56,189,248,0.18)" stroke={strokeMain} strokeWidth="1.5" />
        </g>

        {/* Front fork */}
        <path d="M312 180 L205 408" stroke={strokeMain} strokeWidth="11" strokeLinecap="round" opacity="0.7" />
        <path d="M312 180 L205 408" stroke={strokeAccent} strokeWidth="2" strokeLinecap="round" opacity="0.8" />

        {/* Rear shock */}
        <path d="M735 288 L765 376" stroke="#38bdf8" strokeWidth="6" strokeLinecap="round" opacity="0.8" />
        <path d="M738 302 L750 308 L740 318 L754 324 L744 334 L758 340 L748 350" fill="none" stroke="#e0f2fe" strokeWidth="1.5" opacity="0.8" />

        {/* Internal chassis frame (prominent in X-ray) */}
        <path
          d="M320 218 L365 388 L522 390 L615 305 L752 252"
          fill="none"
          stroke={xray ? '#38bdf8' : 'rgba(155,196,226,0.45)'}
          strokeWidth={xray ? 4.5 : 3}
          strokeLinejoin="round"
        />

        {/* Engine & CVT Assembly (Internal) */}
        <g opacity={xray ? 1 : 0.72}>
          {/* Cylinder & head */}
          <path d="M526 306 L622 306 L645 375 L548 378 Z" fill="rgba(22,50,84,0.88)" stroke="#7dd3fc" strokeWidth="1.8" />
          <line x1="548" y1="322" x2="625" y2="322" stroke="rgba(125,211,252,0.45)" strokeWidth="1.2" />
          <line x1="552" y1="336" x2="630" y2="336" stroke="rgba(125,211,252,0.45)" strokeWidth="1.2" />
          <line x1="556" y1="350" x2="634" y2="350" stroke="rgba(125,211,252,0.45)" strokeWidth="1.2" />
          {/* CVT Housing */}
          <path
            d="M598 380 C598 362 630 356 662 362 L768 374 C792 378 800 404 790 422 C778 440 738 438 698 432 L612 424 C595 422 590 398 598 380 Z"
            fill="rgba(16,36,62,0.92)"
            stroke="#38bdf8"
            strokeWidth="2"
          />
          <circle cx="634" cy="396" r="21" fill="rgba(56,189,248,0.12)" stroke="#7dd3fc" strokeWidth="1.5" />
          <circle cx="750" cy="396" r="23" fill="rgba(56,189,248,0.12)" stroke="#7dd3fc" strokeWidth="1.5" />
          <line x1="634" y1="378" x2="750" y2="375" stroke="#93c5fd" strokeWidth="2.5" strokeDasharray="5 3" />
          <line x1="634" y1="414" x2="750" y2="418" stroke="#93c5fd" strokeWidth="2.5" strokeDasharray="5 3" />
          {/* Fuel tank & airbox */}
          <rect x="665" y="294" width="60" height="44" rx="8" fill="rgba(22,50,84,0.85)" stroke="#7dd3fc" strokeWidth="1.5" />
          <path d="M685 245 L756 245 L766 286 L680 286 Z" fill="rgba(245,158,11,0.12)" stroke="#fbbf24" strokeWidth="1.4" />
          {/* Battery */}
          <rect x="400" y="366" width="44" height="36" rx="4" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" strokeWidth="1.5" />
          {/* Exhaust */}
          <path d="M620 404 L742 436 L810 416 L814 432 L738 446 L615 414" fill="rgba(16,36,62,0.65)" stroke="#9bc4e2" strokeWidth="1.6" />
        </g>

        {/* Outer Scooter Body Shell */}
        <g opacity={outerOpacity}>
          {/* Front fairing & shield */}
          <path
            d="M276 218 C286 188 308 164 342 156 L364 156 L366 178 L344 198 L334 265 L356 355 L385 385 L522 385 C538 350 562 272 586 246 L776 232 C812 232 828 248 820 278 L762 308 L630 330 L548 408 L352 408 L314 366 L262 292 Z"
            fill="rgba(22,50,84,0.34)"
            stroke="#e0f2fe"
            strokeWidth="2.2"
          />
          {/* Seat */}
          <path
            d="M520 238 C590 226 692 214 784 218 C798 219 802 232 786 240 L526 266 C512 264 510 245 520 238 Z"
            fill="rgba(15,33,58,0.75)"
            stroke="#bae6fd"
            strokeWidth="1.8"
          />
          {/* Handlebar cowl & headlight */}
          <path d="M294 146 L354 142 L366 172 L308 178 Z" fill="rgba(22,50,84,0.72)" stroke="#e0f2fe" strokeWidth="1.8" />
          <path d="M276 196 L306 186 L302 222 L274 222 Z" fill="rgba(56,189,248,0.32)" stroke="#7dd3fc" strokeWidth="1.8" />
          {/* Front fender */}
          <path d="M138 364 C162 326 238 318 268 350 L254 362 C226 340 176 342 152 372 Z" fill="rgba(22,50,84,0.65)" stroke="#bae6fd" strokeWidth="1.6" />
        </g>
      </g>
    );
  }

  if (bikeType === 'bebek') {
    return (
      <g>
        {/* Spoked/Alloy Wheels */}
        {[200, 770].map((cx) => (
          <g key={cx}>
            <circle cx={cx} cy="402" r="82" fill="rgba(16,36,62,0.5)" stroke={strokeMain} strokeWidth="2.5" />
            <circle cx={cx} cy="402" r="64" fill="none" stroke="rgba(155,196,226,0.45)" strokeWidth="1.5" />
            <circle cx={cx} cy="402" r="16" fill="rgba(56,189,248,0.16)" stroke={strokeMain} strokeWidth="1.5" />
            <g className="animate-wheel-spin" style={{transformOrigin: `${cx}px 402px`, animationDuration: '14s'}}>
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <line
                  key={deg}
                  x1={cx}
                  y1="402"
                  x2={cx + Math.cos((deg * Math.PI) / 180) * 62}
                  y2={402 + Math.sin((deg * Math.PI) / 180) * 62}
                  stroke="rgba(155,196,226,0.28)"
                  strokeWidth="1.8"
                />
              ))}
            </g>
          </g>
        ))}
        <circle cx="200" cy="402" r="36" fill="none" stroke="#38bdf8" strokeWidth="1.6" strokeDasharray="3 3" opacity="0.7" />

        {/* Front fork */}
        <path d="M312 162 L200 402" stroke={strokeMain} strokeWidth="10" strokeLinecap="round" opacity="0.75" />
        <path d="M312 162 L200 402" stroke={strokeAccent} strokeWidth="1.8" strokeLinecap="round" />

        {/* Swingarm & Dual Rear Shock */}
        <path d="M520 384 L770 402" stroke={strokeMain} strokeWidth="9" strokeLinecap="round" opacity="0.65" />
        <path d="M708 258 L748 392" stroke="#38bdf8" strokeWidth="5.5" strokeLinecap="round" />

        {/* Underbone frame */}
        <path
          d="M318 192 L416 322 L530 356 L628 242 L768 232"
          fill="none"
          stroke={xray ? '#38bdf8' : 'rgba(155,196,226,0.45)'}
          strokeWidth={xray ? 4.5 : 3}
          strokeLinejoin="round"
        />

        {/* Engine, Chain & Internals */}
        <g opacity={xray ? 1 : 0.74}>
          {/* Horizontal underbone cylinder + crankcase */}
          <path d="M405 282 L542 292 L548 378 L412 372 Z" fill="rgba(22,50,84,0.9)" stroke="#7dd3fc" strokeWidth="1.8" />
          <circle cx="514" cy="356" r="24" fill="rgba(56,189,248,0.14)" stroke="#7dd3fc" strokeWidth="1.5" />
          {/* Chain drive */}
          <line x1="538" y1="364" x2="770" y2="380" stroke="#93c5fd" strokeWidth="3" strokeDasharray="6 4" />
          <line x1="538" y1="388" x2="770" y2="424" stroke="#93c5fd" strokeWidth="3" strokeDasharray="6 4" />
          <circle cx="770" cy="402" r="26" fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 4" />
          {/* Exhaust */}
          <path d="M452 368 L590 422 L795 398 L802 414 L585 436 L445 382" fill="rgba(16,36,62,0.65)" stroke="#9bc4e2" strokeWidth="1.6" />
          {/* Fuel tank under seat */}
          <path d="M582 232 L688 232 L698 282 L578 282 Z" fill="rgba(245,158,11,0.12)" stroke="#fbbf24" strokeWidth="1.4" />
          {/* Battery */}
          <rect x="530" y="255" width="38" height="32" rx="4" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" strokeWidth="1.5" />
        </g>

        {/* Outer Underbone Shell */}
        <g opacity={outerOpacity}>
          <path
            d="M276 196 L326 164 L356 232 L386 306 L440 318 L480 232 L762 216 L798 234 L742 268 L580 288 L468 358 L390 364 L338 308 Z"
            fill="rgba(22,50,84,0.34)"
            stroke="#e0f2fe"
            strokeWidth="2.2"
          />
          {/* Seat */}
          <path
            d="M474 222 C568 208 672 202 762 206 C776 207 778 220 762 226 L480 242 C466 238 464 226 474 222 Z"
            fill="rgba(15,33,58,0.75)"
            stroke="#bae6fd"
            strokeWidth="1.8"
          />
          {/* Headlight & Bar */}
          <path d="M278 142 L346 138 L354 166 L284 176 Z" fill="rgba(56,189,248,0.28)" stroke="#7dd3fc" strokeWidth="1.8" />
          {/* Front Fender */}
          <path d="M132 356 C164 318 242 316 274 348 L260 360 C230 334 176 336 146 368 Z" fill="rgba(22,50,84,0.65)" stroke="#bae6fd" strokeWidth="1.6" />
        </g>
      </g>
    );
  }

  // Sport Motorcycle Silhouette
  return (
    <g>
      {/* Wide Sport Wheels */}
      {[192, 778].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="406" r="84" fill="rgba(16,36,62,0.56)" stroke={strokeMain} strokeWidth="2.8" />
          <circle cx={cx} cy="406" r="60" fill="none" stroke="rgba(155,196,226,0.48)" strokeWidth="1.8" />
          <circle cx={cx} cy="406" r="16" fill="rgba(56,189,248,0.18)" stroke={strokeMain} strokeWidth="1.6" />
          <g className="animate-wheel-spin" style={{transformOrigin: `${cx}px 406px`, animationDuration: '10s'}}>
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <line
                key={deg}
                x1={cx}
                y1="406"
                x2={cx + Math.cos((deg * Math.PI) / 180) * 58}
                y2={406 + Math.sin((deg * Math.PI) / 180) * 58}
                stroke="rgba(155,196,226,0.34)"
                strokeWidth="3.2"
              />
            ))}
          </g>
        </g>
      ))}
      <circle cx="192" cy="406" r="42" fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 3" opacity="0.75" />

      {/* USD Front Fork */}
      <path d="M312 162 L192 406" stroke="#e0f2fe" strokeWidth="12" strokeLinecap="round" opacity="0.72" />
      <path d="M312 162 L192 406" stroke={strokeAccent} strokeWidth="2.4" strokeLinecap="round" />

      {/* Gull-arm Swingarm & Monoshock */}
      <path d="M558 370 L778 406" stroke={strokeMain} strokeWidth="12" strokeLinecap="round" opacity="0.68" />
      <path d="M618 262 L658 368" stroke="#38bdf8" strokeWidth="7" strokeLinecap="round" />

      {/* Trellis Frame */}
      <g stroke={xray ? '#38bdf8' : 'rgba(155,196,226,0.55)'} strokeWidth={xray ? 3.5 : 2.2} fill="none">
        <path d="M316 178 L586 244 L558 368 L368 292 Z" />
        <line x1="398" y1="200" x2="424" y2="306" />
        <line x1="472" y1="216" x2="495" y2="338" />
        <line x1="586" y1="244" x2="778" y2="188" />
        <line x1="572" y1="292" x2="725" y2="212" />
      </g>

      {/* Engine, Radiator, Chain & Internals */}
      <g opacity={xray ? 1 : 0.78}>
        <path d="M430 226 L556 226 L576 368 L452 374 Z" fill="rgba(22,50,84,0.92)" stroke="#7dd3fc" strokeWidth="1.9" />
        {/* Radiator */}
        <rect x="394" y="256" width="24" height="72" rx="4" transform="rotate(-14 406 292)" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" strokeWidth="1.6" />
        {/* Sculpted Fuel Tank interior */}
        <path d="M388 192 C432 138 548 144 592 198 L560 228 L412 222 Z" fill="rgba(245,158,11,0.12)" stroke="#fbbf24" strokeWidth="1.5" />
        {/* Chain */}
        <line x1="566" y1="362" x2="778" y2="378" stroke="#93c5fd" strokeWidth="3.2" strokeDasharray="6 4" />
        <line x1="566" y1="390" x2="778" y2="430" stroke="#93c5fd" strokeWidth="3.2" strokeDasharray="6 4" />
        <circle cx="778" cy="406" r="28" fill="none" stroke="#38bdf8" strokeWidth="2.2" strokeDasharray="4 4" />
        {/* Upswept Sport Exhaust */}
        <path d="M466 376 L588 416 L798 336 L812 362 L592 430 L458 388" fill="rgba(16,36,62,0.72)" stroke="#9bc4e2" strokeWidth="1.8" />
        {/* Battery */}
        <rect x="598" y="246" width="38" height="30" rx="4" fill="rgba(56,189,248,0.18)" stroke="#38bdf8" strokeWidth="1.5" />
      </g>

      {/* Outer Fairing & Tail Shell */}
      <g opacity={outerOpacity}>
        <path
          d="M254 188 L302 146 L382 144 C448 122 544 128 602 196 L652 212 L818 156 L840 176 L734 226 L628 242 L570 292 L505 384 L388 384 L318 282 L252 214 Z"
          fill="rgba(22,50,84,0.3)"
          stroke="#e0f2fe"
          strokeWidth="2.2"
        />
        {/* Rider & pillion seats */}
        <path d="M568 214 L668 206 L690 218 L572 232 Z" fill="rgba(15,33,58,0.8)" stroke="#bae6fd" strokeWidth="1.6" />
        <path d="M708 184 L806 160 L816 172 L718 198 Z" fill="rgba(15,33,58,0.8)" stroke="#bae6fd" strokeWidth="1.6" />
        {/* Aggressive headlight */}
        <path d="M254 188 L304 166 L300 202 L258 208 Z" fill="rgba(56,189,248,0.35)" stroke="#7dd3fc" strokeWidth="1.8" />
        {/* Front fender */}
        <path d="M126 356 C158 312 246 312 276 346 L262 358 C230 332 172 336 140 368 Z" fill="rgba(22,50,84,0.68)" stroke="#bae6fd" strokeWidth="1.6" />
      </g>
    </g>
  );
}

export function Blueprint2DViewer({
  bikeType,
  bikeSpec,
  conditionState,
  parts,
  selectedPartId,
  highlightedFaultIds,
  onSelectPart,
}: Blueprint2DViewerProps) {
  const [xray, setXray] = useState(true);
  const [showFlow, setShowFlow] = useState(true);
  const [systemFilter, setSystemFilter] = useState<'all' | CutawaySystem>('all');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [previewEffect, setPreviewEffect] = useState<ConditionEffectType | 'auto'>('auto');

  const activeEffect: ConditionEffectType =
    previewEffect === 'auto' ? (conditionState?.effect ?? 'normal') : previewEffect;

  const activeStatusLabel =
    previewEffect === 'auto'
      ? conditionState?.statusLabel || ''
      : CONDITION_OPTIONS.find((o) => o.value === previewEffect)?.label || '';

  const visibleParts = useMemo(() => {
    if (systemFilter === 'all') return parts;
    return parts.filter(
      (p) => p.system === systemFilter || p.id === selectedPartId || highlightedFaultIds.includes(p.id),
    );
  }, [parts, systemFilter, selectedPartId, highlightedFaultIds]);

  const hoveredPart = hoveredId ? parts.find((p) => p.id === hoveredId) : null;
  const profile = BIKE_PROFILES[bikeType];
  const visualSpec = bikeSpec?.visualSpec;

  const frontWheelCoord = bikeType === 'matic' ? {x: 205, y: 408} : bikeType === 'bebek' ? {x: 200, y: 402} : {x: 192, y: 406};
  const rearWheelCoord = bikeType === 'matic' ? {x: 775, y: 408} : bikeType === 'bebek' ? {x: 770, y: 402} : {x: 778, y: 406};
  const engineCenter = bikeType === 'matic' ? {x: 586, y: 344} : bikeType === 'bebek' ? {x: 478, y: 332} : {x: 498, y: 298};
  const exhaustTip = bikeType === 'matic' ? {x: 814, y: 422} : bikeType === 'bebek' ? {x: 800, y: 405} : {x: 822, y: 320};
  const sparkCoord = bikeType === 'matic' ? {x: 560, y: 318} : bikeType === 'bebek' ? {x: 432, y: 316} : {x: 492, y: 245};
  const driveCenter = bikeType === 'matic' ? {x: 694, y: 396} : {x: 660, y: 394};

  const titleStamp = bikeSpec
    ? [
        `SKALA 1:12`,
        `${bikeSpec.brand.toUpperCase()} ${bikeSpec.model.toUpperCase()}`,
        visualSpec?.valveTrain,
        visualSpec?.fuelSystemType === 'carburetor' ? 'KARBURATOR' : 'INJEKSI',
      ]
        .filter(Boolean)
        .join(' · ')
    : `SKALA 1:12 · PROFIL ${profile.label.toUpperCase()}`;

  // Key flow paths per bike type
  const electricalFlow =
    bikeType === 'matic'
      ? 'M 420 390 L 468 325 L 372 268 L 295 205 M 468 325 L 590 382 M 372 268 L 495 282 L 560 318'
      : bikeType === 'bebek'
        ? 'M 550 268 L 580 292 L 470 205 L 295 175 M 580 292 L 412 332 M 470 205 L 445 228 L 495 270'
        : 'M 615 262 L 642 248 L 562 208 L 278 170 M 642 248 L 462 325 M 562 208 L 445 196 L 492 245';

  const fuelFlow =
    bikeType === 'matic'
      ? 'M 725 258 L 620 268 L 520 295 L 560 318'
      : bikeType === 'bebek'
        ? 'M 625 238 L 530 238 L 485 242 L 495 270'
        : 'M 505 178 L 478 198 L 468 215 L 492 245';

  return (
    <div className="flex flex-col h-full rounded-xl border border-[rgba(148,197,255,0.18)] bg-[#0b192c] overflow-hidden">
      {/* Compact Viewer Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[rgba(148,197,255,0.14)] bg-[#0f223b]">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {SYSTEM_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setSystemFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                systemFilter === f.id
                  ? 'bg-[#38bdf8] text-[#071525]'
                  : 'text-[#9bc4e2] hover:text-[#f0f7ff] hover:bg-[#163254]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md border border-[rgba(148,197,255,0.2)] bg-[#0b192c]">
            <Flame className={`w-3.5 h-3.5 ${activeEffect !== 'normal' ? 'text-[#f59e0b]' : 'text-[#7fa9cc]'}`} />
            <select
              value={previewEffect}
              onChange={(e) => setPreviewEffect(e.target.value as ConditionEffectType | 'auto')}
              aria-label="Simulasi animasi kondisi motor"
              className="bg-transparent text-[11px] font-medium text-[#e0f2fe] focus:outline-none"
            >
              <option value="auto" className="bg-[#0b192c]">
                {conditionState?.effect && conditionState.effect !== 'normal'
                  ? `AI: ${conditionState.statusLabel}`
                  : 'Kondisi: Otomatis'}
              </option>
              {CONDITION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#0b192c]">
                  Simulasi: {opt.label}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={() => setXray((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              xray
                ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#7dd3fc]'
                : 'border-[rgba(148,197,255,0.18)] text-[#9bc4e2] hover:text-[#f0f7ff]'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Mode X-Ray
          </button>
          <button
            onClick={() => setShowFlow((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              showFlow
                ? 'border-[#38bdf8]/60 bg-[#38bdf8]/15 text-[#7dd3fc]'
                : 'border-[rgba(148,197,255,0.18)] text-[#9bc4e2] hover:text-[#f0f7ff]'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Aliran Sistem
          </button>
        </div>
      </div>

      {/* Main Blueprint SVG Stage */}
      <div className="relative flex-1 min-h-[380px] lg:min-h-[470px] blueprint-grid flex items-center justify-center p-2 sm:p-4">
        <svg
          viewBox="0 0 1000 540"
          className="w-full h-full max-h-[540px] select-none"
          role="img"
          aria-label={`Diagram blueprint interaktif ${profile.label}`}
        >
          <defs>
            <radialGradient id="hotspotGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="faultGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ef4444" stopOpacity="0.5" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Technical Drafting Border Frame & Corner Marks */}
          <rect
            x="24"
            y="24"
            width="952"
            height="492"
            fill="none"
            stroke="rgba(148,197,255,0.18)"
            strokeWidth="1"
          />
          {/* Crosshairs */}
          <line x1="20" y1="408" x2="980" y2="408" stroke="rgba(125,196,255,0.11)" strokeWidth="1" strokeDasharray="4 8" />
          <line x1="500" y1="24" x2="500" y2="516" stroke="rgba(125,196,255,0.08)" strokeWidth="1" strokeDasharray="4 8" />

          {/* Ground Baseline & Drafting Ruler Ticks */}
          <line x1="88" y1="486" x2="912" y2="486" stroke="rgba(155,196,226,0.38)" strokeWidth="1.5" />
          {Array.from({length: 17}).map((_, idx) => {
            const x = 100 + idx * 50;
            const isMajor = idx % 4 === 0;
            return (
              <line
                key={x}
                x1={x}
                y1="486"
                x2={x}
                y2={isMajor ? '496' : '491'}
                stroke="rgba(155,196,226,0.38)"
                strokeWidth="1"
              />
            );
          })}
          <text
            x="100"
            y="509"
            fill="rgba(155,196,226,0.62)"
            fontSize="10.5"
            fontFamily="IBM Plex Mono, monospace"
          >
            {titleStamp.length > 62 ? `${titleStamp.slice(0, 62)}…` : titleStamp}
          </text>
          <text
            x="900"
            y="509"
            textAnchor="end"
            fill="rgba(155,196,226,0.55)"
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
          >
            KLIK TITIK KOMPONEN UNTUK INSPEKSI
          </text>

          {/* Animated System Flow Lines */}
          {showFlow && (
            <g
              opacity={xray ? 0.9 : 0.45}
              className={activeEffect === 'electrical_flicker' ? 'animate-cond-flicker' : undefined}
            >
              <path
                d={electricalFlow}
                fill="none"
                stroke={activeEffect === 'electrical_flicker' ? '#f59e0b' : '#38bdf8'}
                strokeWidth="2"
                strokeDasharray="6 6"
                className="animate-flow-dash"
              />
              <path
                d={fuelFlow}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2"
                strokeDasharray="6 6"
                className="animate-flow-dash"
                style={{animationDuration: '1.8s'}}
              />
            </g>
          )}

          {/* Motorcycle Silhouette (vibrates physically when vibration fault active) */}
          <g className={activeEffect === 'vibration' ? 'animate-cond-vibration' : undefined}>
            <MotorcycleSilhouette bikeType={bikeType} xray={xray} />

            {/* Model-specific dynamic overlays driven by AI visualSpec */}
            {visualSpec?.hasRadiator && bikeType !== 'sport' && (
              <g opacity={xray ? 0.95 : 0.65}>
                <rect
                  x={bikeType === 'matic' ? '618' : '405'}
                  y={bikeType === 'matic' ? '332' : '242'}
                  width="18"
                  height="42"
                  rx="3"
                  fill="rgba(56,189,248,0.22)"
                  stroke="#38bdf8"
                  strokeWidth="1.6"
                />
                <text
                  x={bikeType === 'matic' ? '627' : '414'}
                  y={bikeType === 'matic' ? '326' : '236'}
                  textAnchor="middle"
                  fill="#7dd3fc"
                  fontSize="8.5"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  RAD
                </text>
              </g>
            )}

            {visualSpec?.hasRearDisc && (
              <circle
                cx={rearWheelCoord.x}
                cy={rearWheelCoord.y}
                r="32"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="1.8"
                strokeDasharray="3 3"
                opacity="0.82"
              />
            )}

            {visualSpec?.hasAbs && (
              <g>
                <circle
                  cx={frontWheelCoord.x}
                  cy={frontWheelCoord.y}
                  r="22"
                  fill="none"
                  stroke="#22c55e"
                  strokeWidth="1.6"
                  strokeDasharray="2 3"
                />
                <text
                  x={frontWheelCoord.x}
                  y={frontWheelCoord.y - 44}
                  textAnchor="middle"
                  fill="#6ee7b7"
                  fontSize="9"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  ABS
                </text>
              </g>
            )}
          </g>

          {/* Physical Condition Fault Animations */}
          {activeEffect === 'overheat' && (
            <g pointerEvents="none">
              <circle
                cx={engineCenter.x}
                cy={engineCenter.y}
                r="52"
                fill="url(#faultGlow)"
                className="animate-cond-overheat"
              />
              <circle
                cx={engineCenter.x}
                cy={engineCenter.y}
                r="34"
                fill="none"
                stroke="#f97316"
                strokeWidth="2.5"
                strokeDasharray="8 6"
                className="animate-cond-overheat"
              />
            </g>
          )}

          {activeEffect === 'spark_misfire' && (
            <g transform={`translate(${sparkCoord.x}, ${sparkCoord.y})`} pointerEvents="none">
              <path
                d="M -14 -8 L -4 -2 L -10 8 L 2 2 L 10 14 L 6 -2 L 16 -6 L 4 -6 L 0 -16 L -4 -6 Z"
                fill="#fbbf24"
                stroke="#fef08a"
                strokeWidth="1"
                className="animate-spark-flash"
              />
            </g>
          )}

          {activeEffect === 'smoke' && (
            <g pointerEvents="none">
              <circle
                cx={exhaustTip.x}
                cy={exhaustTip.y}
                r="14"
                fill="rgba(203,213,225,0.45)"
                className="animate-cond-smoke"
              />
              <circle
                cx={exhaustTip.x + 12}
                cy={exhaustTip.y - 6}
                r="16"
                fill="rgba(148,163,184,0.38)"
                className="animate-cond-smoke-delayed"
              />
              <circle
                cx={exhaustTip.x + 20}
                cy={exhaustTip.y - 10}
                r="18"
                fill="rgba(148,163,184,0.32)"
                className="animate-cond-smoke-late"
              />
            </g>
          )}

          {activeEffect === 'wear_slip' && (
            <g pointerEvents="none">
              <ellipse
                cx={driveCenter.x}
                cy={driveCenter.y}
                rx={bikeType === 'matic' ? 88 : 132}
                ry="32"
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.5"
                strokeDasharray="10 8"
                className="animate-flow-dash"
              />
            </g>
          )}

          {activeEffect === 'brake_fade' && (
            <g pointerEvents="none">
              <circle
                cx={frontWheelCoord.x}
                cy={frontWheelCoord.y}
                r="42"
                fill="none"
                stroke="#ef4444"
                strokeWidth="3"
                strokeDasharray="6 6"
                className="animate-cond-overheat"
              />
              {visualSpec?.hasRearDisc && (
                <circle
                  cx={rearWheelCoord.x}
                  cy={rearWheelCoord.y}
                  r="38"
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  className="animate-cond-overheat"
                />
              )}
            </g>
          )}

          {/* Interactive Component Hotspots */}
          {visibleParts.map((part) => {
            const coord = part.coords2D[bikeType];
            const isSelected = selectedPartId === part.id;
            const isFault = highlightedFaultIds.includes(part.id);
            const isHovered = hoveredId === part.id;

            const ringColor = isFault
              ? '#ef4444'
              : isSelected
                ? '#38bdf8'
                : part.system === 'electrical'
                  ? '#38bdf8'
                  : part.system === 'brakes'
                    ? '#f59e0b'
                    : part.system === 'transmission'
                      ? '#a78bfa'
                      : '#7dd3fc';

            const showLabel = isSelected || isHovered || isFault;
            const labelRight = coord.x < 680;

            return (
              <g
                key={part.id}
                transform={`translate(${coord.x}, ${coord.y})`}
                onClick={() => onSelectPart(part.id)}
                onMouseEnter={() => setHoveredId(part.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="cursor-pointer focus:outline-none"
                role="button"
                tabIndex={0}
                aria-label={`${part.name} (${part.code})`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectPart(part.id);
                  }
                }}
              >
                {/* Invisible generous hit target */}
                <circle r="20" fill="transparent" />

                {/* Fault or selected animated pulse ring (strictly inside diagram canvas) */}
                {(isFault || isSelected) && (
                  <>
                    <circle r="28" fill={isFault ? 'url(#faultGlow)' : 'url(#hotspotGlow)'} />
                    <circle
                      r="14"
                      fill="none"
                      stroke={ringColor}
                      strokeWidth="2"
                      className="animate-fault-ring"
                    />
                  </>
                )}

                {/* Marker circle */}
                <circle
                  r={isSelected || isFault ? 8.5 : 6.5}
                  fill="#0b192c"
                  stroke={ringColor}
                  strokeWidth={isSelected || isFault ? 2.8 : 2}
                />
                <circle
                  r={isSelected || isFault ? 3.5 : 2.5}
                  fill={ringColor}
                />

                {/* Callout label */}
                {showLabel && (
                  <g transform={`translate(${labelRight ? 16 : -16}, -12)`}>
                    <line
                      x1={labelRight ? -10 : 10}
                      y1={12}
                      x2={0}
                      y2={4}
                      stroke={ringColor}
                      strokeWidth="1.2"
                    />
                    <rect
                      x={labelRight ? 0 : -184}
                      y={-12}
                      width="184"
                      height="28"
                      rx="4"
                      fill="rgba(11, 25, 44, 0.94)"
                      stroke={ringColor}
                      strokeWidth="1"
                    />
                    <text
                      x={labelRight ? 8 : -176}
                      y={6}
                      fill="#f0f7ff"
                      fontSize="11.5"
                      fontWeight="600"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                    >
                      {part.name.length > 22 ? `${part.name.slice(0, 21)}…` : part.name}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* Active Fault Condition Banner */}
        {activeEffect !== 'normal' && activeStatusLabel && (
          <div className="absolute left-4 top-4 px-3 py-1.5 rounded-md bg-[#1f1612]/92 border border-[#f59e0b]/60 text-[11px] font-semibold text-[#fde68a] flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[#f59e0b]" />
            <span>Kondisi Aktif: {activeStatusLabel}</span>
          </div>
        )}

        {/* Quiet Floating Blueprint Legend (Bottom Left) */}
        <div className="absolute left-4 bottom-4 hidden sm:flex items-center gap-4 px-3 py-1.5 rounded-md bg-[#0b192c]/90 border border-[rgba(148,197,255,0.16)] text-[11px] text-[#9bc4e2]">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-[#38bdf8]" />
            Arus Listrik
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-4 h-0.5 bg-[#f59e0b]" />
            Bahan Bakar
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full border-2 border-[#ef4444]" />
            Titik Diagnosa
          </span>
        </div>

        {/* Hover Summary Strip (Bottom Right) */}
        {hoveredPart && (
          <div className="absolute right-4 bottom-4 hidden md:flex items-center gap-3 px-3.5 py-2 rounded-md bg-[#10243e]/95 border border-[#38bdf8]/40 text-xs max-w-xs">
            <Layers className="w-4 h-4 text-[#38bdf8] shrink-0" />
            <div className="min-w-0">
              <div className="font-semibold text-[#f0f7ff] truncate">{hoveredPart.name}</div>
              <div className="text-[11px] text-[#9bc4e2] truncate font-mono">
                {hoveredPart.code} · {SEVERITY_META[hoveredPart.severityDefault].shortLabel}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
