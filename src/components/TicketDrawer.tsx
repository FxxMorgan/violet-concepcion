import { useEffect, useState } from "react";
import {
  X,
  MapPin,
  Clock,
  Calendar,
  Play,
  Pause,
  Minus,
  Plus,
  Check,
  ArrowRight,
  Ticket,
} from "lucide-react";
import { ArtistEvent, formatCLP } from "@/data/events";

export interface PurchasedTicket {
  code: string;
  event: ArtistEvent;
  tierName: string;
  quantity: number;
  total: number;
  buyerName: string;
  buyerEmail: string;
  purchasedAt: string;
}

interface TicketDrawerProps {
  event: ArtistEvent | null;
  onClose: () => void;
  onCompletePurchase: (ticket: PurchasedTicket) => void;
}

function GeometricTicketMatrix({ seed }: { seed: string }) {
  // Deterministic crisp SVG QR-style matrix (pure geometric squares, zero external assets)
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const size = 9;
  const cells: boolean[] = [];
  for (let i = 0; i < size * size; i++) {
    const r = Math.floor(i / size);
    const c = i % size;
    const isCorner =
      (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
    if (isCorner) {
      const localR = r < 3 ? r : r - (size - 3);
      const localC = c < 3 ? c : c - (size - 3);
      cells.push(localR === 0 || localR === 2 || localC === 0 || localC === 2 || (localR === 1 && localC === 1));
    } else {
      h = Math.imul(h ^ (h >>> 13), 1274126177);
      cells.push(((h >>> 0) & 3) > 1);
    }
  }
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="size-24 shrink-0 rounded-xl border border-[#E3DDF2] bg-white p-1.5"
      aria-label="Código de acceso digital"
    >
      {cells.map((filled, idx) =>
        filled ? (
          <rect
            key={idx}
            x={idx % size}
            y={Math.floor(idx / size)}
            width={0.92}
            height={0.92}
            fill="#2E1D7A"
          />
        ) : null
      )}
    </svg>
  );
}

