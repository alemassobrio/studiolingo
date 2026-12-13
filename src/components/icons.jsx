/* ============================================================
   ICONE SVG inline — tratto spesso e angoli arrotondati,
   in stile doodle/Duolingo. ErEDITANO il colore con currentColor.
   ============================================================ */

const Svg = ({ children, className = "", ...rest }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={"icon " + className}
    aria-hidden="true"
    {...rest}
  >
    {children}
  </svg>
);

/* --- logo: la faccino sorridente del disegno --- */
export const Logo = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9.2" />
    <circle cx="8.8" cy="10" r="1.3" fill="currentColor" stroke="none" />
    <circle cx="15.2" cy="10" r="1.3" fill="currentColor" stroke="none" />
    <path d="M8.4 14.2c1 1.5 2.2 2.2 3.6 2.2s2.6-.7 3.6-2.2" />
  </Svg>
);

/* --- statistiche --- */
export const IconStar = (p) => (
  <Svg {...p}>
    <path d="M12 3.2l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.4l5.9-.8z" />
  </Svg>
);

export const IconFlame = (p) => (
  <Svg {...p}>
    <path d="M12 3c3.5 4 6 6.4 6 10a6 6 0 0 1-12 0c0-3.6 2.5-6 6-10z" />
    <path d="M12 12c1.5 1.7 2.5 2.7 2.5 4.2a2.5 2.5 0 0 1-5 0c0-1.5 1-2.5 2.5-4.2z" />
  </Svg>
);

/* --- nodi del percorso --- */
/* STUDIO TEORIA: il "libro" dei bottoni blu di classe studio-teoria */
export const IconBook = (p) => (
  <Svg {...p}>
    <path d="M12 6.3C10.4 5 8 4.6 5 4.8v13.4c3-.2 5.4.2 7 1.5 1.6-1.3 4-1.7 7-1.5V4.8c-3-.2-5.4.2-7 1.5z" />
    <path d="M12 6.3v13.4" />
  </Svg>
);

/* STUDIO PRATICA: il "martello" dei bottoni arancioni di classe studio-pratica */
export const IconHammer = (p) => (
  <Svg {...p}>
    <path d="M13.7 3.3l7 7-2.6 2.6-7-7 2.6-2.6z" />
    <path d="M11.6 9.4L3.5 17.5l3 3 8.1-8.1" />
  </Svg>
);

export const IconKey = (p) => (
  <Svg {...p}>
    <circle cx="8" cy="8" r="4.2" />
    <path d="M11 11l8.5 8.5" />
    <path d="M16.5 16.5l2.4-2.4" />
    <path d="M13.8 13.8l1.7-1.7" />
  </Svg>
);

/* --- reset --- */
export const IconReset = (p) => (
  <Svg {...p}>
    <path d="M20.8 12a8.8 8.8 0 1 1-2.6-6.2" />
    <path d="M20.8 3.2v5h-5" />
  </Svg>
);

export const IconPlus = (p) => (
  <Svg {...p}>
    <path d="M12 5.5v13M5.5 12h13" />
  </Svg>
);

/* --- frecce per riordinare le lezioni nel popup capitolo --- */
export const IconUp = (p) => (
  <Svg {...p}>
    <path d="M6 14.5l6-6 6 6" />
  </Svg>
);

export const IconDown = (p) => (
  <Svg {...p}>
    <path d="M6 9.5l6 6 6-6" />
  </Svg>
);

/* --- salvataggio dati: il disco floppy --- */
export const IconSave = (p) => (
  <Svg {...p}>
    <path d="M5 4h11l3 3v13H5z" />
    <path d="M8 4v5h7V4" />
    <rect x="8" y="13" width="8" height="7" />
  </Svg>
);

/* --- capitoli bloccati / completati --- */
export const IconLock = (p) => (
  <Svg {...p}>
    <rect x="5" y="10.5" width="14" height="9.5" rx="2.2" />
    <path d="M8.3 10.5V7.7a3.7 3.7 0 0 1 7.4 0v2.8" />
  </Svg>
);

