export type Category =
  | "Todos"
  | "Indie y Rock"
  | "Cantautores"
  | "Jazz y Acústico"
  | "Electrónica"
  | "Stand-up y Teatro";

export type DateBucket = "todas" | "semana" | "finde" | "mes";

export interface TicketTier {
  id: string;
  name: string;
  description: string;
  price: number;
  available: number;
}

export interface ArtistEvent {
  id: string;
  artist: string;
  showTitle: string;
  category: Exclude<Category, "Todos">;
  tagline: string;
  bio: string;
  origin: string;
  image: string;
  dayNumber: string;
  monthShort: string;
  weekday: string;
  fullDate: string;
  doorsTime: string;
  showTime: string;
  dateBucket: Exclude<DateBucket, "todas">;
  venue: string;
  venueArea: string;
  venueAddress: string;
  priceFrom: number;
  remainingTickets: number;
  totalCapacity: number;
  featured?: boolean;
  setlistPreview: { title: string; duration: string }[];
  tiers: TicketTier[];
}

export interface LocalVenue {
  name: string;
  area: string;
  address: string;
  capacity: string;
  vibe: string;
  surface: string;
  accent: string;
}

export const CONCEPCION_VENUES: LocalVenue[] = [
  {
    name: "Teatro Biobío",
    area: "Costanera · Ribera Norte",
    address: "Av. Cardenal Raúl Silva Henríquez 477",
    capacity: "1.200 personas",
    vibe: "Acústica de cámara y gran escenario frente al río Biobío",
    surface: "linear-gradient(155deg, #FFFFFF 0%, #EFEBF9 100%)",
    accent: "#5B3FD9",
  },
  {
    name: "Casa de Salud",
    area: "Centro · Barrio Universitario",
    address: "Brasil 574, Concepción",
    capacity: "420 personas",
    vibe: "Salones históricos, música independiente y sesiones en vivo",
    surface: "linear-gradient(155deg, #FAF8FF 0%, #E7E0FA 100%)",
    accent: "#4A30BE",
  },
  {
    name: "La Bodeguita de Nicanor",
    area: "Centro Histórico",
    address: "Aníbal Pinto 1661, Concepción",
    capacity: "350 personas",
    vibe: "Clásico penquista de cercanía total con cada banda",
    surface: "linear-gradient(155deg, #FFFFFF 0%, #F2EEFA 100%)",
    accent: "#6D4AFF",
  },
  {
    name: "Teatro UdeC",
    area: "Plaza de la Independencia",
    address: "O'Higgins 650, Concepción",
    capacity: "1.180 personas",
    vibe: "Patrimonio cultural en el corazón cívico de la ciudad",
    surface: "linear-gradient(155deg, #F9F7FE 0%, #E6DFF8 100%)",
    accent: "#3B248F",
  },
  {
    name: "Espacio Marina",
    area: "Brisa del Sol · Gran Concepción",
    address: "Calle B 6609, Talcahuano",
    capacity: "950 personas",
    vibe: "Sala contemporánea para shows de gran formato y electrónica",
    surface: "linear-gradient(155deg, #FFFFFF 0%, #ECE8F8 100%)",
    accent: "#5B3FD9",
  },
  {
    name: "Centro Cultural Biobío",
    area: "Centro · Barros Arana",
    address: "Barros Arana 1050, Concepción",
    capacity: "280 personas",
    vibe: "Auditorio íntimo para acústicos, cantautores y teatro local",
    surface: "linear-gradient(155deg, #FBF9FF 0%, #E9E3F9 100%)",
    accent: "#4E35C4",
  },
];

