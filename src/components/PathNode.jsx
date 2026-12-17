import { stepColor } from "./nodeColors";

/*
 * NODO DEL PERCORSO — il disco caramella lucido del sentiero.
 *
 * Design "Candy Clay": nessun testo sul bottone. Gli step si leggono
 * dai LED in basso lungo il cerchio (R1): una lucina per ogni step che
 * si accende UNA ALLA VOLTA — il LED i-esimo è bianco quando lo step
 * i-esimo è completato, spento se non lo è; solo a livello completo
 * TUTTI i LED diventano verdi. Ogni LED si accende in progressione
 * al centro del proprio arco (vedi .leds in global.css).
 * Il tipo (teoria / esercizio) si legge dal colore: azzurro la teoria,
 * corallo l'esercizio. Il nodo bloccato e' argilla opaca e spenta.
 *
 * Colore a step PERSONALIZZATO: interpolato in JS (nodeColors.js)
 * e passato come variabili CSS inline (--node-c / --node-d / --node-l
 * / --node-sh), cosi' le regole ".node" e il trattamento neumorfico
 * dello stylesheet restano validi (invariati, come richiesto).
 *
 * Sopra il disco: il NOME dell'esercitazione (R2) — SOLO testo, nessun
 * contenitore, cliccabile per rinominarla; accanto al disco: il tondo
 * "annotazioni" (R3) che apre la card delle note (NotePopup) e resta
 * sulla STESSA ASCISSA X per tutti i bottoni: il margine sinistro del
 * tondo compensa la curva in CSS (vedi .node-notes in global.css). Il
 * nome di default è "esercitazione-<numero del bottone>"
 * (countExerciseIndex).
 *
 * style: spostamento laterale sulla curva sinusoidale (variabile --x)
 * pill:  testolina opzionale da accanto al nodo (residuo, non più usata)
 * progress: step fatti (0…max) — guidano colore e accensione dei LED
 * max:      step totali del nodo (colorazione finale = verde)
 * locked:   true se il capitolo non e' ancora sbloccato → bottone disabilitato
 * onPress:  click sul bottone → apre il popup "Ho completato lo studio"
 */
export default function PathNode({
  nodeKind,
  pill,
  progress = 0,
  max = 3,
  locked = false,
  onPress,
  style,
  exerciseNum = 1,
  name,
  onRename,
  onNotes,
  hasNotes = false,
}) {
  const isExercise = nodeKind === "esercizio";
  const lvl = Math.min(progress, max);
  const done = lvl >= max;
  // colori del passo attuale; i nodi bloccati restano grigi (.locked)
  const col = stepColor(nodeKind, lvl, max);
  const colorVars = locked
    ? undefined
    : { "--node-c": col.c, "--node-d": col.d, "--node-l": col.l, "--node-sh": col.sh };
  // nome mostrato: quello salvato, o il default "esercitazione-<n>"
  const displayName = name || "esercitazione-" + exerciseNum;
  const kindLabel = isExercise ? "Bottone esercizio" : "Bottone teoria";
  // R1: ogni LED è SPENTO finché il rispettivo step non è completato:
  // il LED i-esimo è BIANCO se lo step i-esimo è fatto (progress > i),
  // VERDE solo quando il nodo è completo (tutti gli step fatti).
  // I LED stanno in basso lungo il cerchio del bottone, distribuiti su
  // un arco e traslati del raggio dal centro: in CSS con rotate(θ)
  // translateY(+r) il punto cade in basso ruotando di -θ (ruotare
  // l'asse, non il punto) → arco da -60° (basso-sinistra) a +60°
  // (basso-destra). La mezza larghezza del LED è compensata dal
  // translate -50%/-50% così il centro di ogni lucina cade sul cerchio;
  // --led-r è il raggio di posizionamento: raggio del bottone meno meta'
  // LED e meta' bordo, meno ~3px di stacco dal bordo: le lucine sono
  // leggermente RIENTRANTI, quindi restano DENTRO al bottone
  const ledStyle = (i) => {
    // gli angoli si concentrano sul CENTRO dell'arco: il LED i-esimo
    // dista ceil(i/2)*30° dal centro, alternando sinistra e destra
    // (2i pari → sinistra, dispari → destra): 1° al centro, 2° a destra,
    // 3° a sinistra, 4° ancora più a destra... così ogni step si accende
    // a progressione dal centro verso l'esterno. In CSS con rotate(θ)
    // translateY(+r) il punto cade in basso ruotando di -θ (ruotare
    // l'asse, non il punto)
    const STEP_ANG = 30; // ogni LED si sposta di STEP_ANG dal precedente
    // clamp a ±60°: con molti step i LED restano nell'arco in basso e non
    // scivolano sui lati del disco
    const raw = (i % 2 === 0 ? -1 : 1) * Math.ceil(i / 2) * STEP_ANG;
    const angle = i === 0 ? 0 : Math.max(-60, Math.min(60, raw));
    return {
      "--led-ang": angle + "deg",
      "--led-r": "calc(var(--node-size, 78px) / 2 - 8px)",
      translate: "-50% -50%",
      transform: "rotate(var(--led-ang)) translateY(var(--led-r))",
    };
  };
  return (
    <div className="node-row" style={style}>
      <div className="node-col">
        <div className="node-line">
          {/* R2: nome sopra il bottone — solo testo (nessun contenitore),
              cliccabile per rinominare. Ancorato al disco (primo figlio
              di .node-line): centrato sul disco, sopra di esso. */}
          <button
            type="button"
            className="node-name"
            title="Clicca per rinominare"
            aria-label={"Rinomina " + displayName}
            disabled={locked}
            onClick={onRename}
          >
            {displayName}
          </button>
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
                : kindLabel + " " + displayName + ", " + lvl + " di " + max + " step completati"
            }
            onClick={onPress}
          >
            {/* R1: LED molto piccoli in basso lungo il cerchio: si
                accendono UNO ALLA VOLTA con gli step (bianchi), verdi
                solo quando il nodo è completo */}
            {!locked && (
              <span className="leds" aria-hidden="true">
                {Array.from({ length: max }, (_, i) => (
                  <span
                    key={i}
                    className={"led" + (done ? " on done" : i < lvl ? " on white" : "")}
                    style={ledStyle(i)}
                  />
                ))}
              </span>
            )}
          </button>
          {/* R3: pulsante "annotazioni" — stile identico; il margine
              sinistro CSS compensa la curva, così il tondo resta sulla
              stessa ascissa X per tutti i bottoni. "has-notes": il tondo
              brilla di luce gialla quando il nodo ha note salvate. */}
          <button
            type="button"
            className={"node-notes" + (hasNotes ? " has-notes" : "")}
            aria-label={"Annotazioni di " + displayName}
            title="Annotazioni"
            disabled={locked}
            onClick={onNotes}
          >
            {/* icona: foglio con piega + righe di scrittura */}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
              <path d="M14 3v5h5" />
              <path d="M9 13h6M9 17h4" />
            </svg>
          </button>
        </div>
      </div>
      {!locked && isExercise && pill && <span className="pill">{pill}</span>}
    </div>
  );
}
