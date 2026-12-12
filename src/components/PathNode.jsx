import { icons } from "./icons";

/*
 * NODO DEL PERCORSO — il cerchio con l'icona e il contatore.
 *
 * nodeKind: "teoria" (doppio cerchio, blu) | "esercizio" (tratteggiato, arancio)
 * icon:     chiave in icons.jsx (book, hammer, key…)
 * counter:  testo del progressino (es. "0/1", "0/3")
 * side:     offset zig-zag ("left" | "right")
 * pill:     testolina opzionale da accanto al nodo (es. "Switch!")
 */
export default function PathNode({ nodeKind, icon, counter, side, pill }) {
  const Icon = icons[icon] || icons.book;
  return (
    <div className={"node-row off-" + side}>
      <button type="button" className={"node " + nodeKind} aria-label={nodeKind + " " + counter}>
        <Icon />
      </button>
      <span className="counter">{counter}</span>
      {pill && <span className="pill">{pill}</span>}
    </div>
  );
}
