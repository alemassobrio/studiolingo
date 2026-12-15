/* ============================================================
   OBIETTIVI DI APPRENDIMENTO — logica pura (nessun React qui)

   Ogni corso può avere una lista di ARGOMENTI, organizzata in
   sezioni. Gli argomenti vivono dentro i capitoli del corso
   (campo opzionale "topics" di ogni capitolo):

     chapter = { id, num, name, nodes[], topics?: Topic[] }
     Topic   = { id: "top-N", text: stringa, status: Stato }

   STATI dell'autovalutazione (il "questionario"):
     "todo"     → blu, non ancora affrontato
     "review"   → giallo, visto ma da rivedere
     "mastered" → verde, capito/padroneggiato
   Un topic senza "status" (file vecchi) vale come "todo".

   IMPORTAZIONE JSON — il parser è TOLLERANTE e accetta:
     • una stringa JSON (il programma intero in un blocco di testo,
       come il file AnalisiII.json dell'utente);
     • un array di stringhe (una per sezione);
     • un oggetto con un campo array ("argomenti", "sections",
       "objectives", ...) o un campo testo ("testo", "text", ...);
     • anche testo semplice non-JSON (fallback: tutto il file
       viene trattato come testo).
   Le SEZIONI si riconoscono dai marcatori "(Ncfu)" (es. "(2cfu)"):
   ogni blocco di testo seguito da un marcatore diventa una
   sezione con il suo numero di cfu. Gli ARGOMENTI dentro una
   sezione si separano con virgole, punti e a-capo.
   ============================================================ */

export const TOPIC_STATUSES = ["todo", "review", "mastered"];

export const STATUS_LABELS = {
  todo: "Non affrontato",
  review: "Da rivedere",
  mastered: "Padroneggiato",
};

// colori pastello coerenti con la palette dell'app (nodeColors.js)
export const STATUS_COLORS = {
  todo: "#A9C9E8",     // azzurro (come i nodi teoria)
  review: "#F0DFA4",   // giallo sabbia (come gli esercizio a meta')
  mastered: "#A8D8B8", // verde menta (come i nodi completati)
};

// stato di un topic: assente = "todo"
export const topicStatus = (topic) =>
  TOPIC_STATUSES.includes(topic && topic.status) ? topic.status : "todo";

// il ciclo della checkbox al click: non affrontato (blu) ->
// padroneggiato (verde) -> da rivedere (giallo) -> non affrontato...
const CYCLE = ["todo", "mastered", "review"];
export const nextStatus = (status) => {
  const i = CYCLE.indexOf(topicStatus({ status }));
  return CYCLE[(i + 1) % CYCLE.length];
};

// tutti i topic di un capitolo (array vuoto se assente)
export const chapterTopics = (chapter) =>
  Array.isArray(chapter && chapter.topics) ? chapter.topics : [];

// conteggio stati per una lista di capitoli: per il grafico a torta
export function countStatuses(chapters) {
  const out = { todo: 0, review: 0, mastered: 0 };
  for (const ch of chapters || [])
    for (const t of chapterTopics(ch)) out[topicStatus(t)]++;
  return out;
}

// ---------- parser del file .json degli obiettivi ----------

// marcatore di sezione: "(2cfu)" ma anche "(cfu)" puro e "( 2 cfu )".
// Il numero è OPZIONALE: senza, la sezione si crea comunque ma resta
// senza cfu (il gruppo 1 della regex vale undefined).
const CFU_MARKER = /\(\s*(\d+)?\s*cfu\s*\)/gi;

// estrae i BLOCCHI di testo dal valore JSON qualsiasi: stringa diretta,
// array di stringhe (ogni elemento = un blocco indipendente) o oggetto
// con campo noto. Ogni elemento dell'array resta un blocco a sé:
// così un elemento senza marcatore cfu non viene "assorbito" dal
// successivo e ogni stringa dell'array diventa la propria sezione.
function extractChunks(value) {
  if (typeof value === "string") return [value];
  if (Array.isArray(value)) return value.flatMap(extractChunks);
  if (value && typeof value === "object") {
    // raccoglie TUTTI i campi riconosciuti (non solo il primo) e li
    // unisce in ordine: così un file con "argomenti" + "sezioni"
    // produce entrambe le sezioni nel questionario
    const chunks = [];
    for (const key of ["argomenti", "sections", "sezioni", "objectives", "obiettivi", "programma"]) {
      if (value[key] != null) chunks.push(...extractChunks(value[key]));
    }
    if (chunks.length > 0) return chunks;
    const textParts = [];
    for (const key of ["testo", "text", "contenuto", "content", "body"]) {
      if (typeof value[key] === "string") textParts.push(value[key]);
    }
    if (textParts.length > 0) return [textParts.join("\n")];
  }
  throw new Error("formato non riconosciuto");
}

// divide il testo di una sezione in singoli argomenti:
// separatori = virgola, punto, punto e virgola, a-capo
function splitTopics(text) {
  return text
    .split(/[,;\n]+|\.(?=\s|$)/)
    .map((s) => s.replace(/\s+/g, " ").replace(/^[\s.\-•]+|[\s.]+$/g, "").trim())
    .filter((s) => s.length > 1);
}

