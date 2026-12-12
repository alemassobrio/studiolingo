import { IconLock, icons } from "./icons";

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
 * icon:  chiave in icons.jsx (book, hammer, key…)
 * style: spostamento laterale sulla curva sinusoidale (variabile --x)
 * pill:  testolina opzionale da accanto al nodo (es. "Switch!")
 * progress: tap fatti (0…max) — guida il colore e il contatore n/max
 * max:      tap necessari per il colore finale
 * locked:   true se il capitolo non è ancora sbloccato → cerchio grigio
 *           con lucchetto e bottone disabilitato
 * onPress:  click sul bottone → progredisce di un livello
 */
export default function PathNode({ nodeKind, icon, pill, progress = 0, max = 3, locked = false, onPress, style }) {
  const Icon = locked ? IconLock : icons[icon] || icons.book;
  const isExercise = nodeKind === "esercizio";
  const shown = locked ? "🔒" : progress + "/" + max;
  const lvl = Math.min(progress, max);
  return (
    <div className="node-row" style={style}>
      <button
        type="button"
        disabled={locked}
        className={
          "node " + nodeKind +
          (isExercise ? " studio-pratica" : " studio-teoria") +
          " lvl" + lvl +
          (locked ? " locked" : "")
        }
        aria-label={(locked ? "Bloccato" : isExercise ? "Bottone esercizio" : "Bottone teoria") + ", " + shown}
        onClick={onPress}
      >
        <Icon />
      </button>
      <span className="counter">{shown}</span>
      {pill && <span className="pill">{pill}</span>}
    </div>
  );
}
