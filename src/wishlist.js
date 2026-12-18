/* ============================================================
   WISHLIST — logica pura (nessun React qui)

   L'utente crea OBBIETTIVI personali e li associa (opzionale)
   a uno o più corsi della piattaforma. Due nature:

     • LONG-TERM ("ricompensa"): premio finale. Massimo UNO
       per corso. Si sblocca SOLO al completamento dell'intero
       corso associato (tutti i nodi a livello max). Al click
       su "Ricompensa" si apre il popup del premio; dopo il
       riscatto resta in memoria in sola lettura (rilogibile).

     • SHORT-TERM: micro-premio. Si sblocca a ogni lezione
       (= bottone/nodo del percorso) completata al 100% degli
       step. Il bottone diventa verde e si clicca per riscattare;
       poi resta in sola lettura (rilogibile). Più riscatti
       possibili: uno per lezione.

   Se un corso non ha goal short-term, nella wishlist è visibile
   il premio di default (solo informativo, non interattivo).

   I goal NON richiedono un corso per essere creati: se il corso
   viene eliminato il goal resta in memoria SENZA il flag di
   associazione (corso rimosso). I goal riscattati non si
   cancellano mai.

   STATO del goal (derivato, calcolato da levels — non duplicato):
     "locked"     → condizioni non ancora soddisfatte
     "unlockable" → c'è qualcosa da riscattare (bottone verde)
     "redeemed"   → riscattato (toccando si rilegge in sola lettura)

   FORMA dei dati (campo "wishlist" del file .json):
     goal   = { id, text, type: "long"|"short", courseIds: string[],
                redeemedLessons: string[] }   // solo short: id nodi riscattati
     redeemedAt viene salvato DENTRO il goal al primo riscatto.
   ============================================================ */

// premio proposto quando un corso non ha goal short-term:
// visibile nella wishlist ma NON interattivo
export const DEFAULT_SHORT_REWARD = "Lavora su una app a tua scelta!";

export const GOAL_TYPES = ["long", "short"];

let seed = Date.now();
export const nextGoalId = () => "goal-" + ++seed;

// normalizza un goal salvato (file vecchi/corrotti): niente mai
export const cleanGoal = (g) =>
  g && typeof g === "object" && typeof g.id === "string"
    ? {
        id: g.id,
        text: typeof g.text === "string" ? g.text : "",
        type: g.type === "long" ? "long" : "short",
        courseIds: Array.isArray(g.courseIds) ? g.courseIds.filter((x) => typeof x === "string") : [],
        redeemedLessons:
          g.type === "short" && Array.isArray(g.redeemedLessons)
            ? g.redeemedLessons.filter((x) => typeof x === "string")
            : [],
        redeemedAt: typeof g.redeemedAt === "string" ? g.redeemedAt : null,
      }
    : null;

// id dei bottoni-lezione di un corso (tutti i nodi, in ordine di sentiero)
export const courseNodeIds = (chapters) =>
  (chapters || []).flatMap((c) => (c.nodes || []).map((n) => n.id));

// il corso è completato? (tutti i nodi a livello max)
export const isCourseCompleted = (chapters, levels) => {
  const nodes = (chapters || []).flatMap((c) => c.nodes || []);
  return nodes.length > 0 && nodes.every((n) => (levels[n.id] || 0) >= nMaxOf(n));
};

// numero di step massimi del nodo: replica locale di nodeMax
// (evita l'import dal componente per tenere wishlist.js pura).
// teoria = 1, esercizio = 3, oppure node.steps personalizzato.
export const nMaxOf = (node) => {
  if (typeof node.steps === "number" && node.steps > 0) return node.steps;
  return node.nodeKind === "teoria" ? 1 : 3;
};

// id dei nodi di un corso COMPLETATI al 100% (per lo short-term)
export const completedNodeIds = (chapters, levels) =>
  (chapters || []).flatMap((c) =>
    (c.nodes || [])
      .filter((n) => (levels[n.id] || 0) >= nMaxOf(n))
      .map((n) => n.id)
  );

// stato del goal: derivato dalle condizioni di sblocco.
// Un long-term è sbloccato se il corso associato è completo;
// uno short-term ha sempre un'apertura finché ci sono lezioni
// completate non ancora riscattate per lui.
export function goalState(goal, programs, levels) {
  if (goal.type === "long") {
    const done = goal.courseIds.some(
      (name) => isCourseCompleted(programs[name], levels)
    );
    if (goal.redeemedAt) return "redeemed";
    return done ? "unlockable" : "locked";
  }
  // short: c'è almeno una lezione completata non ancora riscattata
  // tra i corsi associati? (senza corsi associati: mai sbloccabile)
  const done = goal.courseIds.some((name) =>
    completedNodeIds(programs[name], levels).some((id) => !goal.redeemedLessons.includes(id))
  );
  if (done) return "unlockable";
  return goal.redeemedAt ? "redeemed" : "locked";
}

// il goal short-term può essere riscattato ORA?
export const canRedeemShort = (goal, programs, levels) =>
  goal.type === "short" && goalState(goal, programs, levels) === "unlockable";

// il long-term può essere riscattato ORA?
export const canRedeemLong = (goal, programs, levels) =>
  goal.type === "long" && goalState(goal, programs, levels) === "unlockable";

// id dei corsi a cui è associato un goal ma che NON esistono più
// (goal "orfano": resta in lista senza il flag dell'associazione)
export const orphanCourses = (goal, courseNames) =>
  goal.courseIds.filter((name) => !courseNames.includes(name));

// il corso ha già un long-term associato? (max 1 per corso)
export const courseHasLongTerm = (courseName, goals) =>
  goals.some((g) => g.type === "long" && g.courseIds.includes(courseName));

// raggruppa i goal per sezione, in due liste separate:
// long-term e short-term (ordenate per id di creazione)
export function splitGoals(goals) {
  const long = goals.filter((g) => g.type === "long");
  const short = goals.filter((g) => g.type === "short");
  return { long, short };
}

// corsi che possono ricevere un NUOVO long-term: quelli senza premio
export const longTermFreeCourses = (courseNames, goals) =>
  courseNames.filter((name) => !courseHasLongTerm(name, goals));