// nome della sezione: primo argomento, tronco se lungo
function sectionName(topics, index) {
  const first = topics[0] || "";
  const base = first.length > 44 ? first.slice(0, 44).trimEnd() + "…" : first;
  return base || "Sezione " + (index + 1);
}

/* Parses the content of an objectives file (string).
   Returns { sections: [{ name, cfu, topics: [string] }] }
   Throws Error with a human-readable message if empty/invalid. */
export function parseObjectivesText(raw) {
  let chunks;
  try {
    const data = JSON.parse(raw);
    chunks = extractChunks(data);
  } catch {
    // non e' JSON valido: trato il contenuto come testo semplice
    chunks = [String(raw)];
  }

  //ogni blocco viene diviso a sua volta nei marcatori "(Ncfu)":
  //ogni blocco-tratto da un marcatore = una sezione
  const sections = [];
  for (const chunk of chunks) {
    if (!chunk || !chunk.trim()) continue;
    const marker = new RegExp(CFU_MARKER.source, "gi");
    let lastIndex = 0;
    let m;
    while ((m = marker.exec(chunk)) !== null) {
      const body = chunk.slice(lastIndex, m.index);
      lastIndex = marker.lastIndex;
      const topics = splitTopics(body);
      if (topics.length === 0) continue;
      // "(cfu)" senza numero: la sezione si crea comunque, cfu assente
      sections.push({ name: sectionName(topics, sections.length), cfu: m[1] ? +m[1] : null, topics });
    }
    //resto del blocco senza marcatore cfu: anch'esso una sezione
    const tail = splitTopics(chunk.slice(lastIndex));
    if (tail.length > 0) sections.push({ name: sectionName(tail, sections.length), cfu: null, topics: tail });
  }

  if (sections.length === 0) throw new Error("Nessun argomento trovato nel file.");
  return { sections };
}

// ---------- costruzione dei capitoli dagli oggetti parse ----------

let idSeed = Date.now();
export const nextTopicId = () => "top-" + ++idSeed;
export const nextChapterId = () => "cap-new-" + ++idSeed;
export const nextSectionId = () => "sec-new-" + ++idSeed;

/* Converte le sezioni del parser in capitoli da aggiungere al corso:
   ogni sezione diventa un capitolo con i propri topics (stato "todo").
   startingNum = da quale numero cominciare (capitoli esistenti + 1). */
export function sectionsToChapters(sections, startingNum = 1) {
  return sections.map((sec, i) => ({
    id: nextChapterId(),
    num: startingNum + i,
    name: sec.name,
    cfu: sec.cfu,
    nodes: [],
    topics: sec.topics.map((text) => ({ id: nextTopicId(), text, status: "todo" })),
  }));
}

/* Import "senza capitoli": conserva le sezioni dell'anteprima a
   LIVELLO DI CORSO (campo "objectives" del corso), senza toccare
   i capitoli: gli argomenti vivono solo nel questionario. */
export function sectionsToStored(sections) {
  return sections.map((sec) => ({
    id: nextSectionId(),
    name: sec.name,
    cfu: sec.cfu,
    topics: sec.topics.map((text) => ({ id: nextTopicId(), text, status: "todo" })),
  }));
}

/* Costruisce i GRUPPI del questionario di autovalutazione:
   una sezione per ogni blocco cfu (capitolo con topics o sezione
   obiettivi "senza capitoli"). Ordine richiesto:
     1. in alto i capitoli FUTURI (ci > currentIndex), ognuno con
        la scritta "Nei prossimi capitoli";
     2. poi il capitolo corrente;
     3. in fondo i capitoli PRECEDENTI.
   Gli argomenti spuntati restano nella loro sezione.
   Le sezioni "objectives" (capitoli non ancora creati) valgono
   come future se il corso ha almeno un capitolo. */
export function buildQuestionnaireGroups(chapters, objSections, currentIndex = -1) {
  const groups = [];
  (chapters || []).forEach((ch, ci) => {
    const topics = chapterTopics(ch);
    if (topics.length === 0) return;
    groups.push({
      key: "ch-" + ch.id,
      source: "chapter",
      refId: ch.id,
      title: "Cap. " + ch.num + " · " + ch.name,
      cfu: ch.cfu || null,
      topics,
      future: currentIndex >= 0 && ci > currentIndex,
      current: ci === currentIndex,
    });
  });
  (objSections || []).forEach((sec) => {
    const topics = Array.isArray(sec.topics) ? sec.topics : [];
    if (topics.length === 0) return;
    groups.push({
      key: "obj-" + sec.id,
      source: "objectives",
      refId: sec.id,
      title: sec.name,
      cfu: sec.cfu || null,
      topics,
      future: currentIndex >= 0, // capitoli non ancora creati = in arrivo
      current: false,
    });
  });
  const rank = (g) => (g.future ? 0 : g.current ? 1 : 2);
  return groups
    .map((g, i) => ({ g, i }))
    .sort((a, b) => rank(a.g) - rank(b.g) || a.i - b.i)
    .map((x) => x.g);
}
