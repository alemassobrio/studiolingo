import { icons } from "./icons";

/*
 * NODO DEL PERCORSO — il cerchio con l'icona e il contatore.
 *
 * Classi dei bottoni (convenzione studio-teoria / studio-pratica):
 *   teoria    → blu    → classe "studio-teoria"   (doppio cerchio, icona libro)
 *   esercizio → rosso  → classe "studio-pratica"  (martello)
 *
 * Colore a step (progress = tap completati, 0…max):
 *   esercizio: 0 = rosso → 1 = arancio → 2 = giallo → 3 = verde
 *   teoria:    0 = blu (colore attuale) → 1 = verde
 * Il livello è una classe CSS (.lvl0 … .lvl3): il colore del cerchio,
 * dell'ombra 3D e dell'icona cambia a ogni tap.
 *
 * icon:     chiave in icons.jsx (book, hammer, key…)
 * side:     offset zig-zag ("left" | "right")
 * pill:     testolina opzionale da accanto al nodo (es. "Switch!")
 * progress: tap fatti (0…max) — guida il colore e il contatore n/max
 * max:      tap necessari per il colore finale
 * onPress:  click sul bottone → progredisce di un livello
 */
export default function PathNode({ nodeKind, icon, side, pill, progress = 0, max = 3, onPress }) {
  const Icon = icons[icon] || icons.book;
  const isExercise = nodeKind === "esercizio";
  const shown = progress + "/" + max;
  const lvl = Math.min(progress, max);
  return (
    <div className={"node-row off-" + side}>
      <button
        type="button"
        className={
          "node " + nodeKind +
          (isExercise ? " studio-pratica" : " studio-teoria") +
          " lvl" + lvl
        }
        aria-label={(isExercise ? "Bottone esercizio" : "Bottone teoria") + ", " + shown}
        onClick={onPress}
      >
        <Icon />
      </button>
      <span className="counter">{shown}</span>
      {pill && <span className="pill">{pill}</span>}
    </div>
  );
}