export function TicketDrawer({
  event,
  onClose,
  onCompletePurchase,
}: TicketDrawerProps) {
  const [selectedTierId, setSelectedTierId] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [playingTrack, setPlayingTrack] = useState<string | null>(null);
  const [step, setStep] = useState<"select" | "checkout" | "confirmed">("select");
  const [buyerName, setBuyerName] = useState("");
  const [buyerEmail, setBuyerEmail] = useState("");
  const [confirmedTicket, setConfirmedTicket] = useState<PurchasedTicket | null>(null);

  useEffect(() => {
    if (event) {
      setSelectedTierId(event.tiers[0]?.id ?? "");
      setQuantity(1);
      setStep("select");
      setPlayingTrack(null);
      setConfirmedTicket(null);
    }
  }, [event]);

  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [event, onClose]);

  if (!event) return null;

  const selectedTier =
    event.tiers.find((t) => t.id === selectedTierId) ?? event.tiers[0];
  const subtotal = selectedTier.price * quantity;
  const serviceFee = Math.round(subtotal * 0.05); // 5% tarifa local justa
  const total = subtotal + serviceFee;

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyerName.trim() || !buyerEmail.trim()) return;
    const code = `VLT-${event.dayNumber}${event.monthShort}-${Math.floor(1000 + Math.random() * 9000)}`;
    const ticket: PurchasedTicket = {
      code,
      event,
      tierName: selectedTier.name,
      quantity,
      total,
      buyerName: buyerName.trim(),
      buyerEmail: buyerEmail.trim(),
      purchasedAt: "Emitida ahora · Concepción",
    };
    setConfirmedTicket(ticket);
    onCompletePurchase(ticket);
    setStep("confirmed");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-end bg-[#0F172A]/40 backdrop-blur-[2px] sm:items-stretch"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Entradas para ${event.artist}`}
        className="flex h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border-t border-[#E3DDF2] bg-white shadow-2xl sm:h-full sm:rounded-l-3xl sm:rounded-tr-none sm:border-t-0 sm:border-l"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-[#E3DDF2] px-6 py-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5B3FD9]">
              {step === "confirmed" ? "Entrada emitida" : event.category}
            </p>
            <h2 className="mt-0.5 text-xl font-semibold tracking-tight text-[#0F172A]">
              {event.artist}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl border border-[#E3DDF2] text-[#475569] transition-colors hover:border-[#5B3FD9] hover:text-[#0F172A]"
            aria-label="Cerrar panel"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-6">
          {step === "confirmed" && confirmedTicket ? (
            <div className="animate-violet-in space-y-6">
              <div className="rounded-2xl border border-[#E3DDF2] bg-[#FAF9FC] p-5">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#5B3FD9]">
                  <span className="inline-flex size-5 items-center justify-center rounded-md bg-[#5B3FD9] text-white">
                    <Check className="size-3.5" />
                  </span>
                  Reserva confirmada para {confirmedTicket.buyerName}
                </div>
                <p className="mt-2 text-sm text-[#475569]">
                  Enviamos una copia a <strong className="text-[#0F172A]">{confirmedTicket.buyerEmail}</strong>. También quedó guardada en <strong>Mis entradas</strong>.
                </p>
              </div>

              {/* Editorial Digital Ticket */}
              <div className="overflow-hidden rounded-2xl border border-[#5B3FD9]/30 bg-white shadow-xs">
                <div className="flex items-center justify-between border-b border-[#E3DDF2] bg-[#5B3FD9] px-5 py-3 text-white">
                  <span className="font-display text-sm font-semibold tracking-wide">
                    VIOLET · CONCEPCIÓN
                  </span>
                  <span className="text-xs font-medium tabular-nums opacity-90">
                    {confirmedTicket.code}
                  </span>
                </div>
                <div className="p-5">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#5B3FD9]">
                    {confirmedTicket.event.showTitle}
                  </p>
                  <h3 className="mt-1 text-2xl font-semibold tracking-tight text-[#0F172A]">
                    {confirmedTicket.event.artist}
                  </h3>

                  <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[#E3DDF2] pt-4 text-sm">
                    <div>
                      <p className="text-xs text-[#64748B]">Fecha y horario</p>
                      <p className="mt-0.5 font-medium text-[#0F172A]">
                        {confirmedTicket.event.fullDate}
                      </p>
                      <p className="text-xs text-[#475569] tabular-nums">
                        Puertas {confirmedTicket.event.doorsTime} · Show {confirmedTicket.event.showTime}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#64748B]">Recinto</p>
                      <p className="mt-0.5 font-medium text-[#0F172A]">
                        {confirmedTicket.event.venue}
                      </p>
                      <p className="text-xs text-[#475569]">
                        {confirmedTicket.event.venueAddress}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="ticket-perforation flex items-center justify-between gap-4 bg-[#FAF9FC] p-5">
                  <div className="space-y-1 text-sm">
                    <p className="text-xs text-[#64748B]">Sector seleccionado</p>
                    <p className="font-semibold text-[#0F172A]">
                      {confirmedTicket.tierName} × {confirmedTicket.quantity}
                    </p>
                    <p className="text-xs text-[#475569] tabular-nums">
                      Total pagado: {formatCLP(confirmedTicket.total)}
                    </p>
                  </div>
                  <GeometricTicketMatrix seed={confirmedTicket.code} />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Artist intro block */}
              <div className="grid grid-cols-[96px_1fr] gap-4 rounded-2xl border border-[#E3DDF2] bg-[#FAF9FC] p-4">
                <img
                  src={event.image}
                  alt={event.artist}
                  className="h-28 w-24 rounded-xl object-cover"
                />
                <div className="flex flex-col justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">
                      {event.showTitle}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-[#475569]">
                      {event.bio}
                    </p>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#475569]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="size-3.5 text-[#5B3FD9]" />
                      {event.fullDate}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="size-3.5 text-[#5B3FD9]" />
                      {event.showTime} hrs
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="size-3.5 text-[#5B3FD9]" />
                      {event.venue}
                    </span>
                  </div>
                </div>
              </div>

              {step === "select" ? (
                <>
                  {/* Setlist / Artist sound preview */}
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#64748B]">
                      Escucha previa del repertorio
                    </h3>
                    <div className="mt-2.5 divide-y divide-[#E3DDF2] overflow-hidden rounded-2xl border border-[#E3DDF2]">
                      {event.setlistPreview.map((track) => {
                        const isPlaying = playingTrack === track.title;
                        return (
                          <button
                            key={track.title}
                            type="button"
                            onClick={() =>
                              setPlayingTrack(isPlaying ? null : track.title)
                            }
                            className="flex w-full cursor-pointer items-center justify-between px-3.5 py-2.5 text-left text-sm transition-colors hover:bg-[#FAF9FC]"
                          >
                            <span className="flex items-center gap-3">
                              <span
                                className={`inline-flex size-6 items-center justify-center rounded-md border ${
                                  isPlaying
                                    ? "border-[#5B3FD9] bg-[#5B3FD9] text-white"
                                    : "border-[#E3DDF2] bg-white text-[#5B3FD9]"
                                }`}
                              >
                                {isPlaying ? (
                                  <Pause className="size-3" />
                                ) : (
                                  <Play className="size-3" />
                                )}
                              </span>
                              <span
                                className={
                                  isPlaying
                                    ? "font-medium text-[#5B3FD9]"
                                    : "text-[#0F172A]"
                                }
                              >
                                {track.title}
                              </span>
                            </span>
                            <span className="text-xs text-[#64748B] tabular-nums">
                              {isPlaying ? "Reproduciendo" : track.duration}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Sector Selection */}
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#64748B]">
                      Selecciona tu ubicación en {event.venue}
                    </h3>
                    <div className="mt-2.5 space-y-2.5">
                      {event.tiers.map((tier) => {
                        const active = tier.id === selectedTier.id;
                        return (
                          <button
                            key={tier.id}
                            type="button"
                            onClick={() => {
                              setSelectedTierId(tier.id);
                              setQuantity(1);
                            }}
                            className={`flex w-full cursor-pointer items-start justify-between gap-4 rounded-2xl border p-4 text-left transition-colors ${
                              active
                                ? "border-[#5B3FD9] bg-[#F6F4FC]"
                                : "border-[#E3DDF2] bg-white hover:border-[#5B3FD9]/40"
                            }`}
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`inline-block size-2.5 rounded-[3px] border ${
                                    active
                                      ? "border-[#5B3FD9] bg-[#5B3FD9]"
                                      : "border-[#94A3B8] bg-white"
                                  }`}
                                />
                                <span className="font-semibold text-[#0F172A]">
                                  {tier.name}
                                </span>
                              </div>
                              <p className="mt-1 pl-4.5 text-xs text-[#475569]">
                                {tier.description}
                              </p>
                              <p className="mt-1.5 pl-4.5 text-xs font-medium text-[#5B3FD9] tabular-nums">
                                {tier.available} disponibles
                              </p>
                            </div>
                            <span className="shrink-0 font-display text-lg font-semibold text-[#0F172A] tabular-nums">
                              {formatCLP(tier.price)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Quantity */}
                  <div className="flex items-center justify-between rounded-2xl border border-[#E3DDF2] bg-[#FAF9FC] px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-[#0F172A]">
                        Cantidad de entradas
                      </p>
                      <p className="text-xs text-[#64748B]">
                        Máximo 6 entradas por compra
                      </p>
                    </div>
                    <div className="flex items-center overflow-hidden rounded-xl border border-[#E3DDF2] bg-white">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        className="inline-flex size-9 cursor-pointer items-center justify-center text-[#0F172A] transition-colors hover:bg-[#F6F4FC]"
                        aria-label="Disminuir cantidad"
                      >
                        <Minus className="size-3.5" />
                      </button>
                      <span className="w-10 text-center text-sm font-semibold text-[#0F172A] tabular-nums">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity((q) =>
                            Math.min(Math.min(6, selectedTier.available), q + 1)
                          )
                        }
                        className="inline-flex size-9 cursor-pointer items-center justify-center text-[#0F172A] transition-colors hover:bg-[#F6F4FC]"
                        aria-label="Aumentar cantidad"
                      >
                        <Plus className="size-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Transparent fee breakdown */}
                  <div className="space-y-2 border-t border-[#E3DDF2] pt-4 text-sm">
                    <div className="flex justify-between text-[#475569]">
                      <span>
                        {selectedTier.name} × {quantity}
                      </span>
                      <span className="tabular-nums">{formatCLP(subtotal)}</span>
                    </div>
                    <div className="flex justify-between text-[#475569]">
                      <span>Cargo de servicio local justo (5%)</span>
                      <span className="tabular-nums">{formatCLP(serviceFee)}</span>
                    </div>
                    <div className="flex justify-between border-t border-[#E3DDF2] pt-2.5 text-base font-semibold text-[#0F172A]">
                      <span>Total</span>
                      <span className="font-display text-xl tabular-nums text-[#5B3FD9]">
                        {formatCLP(total)}
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                /* Step: Checkout Form */
                <form id="violet-checkout-form" onSubmit={handleConfirm} className="space-y-4">
                  <div className="rounded-2xl border border-[#E3DDF2] bg-[#F6F4FC] px-4 py-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-[#0F172A]">
                        {selectedTier.name} × {quantity}
                      </span>
                      <span className="font-display font-semibold text-[#5B3FD9] tabular-nums">
                        {formatCLP(total)}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="buyer-name"
                      className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#475569]"
                    >
                      Nombre y apellido
                    </label>
                    <input
                      id="buyer-name"
                      type="text"
                      required
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      placeholder="Ej. Sofía Contreras"
                      className="mt-1.5 w-full rounded-xl border border-[#D4CCE8] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#5B3FD9]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="buyer-email"
                      className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#475569]"
                    >
                      Correo electrónico para tu entrada
                    </label>
                    <input
                      id="buyer-email"
                      type="email"
                      required
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      placeholder="sofia@ejemplo.cl"
                      className="mt-1.5 w-full rounded-xl border border-[#D4CCE8] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#5B3FD9]"
                    />
                  </div>

                  <p className="text-xs leading-relaxed text-[#64748B]">
                    Simulación interactiva de compra para evaluar Violet. Al confirmar se emitirá tu entrada digital al instante sin cobro real.
                  </p>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Sticky footer actions */}
        <div className="border-t border-[#E3DDF2] bg-[#FAF9FC] px-6 py-4">
          {step === "select" && (
            <button
              type="button"
              onClick={() => setStep("checkout")}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#5B3FD9] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#4A30BE]"
            >
              Continuar con la reserva · {formatCLP(total)}
              <ArrowRight className="size-4" />
            </button>
          )}
          {step === "checkout" && (
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setStep("select")}
                className="cursor-pointer rounded-xl border border-[#D4CCE8] bg-white px-4 py-3 text-sm font-medium text-[#334155] transition-colors hover:border-[#5B3FD9] hover:text-[#0F172A]"
              >
                Volver
              </button>
              <button
                type="submit"
                form="violet-checkout-form"
                className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#5B3FD9] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#4A30BE]"
              >
                <Ticket className="size-4" />
                Emitir entrada digital
              </button>
            </div>
          )}
          {step === "confirmed" && (
            <button
              type="button"
              onClick={onClose}
              className="w-full cursor-pointer rounded-xl border border-[#5B3FD9] bg-white px-5 py-3 text-sm font-semibold text-[#5B3FD9] transition-colors hover:bg-[#F6F4FC]"
            >
              Volver a la cartelera de Concepción
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
