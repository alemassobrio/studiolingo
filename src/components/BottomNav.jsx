/*
 * BOTTOM NAV — le 5 voci del disegno:
 * Home · Wishlist · Management Progetti · Grafico Progressi · Impostazioni.
 * SOLO SIMBOLI: nessuna scritta visibile — ogni voce è un'icona SVG
 * con aria-label e title sulla voce (il nome resta accessibile a screen
 * reader e tooltip). Il click chiama onSelect(label): funzionano Home,
 * Management Progetti e Impostazioni.
 * NELLA BARRA NON C'E' ALCUN TESTO VISIBILE: solo l'icona. Il nome della
 * voce resta leggibile in tre modi: aria-label (screen reader e tastiera),
 * title (tooltip al puntatore) e abbr con il nome per esteso (tooltip
 * quando il bottone non ha un title perche' l'icona ha un nome accessibile).
 * L'icona e' aria-hidden: lo screen reader legge solo l'aria-label.
 */
/* Icone SVG inline a tratto uniforme (stile neumorfico): stroke 1.8,
   terminazioni e angoli arrotondati, 20×20. Decorative: il nome della
   voce resta visibile come testo e le icone sono aria-hidden, quindi
   l'accesso screen reader non cambia. */
const ICON_PROPS = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
  focusable: false,
};

const ITEMS = [
  { label: "Home", icon: (
    <svg {...ICON_PROPS}>
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
      <path d="M10 21v-6h4v6" />
    </svg>
  ) },
  { label: "Wishlist", icon: (
    <svg {...ICON_PROPS}>
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1L12 21.2l7.8-7.8 1-1a5.5 5.5 0 0 0 0-7.8z" />
    </svg>
  ) },
  { label: "Management Progetti", icon: (
    <svg {...ICON_PROPS}>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  ) },
  { label: "Grafico Progressi", icon: (
    <svg {...ICON_PROPS}>
      <path d="M6 20v-4" />
      <path d="M12 20V10" />
      <path d="M18 20V4" />
    </svg>
  ) },
  { label: "Impostazioni", icon: (
    <svg {...ICON_PROPS}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  ) },
];

export default function BottomNav({ active = "Home", onSelect }) {
  return (
    <footer className="bottomnav" aria-label="Navigazione">
      {ITEMS.map(({ label, icon }) => {
        const isActive = label === active;
        return (
          <button
            key={label}
            type="button"
            className={"nav-item" + (isActive ? " active" : "")}
            aria-current={isActive ? "page" : undefined}
            aria-label={label}
            title={label}
            onClick={onSelect ? () => onSelect(label) : undefined}
          >
            <span className="nav-icon" aria-hidden="true">{icon}</span>
          </button>
        );
      })}
    </footer>
  );
}
