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
