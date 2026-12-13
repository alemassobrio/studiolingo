/* ============================================================
   COLORI A STEP DEI BOTTONI DEL PERCORSO

   Ogni bottone ha un numero di step PERSONALIZZATO (node.steps,
   scelto con i bottoni +/− quando lo aggiungi). Il colore del
   cerchio viene interpolato in JS lungo la palette del tipo:
     • teoria:    blu → verde
     • esercizio: rosso → arancio → giallo → verde
   Lo step 0 è il colore di partenza, lo step max è il verde.

   PathNode usa questi colori come variabili CSS inline
   (--node-c bordo, --node-d ombra 3D, --node-t icona), così il
   meccanismo "premi 3D" dello stylesheet continua a funzionare.
   ============================================================ */

// palette del tipo teoria: dal blu di partenza al verde di arrivo
const TEORIA = [
  { c: "#1cb0f6", d: "#1899d6" }, // blu  (inizio)
  { c: "#58cc02", d: "#46a302" }, // verde (finito)
];

// palette del tipo esercizio: rosso → arancio → giallo → verde
const ESERCIZIO = [
  { c: "#ff4b4b", d: "#d63636" }, // rosso
  { c: "#ff9600", d: "#cc7800" }, // arancio
  { c: "#ffc800", d: "#cc9f00" }, // giallo
  { c: "#58cc02", d: "#46a302" }, // verde (finito)
];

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
   interpola lungo la palette del tipo. Restituisce { c, d }
   (c = bordo/icona, d = ombra 3D / tinta scura). */
export function stepColor(nodeKind, p, max) {
  const stops = nodeKind === "teoria" ? TEORIA : ESERCIZIO;
  const t = max <= 0 ? 1 : Math.min(1, Math.max(0, p / max));
  const pos = t * (stops.length - 1);
  const i = Math.min(Math.floor(pos), stops.length - 2);
  const f = pos - i;
  return {
    c: mix(stops[i].c, stops[i + 1].c, f),
    d: mix(stops[i].d, stops[i + 1].d, f),
  };
}
