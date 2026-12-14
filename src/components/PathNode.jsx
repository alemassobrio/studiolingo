import { stepColor } from "./nodeColors";

/*
 * NODO DEL PERCORSO — il disco caramella lucido del sentiero.
 *
 * Design "Candy Clay": nessun simbolo e nessuna icona sul bottone.
 * Il contatore degli step vive DENTRO il disco (es. "1/3"), il tipo
 * (teoria / esercizio) si legge dal colore: azzurro la teoria,
 * corallo l'esercizio. Il nodo bloccato e' argilla opaca e vuota.
 *
 * Colore a step PERSONALIZZATO: interpolato in JS (nodeColors.js)
 * e passato come variabili CSS inline (--node-c / --node-d / --node-l
 * / --node-sh), cosi' le regole ".node" e il trattamento neumorfico
 * dello stylesheet restano validi.
 *
 * style: spostamento laterale sulla curva sinusoidale (variabile --x)
 * pill:  testolina opzionale da accanto al nodo (es. "Switch!")
 * progress: step fatti (0…max) — guidano il colore e il contatore
 * max:      step totali del nodo (colorazione finale = verde)
 * locked:   true se il capitolo non e' ancora sbloccato → bottone disabilitato
 * onPress:  click sul bottone → apre il popup "Ho completato lo studio"
 */
export default function PathNode({ nodeKind, pill, progress = 0, max = 3, locked = false, onPress, style }) {
  const isExercise = nodeKind === "esercizio";
  const shown = progress + "/" + max;
  const lvl = Math.min(progress, max);
  // colori del passo attuale; i nodi bloccati restano grigi (.locked)
  const col = stepColor(nodeKind, lvl, max);
  const colorVars = locked
    ? undefined
    : { "--node-c": col.c, "--node-d": col.d, "--node-l": col.l, "--node-sh": col.sh };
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
        aria-label={
          locked
            ? "Bloccato"
            : (isExercise ? "Bottone esercizio" : "Bottone teoria") + ", " + shown
        }
        onClick={onPress}
      >
        {locked ? null : shown}
      </button>
      {!locked && isExercise && pill && <span className="pill">{pill}</span>}
    </div>
  );
}