export const ARTIST_EVENTS: ArtistEvent[] = [
  {
    id: "valentina-mora",
    artist: "Valentina Mora",
    showTitle: "Gira Niebla y Cuerdas",
    category: "Cantautores",
    tagline: "Folk íntimo y arreglos de cámara nacidos en el Biobío.",
    bio: "Cantautora penquista que mezcla guitarra acústica, cuerdas minimalistas y letras sobre la lluvia del sur. Presenta en formato extendido su nuevo álbum junto a un ensamble de cinco músicos locales.",
    origin: "Concepción",
    image: "./artists/valentina-mora.jpg",
    dayNumber: "05",
    monthShort: "DIC",
    weekday: "Viernes",
    fullDate: "Viernes 5 de diciembre",
    doorsTime: "19:30",
    showTime: "20:30",
    dateBucket: "semana",
    venue: "Teatro Biobío",
    venueArea: "Costanera",
    venueAddress: "Av. Cardenal Raúl Silva Henríquez 477",
    priceFrom: 14000,
    remainingTickets: 42,
    totalCapacity: 320,
    featured: true,
    setlistPreview: [
      { title: "Puente Llacolén (Acústico)", duration: "3:48" },
      { title: "Invierno en Diagonal", duration: "4:12" },
      { title: "Cartas de Sal", duration: "3:55" },
    ],
    tiers: [
      {
        id: "platea-alta",
        name: "Platea Alta",
        description: "Vista panorámica del escenario y acústica directa.",
        price: 14000,
        available: 24,
      },
      {
        id: "platea-baja",
        name: "Platea Baja Numerada",
        description: "Primeras 12 filas frente al ensamble.",
        price: 21000,
        available: 14,
      },
      {
        id: "encuentro",
        name: "Primera Fila + Vinilo Firmado",
        description: "Ubicación preferencial y edición en vinilo del disco.",
        price: 34000,
        available: 4,
      },
    ],
  },
  {
    id: "los-brumas",
    artist: "Los Brumas",
    showTitle: "Sesión Eléctrica · Nuevo Disco",
    category: "Indie y Rock",
    tagline: "Guitarras atmosféricas y pulso post-punk de la nueva escena local.",
    bio: "Cuarteto formado en Barrio Universitario que ha agotado tres fechas consecutivas en la región. Esta noche estrenan íntegramente su segundo LP con visuales diseñadas especialmente para la sala.",
    origin: "Concepción",
    image: "./artists/los-brumas.jpg",
    dayNumber: "06",
    monthShort: "DIC",
    weekday: "Sábado",
    fullDate: "Sábado 6 de diciembre",
    doorsTime: "21:00",
    showTime: "22:00",
    dateBucket: "finde",
    venue: "Casa de Salud",
    venueArea: "Centro",
    venueAddress: "Brasil 574, Concepción",
    priceFrom: 10000,
    remainingTickets: 18,
    totalCapacity: 280,
    featured: true,
    setlistPreview: [
      { title: "Luces de Pedro de Valdivia", duration: "4:04" },
      { title: "Frecuencia Gris", duration: "3:32" },
      { title: "Estación Central", duration: "4:45" },
    ],
    tiers: [
      {
        id: "preventa",
        name: "General de Pie",
        description: "Acceso a salón principal frente al escenario.",
        price: 10000,
        available: 12,
      },
      {
        id: "balcon",
        name: "Galería Superior",
        description: "Vista elevada con barra exclusiva y acceso rápido.",
        price: 16000,
        available: 6,
      },
    ],
  },
  {
    id: "cuarteto-del-sur",
    artist: "Cuarteto del Sur",
    showTitle: "Noche de Jazz Contemporáneo",
    category: "Jazz y Acústico",
    tagline: "Saxo tenor, contrabajo y piano en una velada sin amplificación excesiva.",
    bio: "Agrupación penquista con diez años de trayectoria en festivales del sur de Chile. Un repertorio que cruza el jazz moderno con armonías del folclor costero.",
    origin: "Concepción · Talcahuano",
    image: "./artists/cuarteto-sur.jpg",
    dayNumber: "07",
    monthShort: "DIC",
    weekday: "Domingo",
    fullDate: "Domingo 7 de diciembre",
    doorsTime: "18:30",
    showTime: "19:30",
    dateBucket: "finde",
    venue: "Teatro UdeC",
    venueArea: "Centro",
    venueAddress: "O'Higgins 650, Concepción",
    priceFrom: 12000,
    remainingTickets: 64,
    totalCapacity: 400,
    featured: true,
    setlistPreview: [
      { title: "Suite del Estuario", duration: "6:18" },
      { title: "Lluvia sobre O'Higgins", duration: "5:02" },
      { title: "Viento Norte", duration: "4:50" },
    ],
    tiers: [
      {
        id: "general",
        name: "Platea General",
        description: "Asientos sin numerar por orden de llegada.",
        price: 12000,
        available: 40,
      },
      {
        id: "preferencial",
        name: "Platea Preferencial",
        description: "Zona central con balance acústico óptimo.",
        price: 19000,
        available: 24,
      },
    ],
  },
  {
    id: "nicolas-vega",
    artist: "Nicolás Vega Live",
    showTitle: "Arquitectura Modular",
    category: "Electrónica",
    tagline: "Sintetizadores analógicos en vivo y paisajes rítmicos envolventes.",
    bio: "Productor e ingeniero en sonido radicado en San Pedro de la Paz. Su formato Live Act prescinde de pistas pregrabadas para construir cada pieza en tiempo real frente al público.",
    origin: "San Pedro de la Paz",
    image: "./artists/nicolas-vega.jpg",
    dayNumber: "12",
    monthShort: "DIC",
    weekday: "Viernes",
    fullDate: "Viernes 12 de diciembre",
    doorsTime: "21:30",
    showTime: "22:30",
    dateBucket: "mes",
    venue: "La Bodeguita de Nicanor",
    venueArea: "Centro Histórico",
    venueAddress: "Aníbal Pinto 1661, Concepción",
    priceFrom: 11000,
    remainingTickets: 31,
    totalCapacity: 240,
    featured: true,
    setlistPreview: [
      { title: "Oscilador IV", duration: "5:20" },
      { title: "Niebla de San Pedro", duration: "4:39" },
      { title: "Pulso Continuo", duration: "6:05" },
    ],
    tiers: [
      {
        id: "pista",
        name: "Pista Central",
        description: "Acceso general cerca de la mesa de sintetizadores.",
        price: 11000,
        available: 23,
      },
      {
        id: "mesa",
        name: "Sector Mesa Lateral",
        description: "Ubicación con mesa reservada y vista directa.",
        price: 18000,
        available: 8,
      },
    ],
  },
  {
    id: "camila-reyes",
    artist: "Camila Reyes",
    showTitle: "Manual para Sobrevivir al Sur",
    category: "Stand-up y Teatro",
    tagline: "Comedia de observación afilada sobre la vida cotidiana en Concepción.",
    bio: "Actriz y comediante penquista con rutinas inteligentes, ritmo ágil e improvisación directa con el público. Una hora y media de humor cercano en sala íntima.",
    origin: "Concepción",
    image: "./artists/camila-reyes.jpg",
    dayNumber: "13",
    monthShort: "DIC",
    weekday: "Sábado",
    fullDate: "Sábado 13 de diciembre",
    doorsTime: "20:00",
    showTime: "21:00",
    dateBucket: "mes",
    venue: "La Bodeguita de Nicanor",
    venueArea: "Centro Histórico",
    venueAddress: "Aníbal Pinto 1661, Concepción",
    priceFrom: 9000,
    remainingTickets: 11,
    totalCapacity: 200,
    setlistPreview: [
      { title: "Acto I · El microclima penquista", duration: "25:00" },
      { title: "Acto II · Las micros y la puntualidad", duration: "30:00" },
      { title: "Acto III · Preguntas del público", duration: "20:00" },
    ],
    tiers: [
      {
        id: "general",
        name: "Entrada General",
        description: "Ubicación en salón principal.",
        price: 9000,
        available: 7,
      },
      {
        id: "primera-zona",
        name: "Zona Delantera",
        description: "Primeras tres filas frente al micrófono.",
        price: 14000,
        available: 4,
      },
    ],
  },
  {
    id: "trio-biobio",
    artist: "Trío Biobío",
    showTitle: "Acústico de Fin de Año",
    category: "Jazz y Acústico",
    tagline: "Violonchelo, guitarra clásica y voz en un concierto de cámara al atardecer.",
    bio: "Ensamble acústico integrado por músicos egresados en Concepción. Cierran su temporada con un concierto luminoso pensado para escuchar sin prisa.",
    origin: "Concepción · Chiguayante",
    image: "./artists/trio-biobio.jpg",
    dayNumber: "19",
    monthShort: "DIC",
    weekday: "Viernes",
    fullDate: "Viernes 19 de diciembre",
    doorsTime: "19:00",
    showTime: "19:45",
    dateBucket: "mes",
    venue: "Teatro Biobío",
    venueArea: "Costanera",
    venueAddress: "Av. Cardenal Raúl Silva Henríquez 477",
    priceFrom: 13000,
    remainingTickets: 52,
    totalCapacity: 260,
    setlistPreview: [
      { title: "Preludio del Río", duration: "4:15" },
      { title: "Tarde en Chiguayante", duration: "3:58" },
      { title: "Cierre de Temporada", duration: "5:10" },
    ],
    tiers: [
      {
        id: "sala-camara",
        name: "Sala de Cámara General",
        description: "Asiento numerado en sala principal.",
        price: 13000,
        available: 36,
      },
      {
        id: "preferencial",
        name: "Fila Preferencial",
        description: "Cercanía directa al ensamble de cuerdas.",
        price: 20000,
        available: 16,
      },
    ],
  },
];

export function formatCLP(amount: number): string {
  return "$" + amount.toLocaleString("es-CL");
}
