import {useEffect, useMemo, useState} from 'react';
import {Gauge, Info, RotateCcw} from 'lucide-react';
import {BikeType} from '../types';

interface RatioCalculatorPanelProps {
  bikeType: BikeType;
}

type CalcMode = 'cvt' | 'gear';

const CVT_SPRINGS = [
  {rpm: 1000, label: '1.000 RPM (Standar)'},
  {rpm: 1200, label: '1.200 RPM (Semi Harian)'},
  {rpm: 1500, label: '1.500 RPM (Akselerasi / Tanjakan)'},
  {rpm: 2000, label: '2.000 RPM (Ekstrem / Bore-up)'},
];

export function RatioCalculatorPanel({bikeType}: RatioCalculatorPanelProps) {
  const [mode, setMode] = useState<CalcMode>(bikeType === 'matic' ? 'cvt' : 'gear');

  // CVT State
  const [stdRoller, setStdRoller] = useState(15);
  const [newRoller, setNewRoller] = useState(13);
  const [rollerCount, setRollerCount] = useState(6);
  const [cvtSpring, setCvtSpring] = useState(1000);
  const [centriSpring, setCentriSpring] = useState(1000);

  // Gear Ratio State
  const [stdFront, setStdFront] = useState(bikeType === 'sport' ? 15 : 14);
  const [stdRear, setStdRear] = useState(bikeType === 'sport' ? 43 : 39);
  const [newFront, setNewFront] = useState(bikeType === 'sport' ? 14 : 14);
  const [newRear, setNewRear] = useState(bikeType === 'sport' ? 45 : 41);
  const [refRpm, setRefRpm] = useState(7000);

  useEffect(() => {
    setMode(bikeType === 'matic' ? 'cvt' : 'gear');
  }, [bikeType]);

  const cvtMetrics = useMemo(() => {
    const stdTotal = stdRoller * rollerCount;
    const newTotal = newRoller * rollerCount;
    const weightDeltaPct = stdTotal > 0 ? ((newTotal - stdTotal) / stdTotal) * 100 : 0;
    const springFactor = (cvtSpring - 1000) / 1000;
    const centriFactor = (centriSpring - 1000) / 1000;

    // Relative score 0..100 (50 = stock baseline)
    const clamp = (v: number) => Math.max(10, Math.min(98, Math.round(v)));
    const accel = clamp(50 - weightDeltaPct * 2.1 + springFactor * 16 + centriFactor * 18);
    const midRange = clamp(50 - weightDeltaPct * 1.1 + springFactor * 14);
    const topSpeed = clamp(50 + weightDeltaPct * 1.6 - springFactor * 10);
    const fuelEco = clamp(62 + weightDeltaPct * 1.4 - springFactor * 18 - centriFactor * 8);
    const rpmShift = Math.round(Math.max(-900, Math.min(2200, -weightDeltaPct * 42 + springFactor * 450 + centriFactor * 350)));

    let advice = 'Setelan masih mendekati karakter pabrikan — nyaman dan awet untuk pemakaian harian.';
    if (weightDeltaPct <= -20 || cvtSpring >= 1500) {
      advice = 'Tarikan awal & tanjakan jauh lebih enteng, namun mesin lebih cepat meraung (RPM tinggi) dan konsumsi BBM cenderung naik. Cek kehausan v-belt lebih rutin.';
    } else if (weightDeltaPct >= 15) {
      advice = 'Putaran mesin lebih tenang dan cocok untuk jalur lurus panjang, tetapi tarikan awal/tanjakan akan terasa lebih berat dan kampas ganda bekerja lebih keras.';
    } else if (weightDeltaPct < -6) {
      advice = 'Setelan harian responsif: cocok untuk stop-and-go macet atau bobot pengendara/boncengan berat tanpa mengorbankan keawetan berlebih.';
    }

    return {stdTotal, newTotal, weightDeltaPct, accel, midRange, topSpeed, fuelEco, rpmShift, advice};
  }, [stdRoller, newRoller, rollerCount, cvtSpring, centriSpring]);

  const gearMetrics = useMemo(() => {
    const stdRatio = stdFront > 0 ? stdRear / stdFront : 1;
    const newRatio = newFront > 0 ? newRear / newFront : 1;
    const ratioDeltaPct = stdRatio > 0 ? ((newRatio - stdRatio) / stdRatio) * 100 : 0;
    const speedDeltaPct = newRatio > 0 ? (stdRatio / newRatio - 1) * 100 : 0;
    const rpmAtSameSpeed = Math.round(refRpm * (newRatio / stdRatio));
    const teethDiff = newRear - stdRear + (newFront - stdFront);

    const clamp = (v: number) => Math.max(10, Math.min(98, Math.round(v)));
    const accel = clamp(50 + ratioDeltaPct * 3.2);
    const topSpeed = clamp(50 + speedDeltaPct * 3.0);
    const fuelEco = clamp(60 - ratioDeltaPct * 2.2);

    let chainNote = 'Rantai standar masih bisa disesuaikan lewat setelan swingarm.';
    if (teethDiff >= 3) {
      chainNote = `Total mata bertambah ${teethDiff}T — kemungkinan perlu rantai lebih panjang (+2 mata link).`;
    } else if (teethDiff <= -3) {
      chainNote = `Total mata berkurang ${Math.abs(teethDiff)}T — kemungkinan perlu memotong rantai agar tidak kepanjangan.`;
    }

    let advice = 'Rasio mendekati standar pabrikan — seimbang untuk harian dan touring.';
    if (ratioDeltaPct >= 8) {
      advice = 'Rasio lebih enteng (torsi naik): mantap untuk tanjakan, macet, atau akselerasi cepat. Top speed teoritis sedikit turun dan RPM lebih tinggi.';
    } else if (ratioDeltaPct <= -8) {
      advice = 'Rasio lebih berat (nafas panjang): mesin lebih santai saat kecepatan tinggi/touring, namun akselerasi awal terasa lebih lambat.';
    }

    return {stdRatio, newRatio, ratioDeltaPct, speedDeltaPct, rpmAtSameSpeed, accel, topSpeed, fuelEco, chainNote, advice};
  }, [stdFront, stdRear, newFront, newRear, refRpm]);

  const bars =
    mode === 'cvt'
      ? [
          {label: 'Akselerasi Awal', val: cvtMetrics.accel, color: '#38bdf8'},
          {label: 'Tarikan Menengah', val: cvtMetrics.midRange, color: '#22c55e'},
          {label: 'Top Speed / Nafas', val: cvtMetrics.topSpeed, color: '#f59e0b'},
          {label: 'Efisiensi BBM', val: cvtMetrics.fuelEco, color: '#a78bfa'},
        ]
      : [
          {label: 'Akselerasi & Torsi', val: gearMetrics.accel, color: '#38bdf8'},
          {label: 'Top Speed Teoritis', val: gearMetrics.topSpeed, color: '#f59e0b'},
          {label: 'Efisiensi BBM / Santai', val: gearMetrics.fuelEco, color: '#22c55e'},
        ];

  const handleReset = () => {
    setStdRoller(15);
    setNewRoller(13);
    setRollerCount(6);
    setCvtSpring(1000);
    setCentriSpring(1000);
    setStdFront(bikeType === 'sport' ? 15 : 14);
    setStdRear(bikeType === 'sport' ? 43 : 39);
    setNewFront(bikeType === 'sport' ? 14 : 14);
    setNewRear(bikeType === 'sport' ? 45 : 41);
    setRefRpm(7000);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.18)]">
          <button
            type="button"
            onClick={() => setMode('cvt')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              mode === 'cvt' ? 'bg-[#38bdf8] text-[#071525]' : 'text-[#9bc4e2] hover:text-[#f0f7ff]'
            }`}
          >
            CVT (Matic)
          </button>
          <button
            type="button"
            onClick={() => setMode('gear')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              mode === 'gear' ? 'bg-[#38bdf8] text-[#071525]' : 'text-[#9bc4e2] hover:text-[#f0f7ff]'
            }`}
          >
            Rasio Gir (Bebek / Sport)
          </button>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[rgba(148,197,255,0.22)] text-[#e0f2fe] hover:bg-[#16385f] transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Angka
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Controls */}
        <section className="lg:col-span-5 p-4 rounded-xl border border-[rgba(148,197,255,0.2)] bg-[#10243e] space-y-4 text-xs">
          <div className="flex items-center gap-2 font-display text-xl font-semibold text-[#f0f7ff]">
            <Gauge className="w-5 h-5 text-[#38bdf8]" />
            {mode === 'cvt' ? 'Parameter Setelan CVT' : 'Parameter Gir Depan & Belakang'}
          </div>

          {mode === 'cvt' ? (
            <div className="space-y-3.5">
              <label className="block space-y-1.5">
                <div className="flex justify-between text-[#9bc4e2]">
                  <span>Berat Roller Standar</span>
                  <span className="font-mono font-semibold text-[#f0f7ff]">{stdRoller} gram / biji</span>
                </div>
                <input
                  type="range"
                  min={7}
                  max={22}
                  step={0.5}
                  value={stdRoller}
                  onChange={(e) => setStdRoller(Number(e.target.value))}
                  className="w-full accent-[#38bdf8]"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex justify-between text-[#9bc4e2]">
                  <span>Berat Roller Pilihan</span>
                  <span className="font-mono font-semibold text-[#fcd34d]">{newRoller} gram / biji</span>
                </div>
                <input
                  type="range"
                  min={7}
                  max={22}
                  step={0.5}
                  value={newRoller}
                  onChange={(e) => setNewRoller(Number(e.target.value))}
                  className="w-full accent-[#f59e0b]"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[#9bc4e2]">Per CVT (Sekunder)</span>
                  <select
                    value={cvtSpring}
                    onChange={(e) => setCvtSpring(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
                  >
                    {CVT_SPRINGS.map((s) => (
                      <option key={s.rpm} value={s.rpm}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[#9bc4e2]">Per Centri (Kampas)</span>
                  <select
                    value={centriSpring}
                    onChange={(e) => setCentriSpring(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
                  >
                    {CVT_SPRINGS.map((s) => (
                      <option key={s.rpm} value={s.rpm}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.14)]">
                <span className="text-[#9bc4e2]">Jumlah Roller</span>
                <div className="flex gap-1.5">
                  {[6, 8].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRollerCount(n)}
                      className={`px-2.5 py-1 rounded font-mono text-xs ${
                        rollerCount === n ? 'bg-[#38bdf8] text-[#071525] font-bold' : 'bg-[#10243e] text-[#9bc4e2]'
                      }`}
                    >
                      {n} biji
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-[#9bc4e2]">Gir Depan Std (T)</span>
                  <input
                    type="number"
                    min={11}
                    max={19}
                    value={stdFront}
                    onChange={(e) => setStdFront(Math.max(10, Math.min(20, Number(e.target.value) || 14)))}
                    className="w-full px-3 py-2 rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.22)] font-mono text-sm text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[#9bc4e2]">Gir Belakang Std (T)</span>
                  <input
                    type="number"
                    min={30}
                    max={55}
                    value={stdRear}
                    onChange={(e) => setStdRear(Math.max(28, Math.min(60, Number(e.target.value) || 40)))}
                    className="w-full px-3 py-2 rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.22)] font-mono text-sm text-[#f0f7ff] focus:border-[#38bdf8] focus:outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[#fcd34d]">Gir Depan Baru (T)</span>
                  <input
                    type="number"
                    min={11}
                    max={19}
                    value={newFront}
                    onChange={(e) => setNewFront(Math.max(10, Math.min(20, Number(e.target.value) || 14)))}
                    className="w-full px-3 py-2 rounded-md bg-[#0b192c] border border-[#f59e0b]/45 font-mono text-sm text-[#f0f7ff] focus:border-[#f59e0b] focus:outline-none"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[#fcd34d]">Gir Belakang Baru (T)</span>
                  <input
                    type="number"
                    min={30}
                    max={55}
                    value={newRear}
                    onChange={(e) => setNewRear(Math.max(28, Math.min(60, Number(e.target.value) || 40)))}
                    className="w-full px-3 py-2 rounded-md bg-[#0b192c] border border-[#f59e0b]/45 font-mono text-sm text-[#f0f7ff] focus:border-[#f59e0b] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <div className="flex justify-between text-[#9bc4e2]">
                  <span>RPM Acuan Kecepatan Jelajah</span>
                  <span className="font-mono text-[#f0f7ff]">{refRpm.toLocaleString('id-ID')} RPM</span>
                </div>
                <input
                  type="range"
                  min={4000}
                  max={10000}
                  step={500}
                  value={refRpm}
                  onChange={(e) => setRefRpm(Number(e.target.value))}
                  className="w-full accent-[#38bdf8]"
                />
              </label>
            </div>
          )}
        </section>

        {/* Results & Comparison */}
        <section className="lg:col-span-7 p-4 rounded-xl border border-[rgba(148,197,255,0.2)] bg-[#10243e] space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {mode === 'cvt' ? (
              <>
                <div className="p-3 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.14)]">
                  <div className="text-[11px] text-[#9bc4e2]">Total Bobot Roller</div>
                  <div className="font-mono text-xl font-bold text-[#f0f7ff] mt-0.5 tabular-nums">
                    {cvtMetrics.newTotal}g{' '}
                    <span className="text-xs font-normal text-[#7fa9cc]">/ {cvtMetrics.stdTotal}g</span>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.14)]">
                  <div className="text-[11px] text-[#9bc4e2]">Selisih Bobot</div>
                  <div
                    className={`font-mono text-xl font-bold mt-0.5 tabular-nums ${
                      cvtMetrics.weightDeltaPct < 0 ? 'text-[#38bdf8]' : 'text-[#fcd34d]'
                    }`}
                  >
                    {cvtMetrics.weightDeltaPct > 0 ? '+' : ''}
                    {cvtMetrics.weightDeltaPct.toFixed(1)}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.14)]">
                  <div className="text-[11px] text-[#9bc4e2]">Estimasi Geser RPM</div>
                  <div className="font-mono text-xl font-bold text-[#6ee7b7] mt-0.5 tabular-nums">
                    {cvtMetrics.rpmShift > 0 ? '+' : ''}
                    {cvtMetrics.rpmShift}
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="p-3 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.14)]">
                  <div className="text-[11px] text-[#9bc4e2]">Final Gear Ratio</div>
                  <div className="font-mono text-xl font-bold text-[#f0f7ff] mt-0.5 tabular-nums">
                    {gearMetrics.newRatio.toFixed(2)}{' '}
                    <span className="text-xs font-normal text-[#7fa9cc]">
                      / {gearMetrics.stdRatio.toFixed(2)}
                    </span>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.14)]">
                  <div className="text-[11px] text-[#9bc4e2]">Perubahan Torsi / Speed</div>
                  <div
                    className={`font-mono text-xl font-bold mt-0.5 tabular-nums ${
                      gearMetrics.ratioDeltaPct > 0 ? 'text-[#38bdf8]' : 'text-[#fcd34d]'
                    }`}
                  >
                    {gearMetrics.ratioDeltaPct > 0 ? '+' : ''}
                    {gearMetrics.ratioDeltaPct.toFixed(1)}%
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.14)]">
                  <div className="text-[11px] text-[#9bc4e2]">RPM di Kecepatan Sama</div>
                  <div className="font-mono text-xl font-bold text-[#6ee7b7] mt-0.5 tabular-nums">
                    {gearMetrics.rpmAtSameSpeed.toLocaleString('id-ID')}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="space-y-3 pt-1">
            {bars.map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-[#cde4f5]">{bar.label}</span>
                  <span className="font-mono text-[#f0f7ff] tabular-nums">{bar.val} / 100</span>
                </div>
                <div className="h-2.5 rounded-full bg-[#0b192c] overflow-hidden relative">
                  <div
                    className="absolute top-0 bottom-0 left-1/2 w-px bg-white/30 z-10"
                    title="Titik acuan standar (50)"
                  />
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{width: `${bar.val}%`, backgroundColor: bar.color}}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-lg bg-[#0b192c] border border-[rgba(148,197,255,0.16)] space-y-1.5 text-xs">
            <div className="flex items-start gap-2 text-[#e0f2fe]">
              <Info className="w-4 h-4 text-[#38bdf8] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {mode === 'cvt' ? cvtMetrics.advice : gearMetrics.advice}
              </p>
            </div>
            {mode === 'gear' && (
              <p className="text-[11px] font-mono text-[#fcd34d] pl-6">{gearMetrics.chainNote}</p>
            )}
            <p className="text-[11px] text-[#7fa9cc] pl-6">
              Simulasi bersifat estimasi teoritis; hasil nyata dipengaruhi bobot pengendara, profil ban, dan kondisi mesin.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
