/* ============================================================
   SCHEDA "TEST" — il programma demo del seed: il numero e la
   diversita' di elementi (teoria 1 step, esercizi 3 step,
   capitoli da 2-3 nodi, topics, cfu) permettono di provare
   tutte le informazioni dell'app: step dei nodi, sblocco dei
   capitoli, progressi, questionario di autovalutazione,
   premio long-term, riscatti short-term, note e rinominii.
   ============================================================ */

export const TEST_PROGRAM = [
  {
    id: "t-c1",
    num: 1,
    name: "Le basi",
    cfu: null,
    nodes: [
      { id: "t-n1", nodeKind: "teoria", steps: 1 },
      { id: "t-n2", nodeKind: "esercizio", steps: 3 },
      { id: "t-n3", nodeKind: "esercizio", steps: 3 },
    ],
    topics: [
      { id: "t-top-1", text: "Primi concetti", status: "todo" },
      { id: "t-top-2", text: "Primi esercizi guidati", status: "todo" },
    ],
  },
  {
    id: "t-c2",
    num: 2,
    name: "Livello intermedio",
    cfu: null,
    nodes: [
      { id: "t-n4", nodeKind: "teoria", steps: 1 },
      { id: "t-n5", nodeKind: "esercizio", steps: 3 },
    ],
    topics: [
      { id: "t-top-3", text: "Metodi di studio", status: "todo" },
    ],
  },
  {
    id: "t-c3",
    num: 3,
    name: "Sfida finale",
    cfu: 2,
    nodes: [
      { id: "t-n6", nodeKind: "esercizio", steps: 3 },
      { id: "t-n7", nodeKind: "teoria", steps: 1 },
      { id: "t-n8", nodeKind: "esercizio", steps: 3 },
    ],
    topics: [
      { id: "t-top-4", text: "Verifica completa", status: "todo" },
    ],
  },
];
