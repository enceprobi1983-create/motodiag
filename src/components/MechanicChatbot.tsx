import {FormEvent, useEffect, useRef, useState} from 'react';
import {
  Loader2,
  MapPin,
  MessageSquare,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import {BIKE_PROFILES, PART_BY_ID} from '../data/motorcycleCatalog';
import {
  BikeSpecProfile,
  BikeType,
  ChatMessage,
  ComponentPart,
  CutawaySystem,
  MechanicKnowledgeEntry,
} from '../types';

interface MechanicChatbotProps {
  bikeType: BikeType;
  bikeSpec: BikeSpecProfile | null;
  mechanicNotes?: MechanicKnowledgeEntry[];
  selectedPart: ComponentPart | null;
  activeSymptomLabels: string[];
  odometer: number;
  onLocatePart: (partId: string, recommendedSystem?: CutawaySystem) => void;
}

export function MechanicChatbot({
  bikeType,
  bikeSpec,
  mechanicNotes,
  selectedPart,
  activeSymptomLabels,
  odometer,
  onLocatePart,
}: MechanicChatbotProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [messages, loading, open]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({role: m.role, text: m.text})),
          context: {
            bikeType,
            bikeProfile: bikeSpec ?? undefined,
            mechanicNotes: mechanicNotes ? mechanicNotes.slice(0, 8) : undefined,
            selectedPartName: selectedPart?.name ?? '',
            selectedSymptoms: activeSymptomLabels,
            odometer,
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data?.error || 'Tidak dapat menghubungi asisten mekanik AI.');
        return;
      }

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        suggestedPartIds: data.suggestedPartIds,
        recommendedSystem: data.recommendedSystem,
        followUpSuggestions: data.followUpSuggestions,
        timestamp: data.timestamp || new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch {
      setError('Koneksi ke server AI terputus. Coba kirim ulang pertanyaan Anda.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const bikeTitle = bikeSpec
    ? `${bikeSpec.brand} ${bikeSpec.model}`
    : BIKE_PROFILES[bikeType].label;

  const quickStarters = selectedPart
    ? [
        `Apa penyebab paling sering ${selectedPart.name.split(' (')[0]} cepat rusak di ${bikeTitle}?`,
        `Kunci & ukuran spek apa yang dipakai untuk cek ${selectedPart.name.split(' (')[0]}?`,
        `Kapan sebaiknya saya ganti baru daripada diservis?`,
      ]
    : bikeSpec
      ? [
          `Sebutkan ringkasan spek penting & servis rutin ${bikeSpec.brand} ${bikeSpec.model} di ${odometer.toLocaleString('id-ID')} km.`,
          `Penyakit umum atau titik yang sering perlu dicek pada ${bikeSpec.brand} ${bikeSpec.model} apa saja?`,
          `Rekomendasi oli, busi, dan interval servis untuk ${bikeSpec.model}?`,
        ]
      : [
          `Motor ${BIKE_PROFILES[bikeType].label.toLowerCase()} saya brebet saat dingin, cek apa dulu?`,
          `Jadwal ganti oli & servis rutin di ${odometer.toLocaleString('id-ID')} km apa saja?`,
          `Bagaimana membedakan bunyi klep dan rantai keteng?`,
        ];

  const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end">
      {open && (
        <div
          role="dialog"
          aria-label="Chat Asisten Mekanik AI"
          className="mb-3 w-[min(92vw,390px)] h-[510px] max-h-[75vh] rounded-xl border border-[#38bdf8]/45 bg-[#0d1f36] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 border-b border-[rgba(148,197,255,0.16)] bg-[#10243e] flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="font-display text-lg font-semibold tracking-wide text-[#f0f7ff] leading-tight">
                Mekanik AI MotoSkema
              </div>
              <div className="text-[11px] text-[#9bc4e2] truncate">
                {bikeTitle}
                {selectedPart ? ` · ${selectedPart.name.split(' (')[0]}` : ''}
                {` · ${odometer.toLocaleString('id-ID')} km`}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  onClick={() => {
                    setMessages([]);
                    setError(null);
                  }}
                  title="Mulai obrolan baru"
                  className="p-1.5 rounded text-[#9bc4e2] hover:text-[#f0f7ff] hover:bg-[#1a3a61] transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={() => setOpen(false)}
                title="Tutup chat"
                className="p-1.5 rounded text-[#9bc4e2] hover:text-[#f0f7ff] hover:bg-[#1a3a61] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto blueprint-scroll px-3.5 py-3 space-y-3 text-xs">
            {messages.length === 0 && (
              <div className="space-y-3">
                <p className="text-[#c5def0] leading-relaxed">
                  Halo! Saya terhubung langsung dengan Gemini AI dan memahami konteks motor yang sedang Anda pilih. Silakan tanya masalah, bunyi aneh, atau panduan servis bertahap.
                </p>
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#9bc4e2]">Coba tanyakan:</div>
                  {quickStarters.map((starter) => (
                    <button
                      key={starter}
                      onClick={() => sendMessage(starter)}
                      className="w-full text-left px-3 py-2 rounded-lg border border-[rgba(148,197,255,0.16)] bg-[#0b192c] text-[#e0f2fe] hover:border-[#38bdf8]/60 hover:bg-[#143052] transition-colors leading-relaxed"
                    >
                      {starter}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] px-3 py-2.5 rounded-lg leading-relaxed whitespace-pre-wrap ${
                    msg.role === 'user'
                      ? 'bg-[#38bdf8] text-[#071525] font-medium'
                      : 'bg-[#102948] border border-[rgba(148,197,255,0.18)] text-[#f0f7ff]'
                  }`}
                >
                  {msg.text}
                </div>

                {msg.role === 'assistant' &&
                  msg.suggestedPartIds &&
                  msg.suggestedPartIds.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5 max-w-[90%]">
                      {msg.suggestedPartIds.map((pid) => {
                        const part = PART_BY_ID[pid];
                        if (!part) return null;
                        return (
                          <button
                            key={pid}
                            onClick={() => onLocatePart(pid, msg.recommendedSystem)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#38bdf8]/50 bg-[#0b192c] text-[11px] font-medium text-[#7dd3fc] hover:bg-[#16385f] transition-colors"
                          >
                            <MapPin className="w-3 h-3" />
                            {part.name.split(' (')[0]}
                          </button>
                        );
                      })}
                    </div>
                  )}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2 text-[#9bc4e2] py-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#38bdf8]" />
                <span>Mekanik AI sedang mengetik…</span>
              </div>
            )}

            {error && (
              <div className="p-2.5 rounded-lg border border-[#ef4444]/45 bg-[#ef4444]/10 text-[#fca5a5] text-[11px]">
                {error}
              </div>
            )}

            {!loading &&
              lastAssistant?.followUpSuggestions &&
              lastAssistant.followUpSuggestions.length > 0 && (
                <div className="pt-1 flex flex-wrap gap-1.5">
                  {lastAssistant.followUpSuggestions.map((s) => (
                    <button
                      key={s}
                      onClick={() => sendMessage(s)}
                      className="text-left px-2.5 py-1 rounded border border-[rgba(148,197,255,0.2)] bg-[#0b192c] text-[11px] text-[#9bc4e2] hover:text-[#f0f7ff] hover:border-[#38bdf8]/60 transition-colors"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}

            <div ref={scrollEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="p-3 border-t border-[rgba(148,197,255,0.14)] bg-[#10243e] flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ketik pertanyaan lanjutan…"
              disabled={loading}
              className="flex-1 min-w-0 px-3 py-2 text-xs rounded-md bg-[#0b192c] border border-[rgba(148,197,255,0.22)] text-[#f0f7ff] placeholder:text-[#6e99bc] focus:border-[#38bdf8] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Kirim pesan"
              className="inline-flex items-center justify-center px-3 py-2 rounded-md bg-[#38bdf8] text-[#071525] hover:bg-[#7dd3fc] disabled:opacity-40 transition-colors shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Launcher Button */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#38bdf8] text-[#071525] font-semibold text-xs shadow-xl hover:bg-[#7dd3fc] transition-colors whitespace-nowrap"
      >
        {open ? <X className="w-4 h-4" /> : <MessageSquare className="w-4 h-4" />}
        {open ? 'Tutup Chat' : 'Tanya Mekanik AI'}
      </button>
    </div>
  );
}