export const IconCheck = (p) => (
  <Svg {...p}>
    <path d="M4.5 12.8l4.8 4.7L19.5 6.5" />
  </Svg>
);

/* --- nuovo capitolo: la bandierina sulla sommità del percorso --- */
export const IconFlag = (p) => (
  <Svg {...p}>
    <path d="M6 21V4" />
    <path d="M6 4.8c3.5-1.6 6.5 1.4 10 0v8.4c-3.5 1.4-6.5-1.6-10 0" />
  </Svg>
);

/* --- il razzo che corre sulla barra di avanzamento --- */
export const IconRocket = (p) => (
  <Svg {...p}>
    {/* fusoliera + muso a punta */}
    <path d="M12 2.6c2.9 1.9 4.4 5 4.4 8.6 0 1.7-.3 3.2-.9 4.6H8.5c-.6-1.4-.9-2.9-.9-4.6 0-3.6 1.5-6.7 4.4-8.6z" />
    {/* oblò */}
    <circle cx="12" cy="9.3" r="1.7" />
    {/* alette */}
    <path d="M7.8 13.8L5.6 16.6l2.9-.8" />
    <path d="M16.2 13.8l2.2 2.8-2.9-.8" />
    {/* fiamma */}
    <path d="M10.2 18.2c.2 1.3 1.8 3.2 1.8 3.2s1.6-1.9 1.8-3.2" />
  </Svg>
);

/* --- status / ricompense --- */
export const IconMedal = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="9" r="5" />
    <path d="M8.8 13.2L7 21l5-2.8L17 21l-1.8-7.8" />
  </Svg>
);

export const IconGift = (p) => (
  <Svg {...p}>
    <rect x="4" y="8.5" width="16" height="4" rx="1" />
    <path d="M5.5 12.5V19a1.5 1.5 0 0 0 1.5 1.5h10a1.5 1.5 0 0 0 1.5-1.5v-6.5" />
    <path d="M12 8.5v12" />
    <path d="M12 8.5C10 8.5 7.5 8 7.5 6.2S10 4.4 12 8.5c2-4.1 4.5-2.1 4.5-.3S14 8.5 12 8.5z" />
  </Svg>
);

/* --- bottom nav --- */
export const IconHouse = (p) => (
  <Svg {...p}>
    <path d="M4 11.5L12 4.5l8 7" />
    <path d="M6.2 9.8V19a1 1 0 0 0 1 1h9.6a1 1 0 0 0 1-1V9.8" />
    <path d="M10 20v-5h4v5" />
  </Svg>
);

export const IconHeart = (p) => (
  <Svg {...p}>
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
  </Svg>
);

export const IconChart = (p) => (
  <Svg {...p}>
    <path d="M4 4v16h16" />
    <path d="M7 15l3.5-4.5 3 2.5L18 7" />
    <path d="M14.5 7H18v3.5" />
  </Svg>
);

export const IconGear = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="3.4" />
    <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.2 5.2l1.7 1.7M17.1 17.1l1.7 1.7M18.8 5.2l-1.7 1.7M6.9 17.1l-1.7 1.7" />
  </Svg>
);

/* mappa usata dai componenti per scegliere l'icona dal dato */
export const icons = {
  book: IconBook,
  hammer: IconHammer,
  key: IconKey,
  practice: IconHammer, /* alias: i bottoni arancioni "studio-pratica" */
  plus: IconPlus,
  up: IconUp,
  down: IconDown,
  lock: IconLock,
  check: IconCheck,
  flag: IconFlag,
  reset: IconReset,
  gift: IconGift,
  medal: IconMedal,
  rocket: IconRocket,
  save: IconSave,
  star: IconStar,
  flame: IconFlame,
  house: IconHouse,
  heart: IconHeart,
  chart: IconChart,
  gear: IconGear,
};
