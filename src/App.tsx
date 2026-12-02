import { useMemo, useRef, useState } from "react";
import {
  MapPin,
  Search,
  Ticket,
  ArrowRight,
  ArrowDown,
  ArrowUpRight,
  Calendar,
  Clock,
  Check,
  SlidersHorizontal,
} from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import {
  ARTIST_EVENTS,
  CONCEPCION_VENUES,
  ArtistEvent,
  Category,
  DateBucket,
} from "@/data/events";
import { PendulumWipeHero } from "@/components/PendulumWipeHero";
import { ArtistFlipDeck } from "@/components/ArtistFlipDeck";
import { VenueCoverFlow } from "@/components/VenueCoverFlow";
import { TicketDrawer, PurchasedTicket } from "@/components/TicketDrawer";
import { MyTicketsModal } from "@/components/MyTicketsModal";

gsap.registerPlugin(useGSAP, ScrollTrigger);

const CATEGORIES: Category[] = [
  "Todos",
  "Indie y Rock",
  "Cantautores",
  "Jazz y Acústico",
  "Electrónica",
  "Stand-up y Teatro",
];

export default function App() {
  const pageRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [category, setCategory] = useState<Category>("Todos");
  const [dateBucket, setDateBucket] = useState<DateBucket>("todas");
  const [selectedVenue, setSelectedVenue] = useState<string>("Todos");
  const [query, setQuery] = useState("");

  const [activeEvent, setActiveEvent] = useState<ArtistEvent | null>(null);
  const [purchasedTickets, setPurchasedTickets] = useState<PurchasedTicket[]>(
    []
  );
  const [myTicketsOpen, setMyTicketsOpen] = useState(false);

  const [organizerEmail, setOrganizerEmail] = useState("");
  const [organizerSent, setOrganizerSent] = useState(false);

  const isFiltering =
    category !== "Todos" ||
    dateBucket !== "todas" ||
    selectedVenue !== "Todos" ||
    query.trim().length > 0;

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ARTIST_EVENTS.filter((ev) => {
      if (category !== "Todos" && ev.category !== category) return false;
      if (dateBucket !== "todas" && ev.dateBucket !== dateBucket) return false;
      if (selectedVenue !== "Todos" && ev.venue !== selectedVenue) return false;
      if (
        q &&
        !(
          ev.artist.toLowerCase().includes(q) ||
          ev.showTitle.toLowerCase().includes(q) ||
          ev.venue.toLowerCase().includes(q) ||
          ev.category.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return true;
    });
  }, [category, dateBucket, selectedVenue, query]);

  // GSAP ScrollTrigger editorial reveals (inspirado en Knockout: wipe horizontal + elevación suave)
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // Masthead editorial debajo del péndulo
        gsap
          .timeline({
            scrollTrigger: {
              trigger: ".violet-masthead",
              start: "top 85%",
              once: true,
            },
          })
          .from(
            ".violet-masthead-glyph",
            {
              yPercent: 110,
              stagger: 0.032,
              duration: 0.72,
              ease: "expo.out",
            },
            0
          )
          .from(
            ".violet-masthead-rule",
            { scaleX: 0, duration: 0.7, ease: "power3.out" },
            0.22
          )
          .from(
            ".violet-masthead-note > *",
            { opacity: 0, y: 10, stagger: 0.06, duration: 0.5, ease: "power2.out" },
            0.32
          );

        // Spreads asimétricos de artistas: wipe horizontal que dialoga con el péndulo
        gsap.utils
          .toArray<HTMLElement>(".violet-spread-group")
          .forEach((group) => {
            const cards = group.querySelectorAll(".violet-reveal-card");
            const arts = group.querySelectorAll(".violet-reveal-art");
            gsap
              .timeline({
                scrollTrigger: {
                  trigger: group,
                  start: "top 88%",
                  once: true,
                },
              })
              .from(
                cards,
                {
                  y: 44,
                  opacity: 0.15,
                  duration: 0.65,
                  stagger: 0.1,
                  ease: "power3.out",
                  clearProps: "transform,opacity",
                },
                0
              )
              .from(
                arts,
                {
                  clipPath: "inset(0 100% 0 0 round 24px)",
                  duration: 0.68,
                  stagger: 0.1,
                  ease: "power2.inOut",
                  clearProps: "clipPath",
                },
                0.14
              );
          });

        // Salas locales
        gsap.from(".violet-venue-card", {
          scrollTrigger: {
            trigger: "#salas",
            start: "top 82%",
            once: true,
          },
          y: 28,
          opacity: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "transform,opacity",
        });

        // Footer escultórico
        gsap
          .timeline({
            scrollTrigger: {
              trigger: ".violet-footer",
              start: "top 86%",
              once: true,
            },
          })
          .from(
            ".violet-footer-rule",
            { scaleX: 0, duration: 0.75, ease: "power3.out" },
            0
          )
          .from(
            ".violet-footer-line > span, .violet-footer-stamp",
            {
              yPercent: 105,
              duration: 0.7,
              stagger: 0.08,
              ease: "expo.out",
            },
            0.16
          );
      });
      return () => mm.revert();
    },
    { scope: pageRef, dependencies: [isFiltering] }
  );

  // Cursor magnético flotante estilo Knockout ("Ver show") sobre los retratos de artistas
  useGSAP(
    () => {
      const stage = pageRef.current;
      const cursor = cursorRef.current;
      if (!stage || !cursor || activeEvent || myTicketsOpen) return;

      const mm = gsap.matchMedia();
      mm.add(
        "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
        () => {
          let x = 0;
          let y = 0;
          let tx = 0;
          let ty = 0;
          let vx = 0;
          let vy = 0;
          let raf = 0;
          let last = 0;

          const paint = () => {
            cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
          };

          const tick = (now: number) => {
            const dt = Math.min((now - last) / 1000, 0.024);
            last = now;
            vx += (220 * (tx - x) - 24 * vx) * dt;
            vy += (220 * (ty - y) - 24 * vy) * dt;
            x += vx * dt;
            y += vy * dt;
            paint();
            if (Math.hypot(tx - x, ty - y) + Math.hypot(vx, vy) > 0.35) {
              raf = requestAnimationFrame(tick);
            } else {
              raf = 0;
            }
          };

          const onMove = (e: PointerEvent) => {
            if (e.pointerType !== "mouse") return;
            const onCard =
              e.target instanceof Element &&
              Boolean(e.target.closest(".violet-media-target"));

            tx = e.clientX;
            ty = e.clientY;
            if (!cursor.hasAttribute("data-visible")) {
              x = tx;
              y = ty;
              vx = 0;
              vy = 0;
              paint();
            }
            if (onCard) {
              cursor.setAttribute("data-visible", "");
              cursor.setAttribute("data-on-item", "");
            } else {
              cursor.removeAttribute("data-on-item");
              cursor.removeAttribute("data-visible");
            }
            if (!raf) {
              last = performance.now();
              raf = requestAnimationFrame(tick);
            }
          };

          const hide = () => {
            cancelAnimationFrame(raf);
            raf = 0;
            cursor.removeAttribute("data-visible");
            cursor.removeAttribute("data-on-item");
          };

          stage.addEventListener("pointermove", onMove);
          stage.addEventListener("pointerleave", hide);
          window.addEventListener("scroll", hide, { passive: true });
          window.addEventListener("blur", hide);

          return () => {
            hide();
            stage.removeEventListener("pointermove", onMove);
            stage.removeEventListener("pointerleave", hide);
            window.removeEventListener("scroll", hide);
            window.removeEventListener("blur", hide);
          };
        }
      );
      return () => mm.revert();
    },
    { scope: pageRef, dependencies: [activeEvent, myTicketsOpen] }
  );

  const handleHeroSearch = () => {
    document.getElementById("cartelera")?.scrollIntoView({ behavior: "smooth" });
    window.setTimeout(() => searchInputRef.current?.focus(), 450);
  };

  const handleVenueShortcut = (venueName: string) => {
    setSelectedVenue(venueName);
    setCategory("Todos");
    document
      .getElementById("cartelera")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const resetFilters = () => {
    setCategory("Todos");
    setDateBucket("todas");
    setSelectedVenue("Todos");
    setQuery("");
  };

  return (
    <div
      ref={pageRef}
      id="inicio"
      className="min-h-screen bg-white text-[#0F172A]"
    >
      {/* HERO 01: Péndulo Violeta / Blanco deslizando artistas de Concepción */}
      <PendulumWipeHero
        height="min(740px, 92svh)"
        brand="Violet"
        city="Concepción"
        ticketCount={purchasedTickets.length}
        onTickets={() => setMyTicketsOpen(true)}
        onSearch={handleHeroSearch}
        ctaLabel="Explorar cartelera local"
        ctaHref="#cartelera"
      />

      {/* Barra sticky editorial con bordes redondeados suaves */}
      <header className="sticky top-0 z-40 border-y border-[#E3DDF2] bg-white/92 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-8">
          <div className="flex items-center gap-5">
            <a href="#inicio" className="flex items-center gap-2.5">
              <span
                className="inline-block size-4 rounded-[4px] bg-[#5B3FD9]"
                aria-hidden="true"
              />
              <span className="font-display text-lg font-semibold tracking-tight text-[#0F172A]">
                Violet
              </span>
            </a>

            <span className="hidden h-4 w-px bg-[#E3DDF2] sm:inline-block" />

            <span className="hidden items-center gap-1.5 text-sm font-medium text-[#475569] sm:inline-flex">
              <MapPin className="size-3.5 text-[#5B3FD9]" />
              Concepción
            </span>
          </div>

          <nav className="hidden items-center gap-7 text-sm font-medium text-[#475569] lg:flex">
            <a
              href="#cartelera"
              className="border-b-2 border-transparent py-1 transition-colors hover:border-[#5B3FD9] hover:text-[#0F172A]"
            >
              Cartelera
            </a>
            <a
              href="#salas"
              className="border-b-2 border-transparent py-1 transition-colors hover:border-[#5B3FD9] hover:text-[#0F172A]"
            >
              Salas locales
            </a>
            <a
              href="#organizadores"
              className="border-b-2 border-transparent py-1 transition-colors hover:border-[#5B3FD9] hover:text-[#0F172A]"
            >
              Publica tu fecha
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <div className="relative hidden md:block">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-[#64748B]" />
              <input
                ref={searchInputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar artista o sala..."
                className="w-56 rounded-xl border border-[#E3DDF2] bg-[#FAF9FC] py-2 pr-3 pl-8 text-xs text-[#0F172A] outline-none transition-colors placeholder:text-[#64748B] focus:border-[#5B3FD9] focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={() => setMyTicketsOpen(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#E3DDF2] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:border-[#5B3FD9] hover:bg-[#F6F4FC]"
            >
              <Ticket className="size-3.5 text-[#5B3FD9]" />
              <span>Mis entradas</span>
              {purchasedTickets.length > 0 && (
                <span className="inline-flex min-w-5 items-center justify-center rounded-md bg-[#5B3FD9] px-1.5 py-0.5 text-[11px] font-semibold text-white tabular-nums">
                  {purchasedTickets.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* MASTHEAD EDITORIAL TIPO KNOCKOUT: escala monumental + línea que se dibuja */}
        <section
          id="destacados"
          className="violet-masthead bg-white pt-8 pb-6 sm:pt-14 sm:pb-8"
        >
          <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
            <div className="overflow-hidden">
              <h2 className="flex flex-wrap items-end font-display text-[clamp(2.55rem,11.2vw,10.5rem)] leading-[0.88] font-bold tracking-[-0.055em] text-[#0F172A]">
                {Array.from("CONCEPCIÓN").map((ch, i) => (
                  <span key={i} className="inline-block overflow-hidden">
                    <span className="violet-masthead-glyph inline-block">
                      {ch}
                    </span>
                  </span>
                ))}
                <span className="violet-masthead-glyph mb-1 ml-2 text-[0.18em] font-semibold tracking-normal text-[#5B3FD9] tabular-nums sm:mb-4 sm:ml-3 sm:text-[0.16em]">
                  (06 fechas)
                </span>
              </h2>
            </div>

            <div className="violet-masthead-rule mt-4 h-px w-full origin-left bg-[#0F172A]/80 sm:mt-5" />

            <div className="violet-masthead-note mt-4 grid gap-3 text-sm sm:mt-5 sm:grid-cols-2 sm:gap-4 lg:grid-cols-[1fr_1fr_1.6fr_auto] lg:items-start">
              <strong className="font-semibold text-[#0F172A]">
                Violet · Escena Local
              </strong>
              <a
                href="#cartelera"
                className="inline-flex items-center gap-1.5 font-semibold text-[#5B3FD9] hover:underline hover:underline-offset-4"
              >
                Ver programación
                <ArrowDown className="size-3.5" />
              </a>
              <p className="max-w-md text-[#64748B]">
                Cada concierto con portada propia, escucha previa del repertorio y tarifa local justa del 5%.
              </p>
              <span className="text-left font-medium text-[#64748B] tabular-nums lg:text-right">
                Diciembre 2026
              </span>
            </div>
          </div>
        </section>

        {/* CARTELERA CON MAZO 3D (Scroll arriba/abajo + móvil optimizado) */}
        <section id="cartelera" className="overflow-hidden bg-[#FAF9FC] pt-10 pb-16 lg:pt-16 lg:pb-24">
          <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
            {/* Buscador móvil dedicado */}
            <div className="relative mb-3 md:hidden">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[#64748B]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar artista, género o sala..."
                className="w-full rounded-xl border border-[#E3DDF2] bg-white py-2.5 pr-3.5 pl-10 text-sm text-[#0F172A] outline-none placeholder:text-[#64748B] focus:border-[#5B3FD9]"
              />
            </div>

            {/* Barra de filtros redondeada y sobria (scroll horizontal limpio en móvil) */}
            <div className="rounded-2xl border border-[#E3DDF2] bg-white p-2 shadow-2xs">
              <div className="flex flex-col justify-between gap-2.5 lg:flex-row lg:items-center">
                <div className="no-scrollbar flex flex-nowrap gap-1.5 overflow-x-auto pb-0.5 lg:flex-wrap lg:pb-0">
                  {CATEGORIES.map((cat) => {
                    const active = category === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        className={`shrink-0 cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors sm:px-4 ${
                          active
                            ? "bg-[#5B3FD9] text-white"
                            : "bg-transparent text-[#475569] hover:bg-[#F6F4FC] hover:text-[#0F172A]"
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 items-center gap-2 border-t border-[#E3DDF2] pt-2.5 sm:flex sm:flex-wrap lg:border-t-0 lg:border-l lg:pt-0 lg:pl-3">
                  <SlidersHorizontal className="hidden size-3.5 text-[#64748B] sm:inline-block" />
                  <select
                    aria-label="Filtrar por fecha"
                    value={dateBucket}
                    onChange={(e) => setDateBucket(e.target.value as DateBucket)}
                    className="w-full cursor-pointer rounded-xl border border-[#E3DDF2] bg-[#FAF9FC] px-3 py-2 text-xs font-medium text-[#0F172A] outline-none focus:border-[#5B3FD9] sm:w-auto"
                  >
                    <option value="todas">Todas las fechas</option>
                    <option value="semana">Esta semana</option>
                    <option value="finde">Este fin de semana</option>
                    <option value="mes">Próximas semanas</option>
                  </select>

                  <select
                    aria-label="Filtrar por sala"
                    value={selectedVenue}
                    onChange={(e) => setSelectedVenue(e.target.value)}
                    className="w-full cursor-pointer rounded-xl border border-[#E3DDF2] bg-[#FAF9FC] px-3 py-2 text-xs font-medium text-[#0F172A] outline-none focus:border-[#5B3FD9] sm:w-auto"
                  >
                    <option value="Todos">Todas las salas</option>
                    {CONCEPCION_VENUES.map((v) => (
                      <option key={v.name} value={v.name}>
                        {v.name}
                      </option>
                    ))}
                  </select>

                  {isFiltering && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="col-span-2 cursor-pointer rounded-xl bg-[#F6F4FC] px-3 py-2 text-xs font-semibold text-[#5B3FD9] hover:bg-[#EBE6FA] sm:col-span-1 sm:bg-transparent"
                    >
                      Limpiar filtros
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Mazo 3D interactivo de artistas (inspirado en Flipping Deck) */}
            {filteredEvents.length === 0 ? (
              <div className="mt-10 rounded-3xl border border-[#E3DDF2] bg-white p-14 text-center">
                <p className="font-display text-xl font-semibold text-[#0F172A]">
                  No encontramos fechas con esos filtros
                </p>
                <p className="mt-1.5 text-sm text-[#64748B]">
                  Prueba limpiando los filtros para explorar toda la escena de Concepción.
                </p>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-6 cursor-pointer rounded-xl bg-[#5B3FD9] px-6 py-3 text-xs font-semibold text-white hover:bg-[#4A30BE]"
                >
                  Mostrar toda la cartelera
                </button>
              </div>
            ) : (
              <div className="violet-spread-group mt-8">
                <div className="violet-reveal-card">
                  <div className="violet-reveal-art">
                    <ArtistFlipDeck
                      events={filteredEvents}
                      onSelectTickets={setActiveEvent}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* DIRECTORIO DE SALAS DE CONCEPCIÓN — Cover Flow 3D interactivo */}
        <section
          id="salas"
          className="border-t border-[#E3DDF2] bg-white py-14 lg:py-24"
        >
          <div className="mx-auto max-w-[1320px] px-4 sm:px-8">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5B3FD9]">
                  Escenarios aliados
                </p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0F172A] sm:text-5xl">
                  Salas de Concepción
                </h2>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#475569]">
                Explora cada recinto arrastrando a mano o con la rueda del mouse y filtra sus fechas en un clic.
              </p>
            </div>

            <div className="mt-8 sm:mt-10">
              <VenueCoverFlow
                venues={CONCEPCION_VENUES}
                onSelectVenue={handleVenueShortcut}
              />
            </div>
          </div>
        </section>

        {/* BLOQUE PARA ARTISTAS Y SALAS LOCALES */}
        <section
          id="organizadores"
          className="border-t border-[#E3DDF2] bg-[#F6F4FC] py-16 lg:py-24"
        >
          <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
            <div className="grid gap-10 rounded-3xl border border-[#E3DDF2] bg-white p-8 shadow-xs lg:grid-cols-12 lg:items-center lg:p-14">
              <div className="lg:col-span-7">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5B3FD9]">
                  Hecho para la escena local
                </p>
                <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#0F172A] sm:text-4xl">
                  ¿Tocas o produces fechas en Concepción?
                </h2>
                <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#475569]">
                  En Violet cada banda y artista tiene una portada editorial propia, liquidación directa en 48 horas y una comisión fija del 5% para que el público pague un precio honesto.
                </p>

                <div className="mt-7 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#E3DDF2] bg-[#FAF9FC] p-4">
                    <p className="font-display text-xl font-semibold text-[#5B3FD9]">
                      5% fijo
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      Sin sobrecargos ocultos
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#E3DDF2] bg-[#FAF9FC] p-4">
                    <p className="font-display text-xl font-semibold text-[#5B3FD9]">
                      48 horas
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      Transferencia post-show
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#E3DDF2] bg-[#FAF9FC] p-4">
                    <p className="font-display text-xl font-semibold text-[#5B3FD9]">
                      Foco editorial
                    </p>
                    <p className="mt-0.5 text-xs text-[#64748B]">
                      Tu música al centro
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-t border-[#E3DDF2] pt-6 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
                {organizerSent ? (
                  <div className="rounded-2xl border border-[#5B3FD9]/30 bg-[#F6F4FC] p-6">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#5B3FD9]">
                      <Check className="size-4" />
                      Solicitud recibida
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#475569]">
                      Te escribiremos desde el equipo local de Violet Concepción a{" "}
                      <strong className="text-[#0F172A]">{organizerEmail}</strong> para activar tu fecha.
                    </p>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (organizerEmail.trim()) setOrganizerSent(true);
                    }}
                    className="space-y-3.5"
                  >
                    <label
                      htmlFor="org-email"
                      className="block text-xs font-semibold uppercase tracking-[0.12em] text-[#475569]"
                    >
                      Publica tu próximo concierto
                    </label>
                    <input
                      id="org-email"
                      type="email"
                      required
                      value={organizerEmail}
                      onChange={(e) => setOrganizerEmail(e.target.value)}
                      placeholder="tu-banda-o-sala@correo.cl"
                      className="w-full rounded-xl border border-[#D4CCE8] bg-[#FAF9FC] px-4 py-3 text-sm text-[#0F172A] outline-none transition-colors focus:border-[#5B3FD9] focus:bg-white"
                    />
                    <button
                      type="submit"
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#5B3FD9] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#4A30BE]"
                    >
                      Solicitar acceso para artistas
                      <ArrowRight className="size-4" />
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* FOOTER ESCULTÓRICO ESTILO KNOCKOUT */}
      <footer className="violet-footer bg-white pt-16 pb-8">
        <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
          <div className="violet-footer-rule h-px w-full origin-left bg-[#0F172A]/80" />

          <div className="flex flex-col justify-between gap-8 py-14 sm:flex-row sm:items-end lg:py-20">
            <h2 className="font-display text-[clamp(2.2rem,5.5vw,5.4rem)] leading-[1.02] font-bold tracking-[-0.045em] text-[#0F172A]">
              <span className="violet-footer-line block overflow-hidden">
                <span className="block">Escucha en vivo.</span>
              </span>
              <span className="violet-footer-line block overflow-hidden text-[#5B3FD9]">
                <span className="block">Directo al artista.</span>
              </span>
            </h2>

            <div className="overflow-hidden">
              <span className="violet-footer-stamp block font-display text-[clamp(4.2rem,12vw,11rem)] leading-[0.84] font-bold tracking-[-0.06em] text-[#EBE6FA] select-none">
                CCP
              </span>
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 border-t border-[#E3DDF2] pt-6 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <span className="inline-block size-4 rounded-[4px] bg-[#5B3FD9]" />
              <span className="font-display text-base font-semibold text-[#0F172A]">
                Violet
              </span>
              <span className="text-xs text-[#64748B]">
                · Entradas locales en Concepción, Chile
              </span>
            </div>

            <div className="flex items-center gap-6 text-xs font-medium text-[#64748B]">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="size-3.5 text-[#5B3FD9]" />
                Temporada Diciembre
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5 text-[#5B3FD9]" />
                Soporte local en vivo
              </span>
              <a
                href="#inicio"
                className="inline-flex items-center gap-1 font-semibold text-[#5B3FD9] hover:underline hover:underline-offset-4"
              >
                Volver al péndulo
                <ArrowUpRight className="size-3.5" />
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Cursor magnético flotante (solo escritorio, redondeado elegante) */}
      <div
        ref={cursorRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-50 opacity-0 transition-opacity duration-200 [&[data-visible]]:opacity-100"
      >
        <span className="flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-2xl bg-[#5B3FD9] px-4 py-2.5 text-xs font-semibold whitespace-nowrap text-white shadow-lg">
          Voltear artista
          <ArrowRight className="size-3.5" />
        </span>
      </div>

      {/* Drawer interactivo de artista + compra */}
      <TicketDrawer
        event={activeEvent}
        onClose={() => setActiveEvent(null)}
        onCompletePurchase={(ticket) =>
          setPurchasedTickets((prev) => [ticket, ...prev])
        }
      />

      {/* Modal Mis Entradas */}
      <MyTicketsModal
        open={myTicketsOpen}
        tickets={purchasedTickets}
        onClose={() => setMyTicketsOpen(false)}
      />
    </div>
  );
}
