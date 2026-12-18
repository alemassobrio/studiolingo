/* ============================================================
   SEED — la versione di default dell'app: al PRIMO avvio
   (localStorage vuoto) e come base di "Ripristina schede Test".
   I contenuti vengono dai file JSON del progetto:
   - AnalisiII.json → corso "Analisi" (4 capitoli, cfu 1/2/3/2)
   - chimica.json    → corso "Chimica" (14 capitoli, topics)
   entrambi passati dal parser degli obiettivi (objectives.js):
   il seed e' quindi fedele a come l'app importerebbe gli stessi
   file a mano. Il corso "Test" usa il programma demo completo
   (TEST_PROGRAM, in testProgramSource.js): nodi teoria (1 step)
   ed esercizi (3 step), capitoli da 2-3 nodi, topics e un
   capitolo con cfu — ogni meccanica dell'app e' attivabile
   fin da subito.
   I livelli iniziali fanno vedere subito progressi reali
   (t-n1 completato, t-n2 a meta').
   NON tocca mai i dati gia' salvati: appena l'app scrive in
   localStorage, da li' in avanti vale solo quello.
   ============================================================ */

import { parseObjectivesText, sectionsToChapters } from "./objectives";
import { ANALISI_RAW, CHIMICA_RAW } from "./rawFiles";
import { TEST_PROGRAM } from "./testProgramSource";

export { TEST_PROGRAM };

// id deterministici (stessi a ogni avvio): i capitoli/argomenti del
// seed non collidono con gli id "new-*"/"top-*" generati a runtime
let sid = 0;
const nextId = (prefix) => prefix + "-" + ++sid;

// i capitoli dei corsi "Analisi" e "Chimica" nascono dai due file:
// ogni blocco "(Ncfu)" diventa un capitolo col suo questionario.
// Qui le sezioni si costruiscono a mano (stessa logica del parser)
// per avere id stabili invece di quelli generati a runtime.
function chaptersFromRaw(raw) {
  const { sections } = parseObjectivesText(raw);
  return sections.map((sec, i) => ({
    id: nextId("cap"),
    num: i + 1,
    name: sec.name,
    cfu: sec.cfu,
    nodes: [],
    topics: sec.topics.map((text) => ({ id: nextId("top"), text, status: "todo" })),
  }));
}

export const SEED_PROGRAMS = {
  Test: structuredClone(TEST_PROGRAM),
  Analisi: chaptersFromRaw(ANALISI_RAW),
  Chimica: chaptersFromRaw(CHIMICA_RAW),
};

// livelli iniziali del demo: un nodo teoria completo e uno
// esercizio a meta', per mostrare subito il sentiero "vivo"
export const SEED_LEVELS = { "t-n1": 1, "t-n2": 2 };

export const SEED_ACTIVE_TAB = "Test";

/* ============================================================
   WISHLIST DEL SEED — obiettivi di esempio per provare l'app.
   "Ripristina schede Test" li installa nella wishlist, per
   lasciare attivabili tutte le meccaniche della sezione:

     1. long · Test          → premio riscattato (sola lettura)
     2. short · Test         → riscatti disponibili ORA
                               (il livello iniziale completa t-n1)
     3. short · Test         → già riscattato per t-n1, ma resta
                               un'apertura (stato "misto")
     4. long · Test + Chimica→ premio ancora BLOCCATO
     5. short · senza corso  → orfano: nessun corso associato

   Gli id sono stabili ("wl-g1"…): ripristinando due volte non si
   duplicano, e collidono con gli id runtime ("goal-<n>") solo se
   il seed stesso li avesse generati.
   NB: l'id del premio long-term di Test è ciò che attiva il
   bottone "Ricompensa" del sentiero di Test.
   ============================================================ */

const seedGoals = (list) => structuredClone(list);

export const SEED_WISHLIST = [
  {
    id: "wl-g1",
    text: "Una settimana in spiaggia",
    type: "long",
    courseIds: ["Test"],
    redeemedLessons: [],
    redeemedAt: "2026-01-12T09:30:00.000Z",
  },
  {
    id: "wl-g2",
    text: "Un Caffè al Bar dell'angolo",
    type: "short",
    courseIds: ["Test"],
    redeemedLessons: [],
    redeemedAt: null,
  },
  {
    id: "wl-g3",
    text: "Una partita a calcetto",
    type: "short",
    courseIds: ["Test"],
    redeemedLessons: ["t-n1"],
    redeemedAt: "2026-02-03T18:00:00.000Z",
  },
  {
    id: "wl-g4",
    text: "Il corso di chitarra che sognavi",
    type: "long",
    courseIds: ["Test", "Chimica"],
    redeemedLessons: [],
    redeemedAt: null,
  },
  {
    id: "wl-g5",
    text: "Una sera libre senza impegno",
    type: "short",
    courseIds: [],
    redeemedLessons: [],
    redeemedAt: null,
  },
];

// la wishlist del seed, pronta all'uso (clonata: i goal dell'app
// vengono modificati in-place dai riscatti)
export const seedWishlistGoals = () => seedGoals(SEED_WISHLIST);
