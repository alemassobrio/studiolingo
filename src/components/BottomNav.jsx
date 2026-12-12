import { icons } from "./icons";

/*
 * BOTTOM NAV — le 5 voci del disegno:
 * Home · Wishlist · Management Progetti · Grafico Progressi · Impostazioni.
 * Il click chiama onSelect(label): per ora funzionano Home e
 * Impostazioni (le altre voci arriveranno).
 */
const ITEMS = [
  { icon: "house", label: "Home" },
  { icon: "star", label: "Wishlist" },
  { icon: "heart", label: "Management Progetti" },
  { icon: "chart", label: "Grafico Progressi" },
  { icon: "gear", label: "Impostazioni" },
];

export default function BottomNav({ active = "Home", onSelect }) {
  return (
    <footer className="bottomnav" aria-label="Navigazione">
      {ITEMS.map(({ icon, label }) => {
        const Icon = icons[icon];
        const isActive = label === active;
        return (
          <button
            key={label}
            type="button"
            className={"nav-item" + (isActive ? " active" : "")}
            aria-current={isActive ? "page" : undefined}
            onClick={onSelect ? () => onSelect(label) : undefined}
          >
            <Icon />
            <span>{label}</span>
          </button>
        );
      })}
    </footer>
  );
}
