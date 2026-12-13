import { IconLock, icons } from "./icons";
import { stepColor } from "./nodeColors";

/*
 * NODO DEL PERCORSO — il cerchio con l'icona e il contatore.
 *
 * Classi dei bottoni (convenzione studio-teoria / studio-pratica):
 *   teoria    → blu    → classe "studio-teoria"   (doppio cerchio, icona libro)
 *   esercizio → rosso  → classe "studio-pratica"  (martello)
 *
 * Colore a step PERSONALIZZATO: ogni nodo ha il suo numero di step
 * (max, scelto con −/+ quando il bottone viene aggiunto). Il colore
 * del passo progress (0…max) viene interpolato in JS (nodeColors.js):
 *   teoria:    blu → verde
 *   esercizio: rosso → arancio → giallo → verde
 * I colori vanno nel bottone come variabili CSS inline
 * (--node-c bordo, --node-d ombra 3D, --node-t icona), così le regole
 * ".node" e il meccanismo "premi 3D" dello stylesheet restano validi.
 *
 * icon:  chiave in icons.jsx (book, hammer, key…)
 * style: spostamento laterale sulla curva sinusoidale (variabile --x)
 * pill:  testolina opzionale da accanto al nodo (es. "Switch!")
 * progress: step fatti (0…max) — guidano il colore e il contatore n/max
 * max:      step totali del nodo (colorazione finale = verde)
 * locked:   true se il capitolo non è ancora sbloccato → cerchio grigio
 *           con lucchetto e bottone disabilitato
 * onPress:  click sul bottone → apre il popup "Ho completato lo studio"
 */
export default function PathNode({ nodeKind, icon, pill, progress = 0, max = 3, locked = false, onPress, style }) {
  const Icon = locked ? IconLock : icons[icon] || icons.book;
  const isExercise = nodeKind === "esercizio";
  const shown = locked ? "🔒" : progress + "/" + max;
  const lvl = Math.min(progress, max);
  // colori del passo attuale; i nodi bloccati restano grigi (.locked)
  const col = stepColor(nodeKind, lvl, max);
  const colorVars = locked
    ? undefined
    : { "--node-c": col.c, "--node-d": col.d, "--node-t": col.d };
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
        style={colorVars}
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
