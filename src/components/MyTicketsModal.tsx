import { X, Ticket, MapPin, Calendar } from "lucide-react";
import { PurchasedTicket } from "./TicketDrawer";
import { formatCLP } from "@/data/events";

interface MyTicketsModalProps {
  open: boolean;
  tickets: PurchasedTicket[];
  onClose: () => void;
}

export function MyTicketsModal({ open, tickets, onClose }: MyTicketsModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mis entradas en Violet"
        className="w-full max-w-lg overflow-hidden rounded-3xl border border-[#E3DDF2] bg-white shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#E3DDF2] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Ticket className="size-4 text-[#5B3FD9]" />
            <h2 className="font-display text-lg font-semibold text-[#0F172A]">
              Mis entradas
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-8 cursor-pointer items-center justify-center rounded-xl border border-[#E3DDF2] text-[#475569] hover:border-[#5B3FD9] hover:text-[#0F172A]"
            aria-label="Cerrar"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-6">
          {tickets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D4CCE8] bg-[#FAF9FC] px-6 py-10 text-center">
              <p className="font-display text-base font-semibold text-[#0F172A]">
                Aún no tienes entradas guardadas
              </p>
              <p className="mt-1.5 text-sm text-[#64748B]">
                Elige cualquier artista de la cartelera en Concepción para simular tu compra y ver tu entrada digital aquí.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {tickets.map((t) => (
                <div
                  key={t.code}
                  className="overflow-hidden rounded-2xl border border-[#E3DDF2] bg-[#FAF9FC]"
                >
                  <div className="flex items-center justify-between border-b border-[#E3DDF2] bg-white px-4 py-2.5">
                    <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#5B3FD9]">
                      {t.code}
                    </span>
                    <span className="text-xs font-semibold text-[#0F172A] tabular-nums">
                      {formatCLP(t.total)}
                    </span>
                  </div>
                  <div className="p-4">
                    <p className="font-display text-lg font-semibold text-[#0F172A]">
                      {t.event.artist}
                    </p>
                    <p className="text-xs text-[#475569]">
                      {t.tierName} · {t.quantity} {t.quantity === 1 ? "entrada" : "entradas"} · A nombre de {t.buyerName}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#64748B]">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="size-3.5 text-[#5B3FD9]" />
                        {t.event.fullDate} ({t.event.showTime})
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3.5 text-[#5B3FD9]" />
                        {t.event.venue}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
