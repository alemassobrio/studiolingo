/* ============================================================
   COLORI A STEP DEI BOTTONI DEL PERCORSO — versione NEUMORPHISM

   Ogni bottone ha un numero di step PERSONALIZZATO (node.steps,
   scelto con i bottoni +/− quando lo aggiungi). Il colore del
   disco viene interpolato in JS lungo la palette PASTELLO del
   tipo, consona alla superficie grigia #E0E0E0:
     • teoria:    azzurro pastello → verde pastello
     • esercizio: rosso pastello → pesca → giallo sabbia → verde
   Lo step 0 è il colore di partenza, lo step max è il verde.

   Per ogni step si calcolano QUATTRO valori:
     c  → colore base del disco
     d  → tono più scuro (lato "schiacciato" del gradiente al press)
     l  → tono schiarito (luce in alto a destra del gradiente 225deg)
     sh → rgba dell'ombra estrusa in basso a sinistra: SEMPRE
           NEUTRA (grigio del design system), come tutti gli altri
           bottoni dell'app — nessuna tinta sul colore del disco
   PathNode li passa come variabili CSS inline (--node-c, --node-d,
   --node-l, --node-sh) e lo stylesheet li applica mantenendo il
   trattamento neumorfico (gradiente + coppie di ombre).
   ============================================================ */

// palette PASTELLO del tipo teoria: azzurro cielo → verde menta
const TEORIA = [
  { c: "#A9C9E8", d: "#7FA6CE" }, // azzurro pastello (inizio)
  { c: "#A8D8B8", d: "#7CB694" }, // verde pastello (finito)
];

// palette PASTELLO del tipo esercizio: rosso → pesca → sabbia → verde
const ESERCIZIO = [
  { c: "#EFA9A6", d: "#D57F7C" }, // rosso pastello (inizio)
  { c: "#F5C6A8", d: "#DCA37F" }, // pesca
  { c: "#F0DFA4", d: "#D3BE7C" }, // giallo sabbia
  { c: "#A8D8B8", d: "#7CB694" }, // verde pastello (finito)
];

// tono chiaro per la luce del gradiente: mezcla il base col bianco
const LIGHTEN = (hex) => mix(hex, "#ffffff", 0.42);

// ombra estrusa NEUTRA: stesso grigio dei token dell'app
// (--neu-raised / --neu-btn-shadow), nessuna tinta sul colore del disco
function shadowOf() {
  return "rgba(103, 103, 103, 0.55)";
}

// step di partenza per tipo (i nodi senza "steps" usano questi)
export const DEFAULT_STEPS = { teoria: 1, esercizio: 3 };

// quanti step servono a completare un nodo (il suo "max")
export const nodeMax = (node) => node.steps || DEFAULT_STEPS[node.nodeKind] || 1;

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// mezcla due colori esadecimali per t (0 → a, 1 → b)
function mix(a, b, t) {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const m = ca.map((v, i) => Math.round(v + (cb[i] - v) * t));
  return "#" + m.map((v) => v.toString(16).padStart(2, "0")).join("");
}

/* Colore del passo p (0…max) di un bottone con max step totali:
   interpola lungo la palette pastello del tipo. Restituisce
   { c, d, l, sh }: base, scuro, chiaro (luce) e rgba ombra NEUTRA. */
export function stepColor(nodeKind, p, max) {
  const stops = nodeKind === "teoria" ? TEORIA : ESERCIZIO;
  const t = max <= 0 ? 1 : Math.min(1, Math.max(0, p / max));
  const pos = t * (stops.length - 1);
  const i = Math.min(Math.floor(pos), stops.length - 2);
  const f = pos - i;
  const c = mix(stops[i].c, stops[i + 1].c, f);
  const d = mix(stops[i].d, stops[i + 1].d, f);
  return { c, d, l: LIGHTEN(c), sh: shadowOf() };
}
