import { icons } from "./icons";

/*
 * BOTTOM NAV — le 5 voci del disegno:
 * Home · Wishlist · Management Progetti · Grafico Progressi · Impostazioni.
 * (Solo interfaccia: Home è attiva, il click non fa ancora nulla.)
 */
const ITEMS = [
  { icon: "house", label: "Home", active: true },
  { icon: "star", label: "Wishlist" },
  { icon: "heart", label: "Management Progetti" },
  { icon: "chart", label: "Grafico Progressi" },
  { icon: "gear", label: "Impostazioni" },
];

export default function BottomNav() {
  return (
    <footer className="bottomnav" aria-label="Navigazione">
      {ITEMS.map(({ icon, label, active }) => {
        const Icon = icons[icon];
        return (
          <button
            key={label}
            type="button"
            className={"nav-item" + (active ? " active" : "")}
            aria-current={active ? "page" : undefined}
          >
            <Icon />
            <span>{label}</span>
          </button>
        );
      })}
    </footer>
  );
}
