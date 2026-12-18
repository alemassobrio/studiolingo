import { useEffect, useMemo, useRef, useState } from "react";
import Modal from "./Modal";
import { nodeMax, stepColor } from "./nodeColors";
import TopicChecklist from "./TopicChecklist";
import {
  parseObjectivesText,
  sectionsToChapters,
  sectionsToStored,
  nextTopicId,
  chapterTopics,
} from "../objectives";

// numero massimo di step per una lezione: UNICO limite dell'app,
// usato sia dal form "aggiungi lezione" sia dallo stepper −/+
const MAX_STEPS = 10;

/*
 * GESTIONE CORSO (card modale) — apre il corso come overlay invece che
 * come navigazione full-page. Dentro la card:
 *   • rinomina il corso (input inline, Enter salva, nome unico);
 *   • barra di progresso (x/y step, colorata);
 *   • CRUD completo dei CAPITOLI: aggiungi, rinomina, riordina
 *     (trascinando la maniglia ⠿), elimina (conferma a due stadi);
 *   • CRUD completo delle LEZIONI dentro ogni capitolo: aggiungi
 *     (teoria/esercizio + numero di step con anteprima dei colori),
 *     modifica la frammentazione
 *     (−/+ step a destra della card), completa/annulla il completamento,
 *     elimina, e riordina TRASCINANDO la maniglia ⠿;
 *   • PANNELLO OBIETTIVI: importa il file .json degli obiettivi del
 *     corso (una sezione per blocco "(Ncfu)") e gestisci a mano gli
 *     ARGOMENTI del questionario di autovalutazione di ogni capitolo
 *     (aggiungi/elimina/cambia stato);
 *   • CTA "Vai al percorso" (chiude la modale e naviga alla Home);
 *   • "Elimina corso" con conferma a due stadi.
 *
 * I progressi restano agganciati agli ID dei nodi (come in App.jsx),
 * quindi i capitoli già sbloccati restano sbloccati quando si annulla
 * un completamento: lo stato di gioco non si blocca mai all'indietro.
 * I numeri dei capitoli (num) vengono RIESSPOSATI dopo ogni riordino
 * o eliminazione, così l'etichetta "Cap. N · nome" resta coerente.
 *
 * Props:
 *   courseName:   stringa — nome del corso gestito
 *   chapters:     array di capitoli { id, num, name, nodes[] }
 *   levels:       { idNodo: stepFat }
 *   objSections:  sezioni obiettivi "senza capitoli" del corso
 *                 [{ id, name, cfu, topics[] }] (import senza capitoli)
 *   onSaveSections(updater)  updater(prevSections) => newSections
 *   takenNames:   tutti i nomi corso esistenti (per validazione rinomina)
 *   onRenameCourse(oldName, newName)
 *   onSetChapters(updater)      updater(prevChapters) => newChapters
 *   onSetNodeLevel(nodeId, level|null)   null = rimuove il progresso
 *   onDeleteCourse(name)
 *   onGoToPath()                chiude la modale e apre il sentiero
 *   onClose()
 *   onToast(title, text)
 */

/* id compatibili con la convalida di App.jsx (/^cap-new-(\d+)$/);
   il seme parte dall'alto (Date.now()) per non collisionare con id piccoli */
let idSeed = Date.now();
const nextChapterId = () => "cap-new-" + ++idSeed;
const nextNodeId = () => "new-" + ++idSeed;

/* ---------- import .json degli obiettivi ----------
   Legge il file scelto, lo passa al parser tollerante di
   objectives.js e mostra l'anteprima: l'import si applica solo
   dopo la scelta dell'utente (sostituisci o accoda). */

const chapterProgress = (chapter, levels) => {
  let done = 0;
  let total = 0;
  for (const n of chapter.nodes) {
    total += nodeMax(n);
    done += Math.min(levels[n.id] || 0, nodeMax(n));
  }
  return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
};

/* riassegna num = posizione + 1 a ogni capitolo */
const renumber = (list) => list.map((c, i) => ({ ...c, num: i + 1 }));

/* barra di conferma a due stadi per le azioni distruttive.
   DEFINITA FUORI dal componente: se fosse inside verrebbe remontata
   a ogni render e perderebbe il focus sui suoi bottoni. */
function ConfirmBar({ message, onYes, onNo }) {
  return (
    <div className="cm-confirm" role="alert">
      <span>{message}</span>
      <button type="button" className="cm-btn danger" onClick={onYes}>Sì, elimina</button>
      <button type="button" className="cm-btn" onClick={onNo}>Annulla</button>
    </div>
  );
}

export default function CourseManageModal({
  courseName,
  chapters,
  levels,
  objSections = [],
  onSaveSections,
  takenNames,
  onRenameCourse,
  onSetChapters,
  onSetNodeLevel,
  onDeleteCourse,
  onGoToPath,
  onClose,
  onToast,
}) {
  // --- stato locale della card -----------------------------------------
  const [courseRenaming, setCourseRenaming] = useState(false);
  const [courseNameDraft, setCourseNameDraft] = useState(courseName);
  const [expanded, setExpanded] = useState(() => ({ [chapters[0]?.id]: true }));
  const [chapterRenaming, setChapterRenaming] = useState(null); // { id, value }
  const [addingTo, setAddingTo] = useState(null); // chapterId con form "aggiungi lezione" aperto
  const [newKind, setNewKind] = useState("teoria");
  const [newSteps, setNewSteps] = useState(1);
  const [newName, setNewName] = useState(""); // nome opzionale della lezione
  const [confirming, setConfirming] = useState(null); // { type: 'course'|'chapter'|'node', id }
  // trascinamento con Pointer Events (funziona con mouse E dito/tocco):
  // drag = { chapterId, index, x, y } — x/y sono le coordinate del puntatore
  const [dragging, setDragging] = useState(null);
  const [dropHint, setDropHint] = useState(null); // { chapterId, index }
  const dragRef = useRef(null); // mirror di "dragging" per gli handler
  const dropHintRef = useRef(null); // mirror di "dropHint" (evita effetti nel updater)
  const movedRef = useRef(false); // true dopo un trascinamento (blocca il click)
  const pointerStart = useRef(null); // { x, y, chapterId, index } prima della soglia
  const renameInputRef = useRef(null);

  // --- obiettivi / argomenti del questionario ---------------------------
  const objFileRef = useRef(null); // input .json nascosto per l'import
  const [objPreview, setObjPreview] = useState(null); // { fileName, sections } attesi di conferma
  const [addingTopicTo, setAddingTopicTo] = useState(null); // chapterId col form "nuovo argomento" aperto
  const [topicDraft, setTopicDraft] = useState("");

  // --- import .json degli obiettivi ------------------------------------
  const onObjFileChosen = (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = ""; // lo stesso file resta selezionabile due volte
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const { sections } = parseObjectivesText(String(reader.result));
        setObjPreview({ fileName: file.name, sections });
      } catch (err) {
        onToast("File non valido", err && err.message ? err.message : "Controlla il contenuto del .json.");
      }
    };
    reader.onerror = () => onToast("Lettura non riuscita", "Il file non può essere letto.");
    reader.readAsText(file);
  };

  // Applica l'import. Tre scelte dell'utente:
  //   "replace"    → i capitoli del file SOSTITUISCONO quelli esistenti
  //   "append"     → li ACCODA in coda al programma
  //   "questionnaire" → NESSUN capitolo creato: le sezioni vivono solo
  //                    nel questionario (campo objectives del corso)
  const applyObjImport = (mode) => {
    if (!objPreview) return;
    if (mode === "questionnaire") {
      const stored = sectionsToStored(objPreview.sections);
      const total = stored.reduce((s, x) => s + x.topics.length, 0);
      onSaveSections(() => stored);
      setObjPreview(null);
      onToast(
        "Obiettivi importati",
        total + (total === 1 ? " argomento" : " argomenti") + " nel questionario di \"" + courseName +
          "\" — nessun capitolo creato."
      );
      return;
    }
    const start = mode === "append" ? chapters.length + 1 : 1;
    const created = sectionsToChapters(objPreview.sections, start);
    const totalTopics = created.reduce((s, c) => s + c.topics.length, 0);
    onSetChapters(() => created);
    setObjPreview(null);
    onToast(
      "Obiettivi importati",
      created.length + (created.length === 1 ? " sezione" : " sezioni") + " e " + totalTopics +
        (totalTopics === 1 ? " argomento" : " argomenti") + " per \"" + courseName + "\"."
    );
  };

  // --- argomenti (questionario) per capitolo ----------------------------
  const setTopicStatusFor = (chapterId, topicId, status) =>
    onSetChapters((prev) =>
      prev.map((c) =>
        c.id === chapterId && Array.isArray(c.topics)
          ? { ...c, topics: c.topics.map((t) => (t.id === topicId ? { ...t, status } : t)) }
          : c
      )
    );

  const removeTopic = (chapterId, topicId) =>
    onSetChapters((prev) =>
      prev.map((c) =>
        c.id === chapterId && Array.isArray(c.topics)
          ? { ...c, topics: c.topics.filter((t) => t.id !== topicId) }
          : c
      )
    );

  const addTopic = (chapterId) => {
    const text = topicDraft.trim();
    if (!text) return;
    onSetChapters((prev) =>
      prev.map((c) =>
        c.id === chapterId
          ? { ...c, topics: [...(Array.isArray(c.topics) ? c.topics : []), { id: nextTopicId(), text, status: "todo" }] }
          : c
      )
    );
    setTopicDraft("");
  };

  // --- trascinamento CAPITOLI (sostituisce le vecchie frecce ▲/▼) ---
  const [chDragging, setChDragging] = useState(null); // { index, x, y }
  const [chDropHint, setChDropHint] = useState(null); // indice di destinazione
  const chDragRef = useRef(null);
  const chDropHintRef = useRef(null);
  const chMovedRef = useRef(false);
  const chPointerStart = useRef(null);

  // trova la riga lezione / zona capitolo sotto un punto dello schermo.
  // L'indice RESTITUITO è "dove va inserita la lezione trascinata", già
  // corretto per la rimozione.
  // Regola del MIDPOINT (non della direzione del dito): si inserisce SOPRA
  // la riga bersaglio se il dito è nella sua metà superiore, SOTTO se è nella
  // metà inferiore. La direzione del dito non funziona: il primo movimento
  // (quello che decide l'indice) parte ancora sulla riga di partenza, e lì
  // "sopra/sotto" non è definibile — così la lezione saltava di una posizione.
  // Ritorna `before` perché il hint si disegni sopra la riga quando serve.
  const hitTarget = (x, y) => {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    const lesson = el.closest(".cm-lesson");
    if (lesson) {
      const chapter = lesson.closest(".cm-chapter");
      if (!chapter) return null;
      const nodes = [...chapter.querySelectorAll(".cm-lesson")];
      const index = nodes.indexOf(lesson);
      if (index === -1) return null;
      const box = lesson.getBoundingClientRect();
      const before = y < box.top + box.height / 2;
      const start = pointerStart.current;
      // l'indice è relativo alla lista COM'È (con la lezione trascinata
      // dentro): quando si scende (before=false) e la lezione è prima della
      // riga bersaglio, togliene 1 perché relocateNode lavora sulla lista
      // già privata della lezione. Salendo l'indice è già quello di inserimento.
      const sameChapter = start && chapter.dataset.chapterId === start.chapterId;
      const shifting = !before && sameChapter && start.index < index;
      let idx = shifting ? index - 1 : index;
      // caso limite: scendendo, se la riga bersaglio è quella subito dopo la
      // partenza l'indice coincide con la posizione corrente → la lezione
      // "non si muove". In quel caso si sposta di una posizione in più.
      if (!before && sameChapter && idx === start.index) idx = start.index + 1;
      return {
        chapterId: chapter.dataset.chapterId,
        index: idx,
        before,
      };
    }
    const chap = el.closest(".cm-chapter");
    if (chap) {
      const nodes = [...chap.querySelectorAll(".cm-lesson")];
      return { chapterId: chap.dataset.chapterId, index: nodes.length, before: false };
    }
    return null;
  };

  // ---- inizio trascinamento dalla maniglia ⠿ (pointerdown) ----
  // registra la posizione di partenza del dito: serve a hitTarget per capire
  // se si sta salendo o scendendo (l'indice di inserimento cambia).
  const onGripPointerDown = (e, chapterId, index) => {
    if (e.button !== undefined && e.button !== 0) return; // solo tasto primario
    pointerStart.current = { x: e.clientX, y: e.clientY, chapterId, index };
    e.currentTarget.setPointerCapture(e.pointerId);
    movedRef.current = false;
  };

  // ---- movimento: oltre la soglia parte il drag vero e proprio ----
  const onGripPointerMove = (e) => {
    const start = pointerStart.current;
    if (!start) return;
    if (!dragRef.current) {
      const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
      if (dist < 7) return; // sotto la soglia: non è un trascinamento
      const d = { chapterId: start.chapterId, index: start.index, x: e.clientX, y: e.clientY };
      dragRef.current = d;
      movedRef.current = true;
      setDragging(d);
      document.body.style.userSelect = "none";
      // blocca lo scroll della pagina (e dei contenitori scrollabili) per
      // tutta la durata del drag: senza, il dito che scivola dalla maniglia
      // fa scrollare il contenitore sotto durante il trascinamento
      document.body.classList.add("cm-dragging");
    }
    const d = { ...dragRef.current, x: e.clientX, y: e.clientY };
    dragRef.current = d;
    setDragging(d);
    const target = hitTarget(e.clientX, e.clientY);
    // se il puntatore è su un vuoto, il hint resta dov'era
    if (target) { dropHintRef.current = target; setDropHint(target); }
  };

  // ---- rilascio: scioglie il drop (o annulla se non c'era hint) ----
  // con la capture dell'evento arriva al sorgente: la posizione di drop è
  // quella dell'ultimo pointermove (dropHintRef), non più una hit-test
  const onGripPointerUp = () => {
    pointerStart.current = null;
    if (!dragRef.current) return; // era solo un click sulla maniglia
    const d = dragRef.current;
    const hint = dropHintRef.current;
    dragRef.current = null;
    dropHintRef.current = null;
    document.body.style.userSelect = "";
    document.body.classList.remove("cm-dragging");
    setDragging(null);
    setDropHint(null);
    if (hint) relocateNode(d, hint.chapterId, hint.index);
    else onToast("Trascinamento annullato", "La lezione è rimasta dov'era.");
  };

  // FALLBACK JS: blocca lo SCROLL DEL CONTENITORE (.modal-body) mentre si
  // trascina. Il CSS touch-action da solo non basta: il browser decide il
  // gesture nel primo movimento, e il dito in quel momento è già fuori dalla
  // maniglia (dove touch-action: none vale) → lo scroll di .modal-body parte.
  // Su mobile il gesto si annulla SOLO da un touchmove non-passive: è l'unico
  // punto in cui preventDefault() blocca davvero lo scroll (il pointermove no).
  // Listener sul documento in captura: arriva comunque anche se la maniglia
  // ha catturato il puntatore.
  useEffect(() => {
    const onDocTouchMove = (e) => {
      if (!document.body.classList.contains("cm-dragging")) return;
      e.preventDefault();
    };
    document.addEventListener("touchmove", onDocTouchMove, { capture: true, passive: false });
    return () => document.removeEventListener("touchmove", onDocTouchMove, { capture: true });
  }, []);

  const totals = useMemo(() => {
    let done = 0;
    let total = 0;
    for (const c of chapters) {
      const p = chapterProgress(c, levels);
      done += p.done;
      total += p.total;
    }
    return { done, total, pct: total === 0 ? 0 : Math.round((done / total) * 100) };
  }, [chapters, levels]);

  // --- mutazioni sui capitoli ------------------------------------------
  const mapChapters = (fn) => onSetChapters((prev) => fn(prev));

  const addChapter = () => {
    const id = nextChapterId();
    mapChapters((prev) => [...prev, { id, num: prev.length + 1, name: "Nuovo capitolo", nodes: [] }]);
    setExpanded((prev) => ({ ...prev, [id]: true }));
    setChapterRenaming({ id, value: "Nuovo capitolo" });
    onToast("Capitolo aggiunto", "Dagli un nome e inizia a inserire le lezioni.");
  };

  const renameChapter = (id, name) => {
    const clean = name.trim();
    if (!clean) return;
    mapChapters((prev) => prev.map((c) => (c.id === id ? { ...c, name: clean } : c)));
    setChapterRenaming(null);
    onToast("Capitolo rinominato", "Ora si chiama: " + clean);
  };

  // sposta un capitolo in una posizione (drop del trascinamento).
  // "to" è l'indice PRIMA della rimozione; dopo il removing l'inserimento
  // va compensato di -1 quando si scende nella lista (to > from).
  const moveChapterTo = (from, to) => {
    if (from < 0 || from >= chapters.length) return;
    const insertAt = to > from ? to - 1 : to;
    if (insertAt === from || insertAt < 0 || insertAt > chapters.length) return;
    mapChapters((prev) => {
      const next = [...prev];
      const [moved] = next.splice(from, 1);
      next.splice(insertAt, 0, moved);
      return renumber(next);
    });
  };

  // ---- trascinamento capitolo dalla maniglia ⠿ ----
  const onChGripPointerDown = (e, index) => {
    if (e.button !== undefined && e.button !== 0) return;
    chPointerStart.current = { x: e.clientX, y: e.clientY, index };
    e.currentTarget.setPointerCapture(e.pointerId);
    chMovedRef.current = false;
  };

  const onChGripPointerMove = (e) => {
    const start = chPointerStart.current;
    if (!start) return;
    if (!chDragRef.current) {
      if (Math.hypot(e.clientX - start.x, e.clientY - start.y) < 7) return;
      chDragRef.current = { index: start.index, x: e.clientX, y: e.clientY };
      chMovedRef.current = true;
      setChDragging(chDragRef.current);
      document.body.style.userSelect = "none";
      // blocca lo scroll dei contenitori durante il drag del capitolo
      // (stessa protezione del drag delle lezioni, sotto)
      document.body.classList.add("cm-dragging");
    }
    chDragRef.current = { ...chDragRef.current, x: e.clientX, y: e.clientY };
    setChDragging(chDragRef.current);
    const chap = document.elementFromPoint(e.clientX, e.clientY)?.closest(".cm-chapter");
    if (chap && chap.parentElement) {
      const idx = [...chap.parentElement.children].indexOf(chap);
      if (idx === -1) return;
      // se si trascina verso il BASSO il capitolo va inserito "dopo" la
      // riga bersaglio, quindi l'indice di destinazione è idx + 1
      const target = start.index < idx ? idx + 1 : idx;
      chDropHintRef.current = target;
      setChDropHint(target);
    }
  };

  // NB: con il puntatore catturato l'evento arriva al sorgente, quindi la
  // posizione finale va ripresa dall'ultimo pointermove (dropHintRef)
  const onChGripPointerUp = () => {
    chPointerStart.current = null;
    if (!chDragRef.current) return; // era solo un click sulla maniglia
    const from = chDragRef.current.index;
    const to = chDropHintRef.current;
    chDragRef.current = null;
    chDropHintRef.current = null;
    document.body.style.userSelect = "";
    document.body.classList.remove("cm-dragging");
    setChDragging(null);
    setChDropHint(null);
    // to può valere chapters.length (drop "sotto l'ultimo"): moveChapterTo
    // gestisce la compensazione, qui non va troncato
    if (to != null) moveChapterTo(from, to);
  };

  const deleteChapter = (id) => {
    mapChapters((prev) => renumber(prev.filter((c) => c.id !== id)));
    setConfirming(null);
    onToast("Capitolo eliminato", "Le sue lezioni sono state rimosse.");
  };

  // --- mutazioni sulle lezioni -----------------------------------------
  // Il nome è OPZIONALE: vuoto → il sentiero mostra il default
  // ("teoria" / "esercitazione-<n>" di App.jsx).
  const addNode = (chapterId) => {
    const id = nextNodeId();
    const clean = newName.trim();
    const node = { id, nodeKind: newKind, steps: newSteps };
    if (clean) node.name = clean;
    mapChapters((prev) =>
      prev.map((c) =>
        c.id === chapterId ? { ...c, nodes: [...c.nodes, node] } : c
      )
    );
    setAddingTo(null);
    setNewKind("teoria");
    setNewSteps(1);
    setNewName("");
    onToast("Lezione aggiunta", clean ? "\u201C" + clean + "\u201D è nel capitolo." : newKind === "teoria" ? "Nuovo blocco di teoria nel capitolo." : "Nuova esercitazione nel capitolo.");
  };

  const setNodeSteps = (chapterId, nodeId, delta) => {
    mapChapters((prev) =>
      prev.map((c) =>
        c.id !== chapterId
          ? c
          : {
              ...c,
              nodes: c.nodes.map((n) =>
                n.id === nodeId
                  ? { ...n, steps: Math.max(1, Math.min(MAX_STEPS, nodeMax(n) + delta)) }
                  : n
              ),
            }
      )
    );
  };

  const toggleNodeDone = (node) => {
    const done = (levels[node.id] || 0) >= nodeMax(node);
    onSetNodeLevel(node.id, done ? null : nodeMax(node));
    onToast(
      done ? "Completamento annullato" : "Lezione completata! 🎉",
      done ? "Il bottone è tornato al punto di partenza." : "I capitoli sbloccati restano sbloccati."
    );
  };

  const deleteNode = (chapterId, nodeId) => {
    mapChapters((prev) =>
      prev.map((c) => (c.id === chapterId ? { ...c, nodes: c.nodes.filter((n) => n.id !== nodeId) } : c))
    );
    setConfirming(null);
    onToast("Lezione eliminata", "Puoi aggiungerne una nuova in qualsiasi momento.");
  };

  /* Sposta una lezione (anche da un capitolo all'altro).
     from = { chapterId, index }; toChapterId / toIndex = destinazione. */
  const relocateNode = (from, toChapterId, toIndex) => {
    mapChapters((prev) => {
      const source = prev.find((c) => c.id === from.chapterId);
      if (!source) return prev;
      const node = source.nodes[from.index];
      if (!node) return prev;
      const without = prev.map((c) =>
        c.id === from.chapterId ? { ...c, nodes: c.nodes.filter((_, i) => i !== from.index) } : c
      );
      return without.map((c) => {
        if (c.id !== toChapterId) return c;
        const nodes = [...c.nodes];
        // toIndex è già la posizione DI INSERIMENTO nella lista SENZA la
        // lezione trascinata: hitTarget la corregge quando il drop è verso
        // l'alto (indice della riga bersaglio - 1). Qui non va toccato.
        const at = Math.max(0, Math.min(toIndex, nodes.length));
        nodes.splice(at, 0, node);
        return { ...c, nodes };
      });
    });
    setDragging(null);
    setDropHint(null);
    onToast("Lezione spostata", "L'ordine del percorso è aggiornato.");
  };

  // --- rinomina corso ----------------------------------------------------
  const saveCourseName = () => {
    const clean = courseNameDraft.trim();
    const isTaken = takenNames.some((n) => n !== courseName && n.toLowerCase() === clean.toLowerCase());
    if (!clean || isTaken || clean === courseName) {
      setCourseRenaming(false);
      setCourseNameDraft(courseName);
      if (isTaken) onToast("Nome già in uso", "Scegli un nome diverso dagli altri corsi.");
      return;
    }
    onRenameCourse(courseName, clean);
    setCourseRenaming(false);
    onToast("Corso rinominato", "Ora si chiama: " + clean);
  };

  return (
    <Modal
      wide
      title={"Gestisci corso"}
      onClose={onClose}
    >
      {/* "fantasma" che segue il dito/mouse durante il trascinamento */}
      {dragging && (
        <div className="cm-drag-ghost" aria-hidden="true" style={{ left: dragging.x, top: dragging.y }}>
          ⠿ lezione
        </div>
      )}
      {chDragging && (
        <div className="cm-drag-ghost" aria-hidden="true" style={{ left: chDragging.x, top: chDragging.y }}>
          ⠿ capitolo
        </div>
      )}

      {/* progresso del corso */}
      <div className="cm-progress" aria-label={"Completamento: " + totals.pct + "%"}>
        <div className="cm-progress-track">
          <div className="cm-progress-fill" style={{ width: totals.pct + "%" }} />
        </div>
        <span className="cm-progress-text">{totals.pct}%</span>
      </div>

      {/* riga nome corso + azioni principali */}
      <div className="cm-course-row">
        {courseRenaming ? (
          <>
            <input
              ref={renameInputRef}
              data-autofocus
              className="popup-input cm-rename"
              type="text"
              value={courseNameDraft}
              maxLength={24}
              aria-label="Nome del corso"
              onChange={(e) => setCourseNameDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") saveCourseName();
                if (e.key === "Escape") { setCourseRenaming(false); setCourseNameDraft(courseName); }
              }}
            />
            <button type="button" className="cm-btn primary" onClick={saveCourseName}>Salva</button>
          </>
        ) : (
          <>
            <strong className="cm-course-name">{courseName}</strong>
            <button
              type="button"
              className="cm-btn"
              title="Rinomina il corso"
              aria-label={"Rinomina il corso " + courseName}
              onClick={() => { setCourseNameDraft(courseName); setCourseRenaming(true); }}
            >
              ✏️ Rinomina
            </button>
          </>
        )}
        <button type="button" className="cm-btn primary" onClick={onGoToPath}>
          ▶ Vai al percorso
        </button>
      </div>

      {/* lista capitoli */}
      <ul className="cm-chapters" aria-label="Capitoli del corso">
        {chapters.length === 0 && (
          <li className="cm-empty">
            Nessun capitolo: <strong>crea il primo</strong> per iniziare a costruire il percorso.
          </li>
        )}
        {chapters.map((chapter, ci) => {
          const isOpen = !!expanded[chapter.id];
          const isRenaming = chapterRenaming?.id === chapter.id;
          return (
            <li
              key={chapter.id}
              className={
                "cm-chapter" +
                (chDragging?.index === ci ? " dragging" : "") +
                (chDragging && chDropHint === ci ? " hint" : "")
              }
              data-chapter-id={chapter.id}
            >
              {/* riga intestazione capitolo */}
              <div className="cm-chapter-row">
                {/* maniglia ⠿: trascina per riordinare il capitolo */}
                <span
                  className="cm-grip"
                  role="button"
                  tabIndex={0}
                  aria-label={"Trascina per riordinare il capitolo " + chapter.num}
                  title="Trascina per riordinare (mouse o dito)"
                  onPointerDown={(e) => onChGripPointerDown(e, ci)}
                  onPointerMove={onChGripPointerMove}
                  onPointerUp={onChGripPointerUp}
                  onPointerCancel={onChGripPointerUp}
                  onClick={(e) => {
                    if (chMovedRef.current) { e.stopPropagation(); chMovedRef.current = false; }
                  }}
                >
                  ⠿
                </span>
                {/* chip numerale = pulsante espandi/comprimi */}
                <button
                  type="button"
                  className="cm-chip"
                  aria-expanded={isOpen}
                  aria-label={(isOpen ? "Comprimi " : "Espandi ") + "Capitolo " + chapter.num}
                  onClick={() => setExpanded((p) => ({ ...p, [chapter.id]: !isOpen }))}
                >
                  {isOpen ? "▾" : chapter.num}
                </button>
                {isRenaming ? (
                  <input
                    data-autofocus
                    className="popup-input cm-rename"
                    type="text"
                    defaultValue={chapter.name}
                    maxLength={40}
                    aria-label="Nome del capitolo"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") renameChapter(chapter.id, e.target.value);
                      if (e.key === "Escape") setChapterRenaming(null);
                    }}
                    onBlur={(e) => renameChapter(chapter.id, e.target.value)}
                  />
                ) : (
                  <button
                    type="button"
                    className="cm-chapter-name"
                    title="Tocca per rinominare"
                    onClick={() => setChapterRenaming({ id: chapter.id, value: chapter.name })}
                  >
                    {chapter.name} <span aria-hidden="true">✏️</span>
                  </button>
                )}
                <span className="cm-row-actions">
                  {confirming?.type === "chapter" && confirming.id === chapter.id ? (
                    <ConfirmBar
                      message={"Eliminare \"" + chapter.name + "\", le sue lezioni e i suoi argomenti?"}
                      onYes={() => deleteChapter(chapter.id)}
                      onNo={() => setConfirming(null)}
                    />
                  ) : (
                    <button
                      type="button"
                      className="cm-btn mini danger"
                      title="Elimina capitolo"
                      aria-label={"Elimina capitolo " + chapter.name}
                      onClick={() => setConfirming({ type: "chapter", id: chapter.id })}
                    >
                      🗑
                    </button>
                  )}
                </span>
              </div>

              {/* lezioni del capitolo (espandibile) */}
              {isOpen && (
                <div className={"cm-lessons" + (dragging ? " dragging" : "")}>
                  {chapter.nodes.length === 0 ? (
                    <p className="cm-empty small">Nessuna lezione: aggiungine una qui sotto.</p>
                  ) : (
                    <ul>
                      {chapter.nodes.map((node, ni) => {
                        const teoria = node.nodeKind === "teoria";
                        const max = nodeMax(node);
                        const cur = Math.min(levels[node.id] || 0, max);
                        const done = cur >= max;
                        const hintHere =
                          dropHint?.chapterId === chapter.id && dropHint.index === ni;
                        // quando si trascina verso l'ALTO l'indice è già quello
                        // di inserimento: il tratteggio va sopra la riga, non
                        // sulla riga (altrimenti il hint sembra "restare fermo")
                        const hintAbove = hintHere && dropHint.before;
                        return (
                          <li
                            key={node.id}
                            className={
                              "cm-lesson" +
                              (teoria ? " teoria" : " esercizio") +
                              (done ? " done" : "") +
                              (dragging?.chapterId === chapter.id && dragging.index === ni ? " dragging" : "") +
                              (hintHere ? " hint" : "") +
                              (hintAbove ? " hint-above" : "")
                            }
                          >
                            <span
                              className="cm-grip"
                              role="button"
                              tabIndex={0}
                              aria-label={"Trascina per riordinare: " + (teoria ? "teoria" : "esercizio")}
                              title="Trascina per riordinare (mouse o dito)"
                              onPointerDown={(e) => onGripPointerDown(e, chapter.id, ni)}
                              onPointerMove={onGripPointerMove}
                              onPointerUp={onGripPointerUp}
                              onPointerCancel={onGripPointerUp}
                              onClick={(e) => {
                                // dopo un trascinamento il click finale non deve contare
                                if (movedRef.current) { e.stopPropagation(); movedRef.current = false; }
                              }}
                            >
                              ⠿
                            </span>
                            <button
                              type="button"
                              className="cm-check"
                              role="switch"
                              aria-checked={done}
                              aria-label={(done ? "Annulla completamento di " : "Segna come completata ") + (teoria ? "la teoria" : "l'esercitazione")}
                              title={done ? "Completata — tocca per annullare" : "Segna come completata"}
                              onClick={() => toggleNodeDone(node)}
                            >
                              {done ? "✓" : ""}
                            </button>
                            <span className="cm-lesson-text">
                              <strong>{node.name || (teoria ? "Teoria" : "Esercizio")}</strong>
                              <span className="sr-only">{max} step{done ? ", completata" : ""}</span>
                            </span>
                            {/* stepper frammentazione: a DESTRA della card, comodi da dito */}
                            <span className="cm-stepper" aria-label="Frammentazione della lezione">
                              <button type="button" className="cm-step-btn" aria-label="Riduci step" disabled={max <= 1} onClick={() => setNodeSteps(chapter.id, node.id, -1)}>−</button>
                              <b aria-hidden="true">{max}</b>
                              <button type="button" className="cm-step-btn" aria-label="Aumenta step" disabled={max >= MAX_STEPS} onClick={() => setNodeSteps(chapter.id, node.id, 1)}>+</button>
                            </span>
                            {confirming?.type === "node" && confirming.id === node.id ? (
                              <ConfirmBar
                                message="Eliminare questa lezione?"
                                onYes={() => deleteNode(chapter.id, node.id)}
                                onNo={() => setConfirming(null)}
                              />
                            ) : (
                              <button type="button" className="cm-btn mini danger cm-del" title="Elimina lezione" aria-label="Elimina lezione" onClick={() => setConfirming({ type: "node", id: node.id })}>🗑</button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {/* form "aggiungi lezione" del capitolo */}
                  {addingTo === chapter.id ? (
                    <div className="cm-add-form">
                      {/* nome OPZIONALE: se vuoto resta il default "teoria" / "esercitazione-<n>" */}
                      <input
                        className="popup-input cm-name-input"
                        type="text"
                        value={newName}
                        maxLength={40}
                        placeholder={newKind === "teoria" ? "Nome (facoltativo) — es. La teoria dei limiti" : "Nome (facoltativo) — es. Esercizi sulle derivate"}
                        aria-label="Nome della lezione (facoltativo)"
                        onChange={(e) => setNewName(e.target.value)}
                      />
                      <div className="cm-kind" role="radiogroup" aria-label="Tipo di lezione">
                        <button type="button" role="radio" aria-checked={newKind === "teoria"} className={"cm-btn" + (newKind === "teoria" ? " primary" : "")} onClick={() => { setNewKind("teoria"); setNewSteps(1); }}>Teoria</button>
                        <button type="button" role="radio" aria-checked={newKind === "esercizio"} className={"cm-btn" + (newKind === "esercizio" ? " primary" : "")} onClick={() => { setNewKind("esercizio"); setNewSteps(3); }}>Esercizio</button>
                      </div>
                      <span className="cm-steps">
                        Step:
                        <button type="button" className="cm-btn mini" aria-label="Riduci step" onClick={() => setNewSteps((s) => Math.max(1, s - 1))}>−</button>
                        <span aria-hidden="true">{newSteps}</span>
                        <button type="button" className="cm-btn mini" aria-label="Aumenta step" onClick={() => setNewSteps((s) => Math.min(MAX_STEPS, s + 1))}>+</button>
                      </span>
                      {/* anteprima colori: dal colore di partenza al verde,
                          un pallino per step (colore in --dot-c/--dot-d) */}
                      <div className="step-preview" aria-hidden="true">
                        {Array.from({ length: newSteps + 1 }, (_, p) => {
                          const col = stepColor(newKind, p, newSteps);
                          return <span key={p} className="step-dot" style={{ "--dot-c": col.c, "--dot-d": col.d }} />;
                        })}
                      </div>
                      <button type="button" className="cm-btn primary" onClick={() => addNode(chapter.id)}>Aggiungi</button>
                      <button type="button" className="cm-btn" onClick={() => { setAddingTo(null); setNewName(""); }}>Annulla</button>
                    </div>
                  ) : (
                    <button type="button" className="cm-btn add" onClick={() => setAddingTo(chapter.id)}>
                      ＋ Aggiungi lezione in questo capitolo
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <button type="button" className="cm-btn add" onClick={addChapter}>
        ＋ Aggiungi capitolo
      </button>

      {/* ---------- OBIETTIVI E ARGOMENTI ----------
          Import del .json del corso (una sezione per blocco "(Ncfu)")
          e gestione manuale degli argomenti del questionario di
          autovalutazione: sono consultabili anche cliccando il
          capitolo nella Home. */}
      <div className="cm-objectives">
        <div className="cm-objectives-head">
          <strong>Obiettivi e argomenti</strong>
          <button
            type="button"
            className="cm-btn primary"
            title="Importa il file .json degli obiettivi del corso"
            onClick={() => objFileRef.current && objFileRef.current.click()}
          >
            📄 Importa .json
          </button>
          <input
            ref={objFileRef}
            type="file"
            accept=".json,application/json,.txt,text/plain"
            className="sr-only"
            tabIndex={-1}
            aria-label={"File .json degli obiettivi del corso " + courseName}
            onChange={onObjFileChosen}
          />
        </div>
        <p className="cm-hint">
          Il file genera un capitolo per ogni blocco "(Ncfu)": i suoi argomenti
          diventano il questionario di autovalutazione (consultabile anche
          cliccando il capitolo nella Home). In alternativa aggiungi gli
          argomenti a mano, capitolo per capitolo, qui sotto.
        </p>

        {/* anteprima dell'import: che cosa contiene il file e come
            applicarlo — L'UTENTE SCEGLIE se creare i capitoli o se
            gli argomenti vivono solo nel questionario. */}
        {objPreview && (
          <div className="cm-import-preview">
            <p>
              <strong>{objPreview.fileName}</strong> — {objPreview.sections.length}{" "}
              {objPreview.sections.length === 1 ? "sezione" : "sezioni"},{" "}
              {objPreview.sections.reduce((s, x) => s + x.topics.length, 0)} argomenti:
            </p>
            <ul>
              {objPreview.sections.map((s, i) => (
                <li key={i}>
                  {s.name}
                  {s.cfu ? " (" + s.cfu + "cfu)" : ""} · {s.topics.length}{" "}
                  {s.topics.length === 1 ? "argomento" : "argomenti"}
                </li>
              ))}
            </ul>
            <div className="cm-import-actions">
              <button type="button" className="cm-btn primary" onClick={() => applyObjImport("questionnaire")}>
                Solo nel questionario (senza capitoli)
              </button>
              {chapters.length > 0 && (
                <button type="button" className="cm-btn danger" onClick={() => applyObjImport("replace")}>
                  Sostituisci i capitoli attuali
                </button>
              )}
              <button
                type="button"
                className="cm-btn"
                onClick={() => applyObjImport(chapters.length > 0 ? "append" : "replace")}
              >
                {chapters.length > 0 ? "Aggiungi in coda" : "Crea i capitoli dal file"}
              </button>
              <button type="button" className="cm-btn" onClick={() => setObjPreview(null)}>
                Annulla
              </button>
            </div>
          </div>
        )}

        {/* sezioni importate "senza capitoli": vivono solo nel
            questionario; qui si cambiano gli stati o si rimuovono */}
        {objSections.map((sec) => (
          <div key={sec.id} className="cm-topic-block">
            <div className="cm-topic-block-head">
              <strong>{sec.name}</strong>
              {sec.cfu ? <small className="cm-topic-cfu">{sec.cfu} cfu</small> : null}
              <small className="cm-topic-count">
                {sec.topics.length} {sec.topics.length === 1 ? "argomento" : "argomenti"} · solo questionario
              </small>
              <button
                type="button"
                className="cm-btn mini danger"
                title="Rimuovi questa sezione dal questionario"
                aria-label={"Rimuovi la sezione " + sec.name}
                onClick={() => onSaveSections((prev) => prev.filter((s) => s.id !== sec.id))}
              >
                🗑
              </button>
            </div>
            <TopicChecklist
              topics={sec.topics}
              onSetStatus={(topicId, status) =>
                onSaveSections((prev) =>
                  prev.map((s) =>
                    s.id === sec.id
                      ? { ...s, topics: s.topics.map((t) => (t.id === topicId ? { ...t, status } : t)) }
                      : s
                  )
                )
              }
            />
          </div>
        ))}

        {/* argomenti per capitolo: aggiungi / elimina / cambia stato */}
        {chapters.length === 0 ? (
          <p className="cm-empty small">
            Crea un capitolo (o importa il .json) per aggiungere qui gli argomenti.
          </p>
        ) : (
          chapters.map((chapter) => {
            const topics = chapterTopics(chapter);
            return (
              <div key={chapter.id} className="cm-topic-block">
                <div className="cm-topic-block-head">
                  <span className="cm-topic-num" aria-hidden="true">{chapter.num}</span>
                  <strong>{chapter.name}</strong>
                  {chapter.cfu ? <small className="cm-topic-cfu">{chapter.cfu} cfu</small> : null}
                  <small className="cm-topic-count">
                    {topics.length === 0
                      ? "nessun argomento"
                      : topics.length + (topics.length === 1 ? " argomento" : " argomenti")}
                  </small>
                </div>
                {topics.length > 0 && (
                  <TopicChecklist
                    topics={topics}
                    onSetStatus={(topicId, status) => setTopicStatusFor(chapter.id, topicId, status)}
                    onRemove={(topicId) => removeTopic(chapter.id, topicId)}
                  />
                )}
                {addingTopicTo === chapter.id ? (
                  <div className="cm-add-form">
                    <input
                      data-autofocus
                      className="popup-input"
                      type="text"
                      value={topicDraft}
                      maxLength={120}
                      placeholder="Testo dell'argomento"
                      aria-label={"Nuovo argomento per il capitolo " + chapter.name}
                      onChange={(e) => setTopicDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") addTopic(chapter.id);
                        if (e.key === "Escape") { setAddingTopicTo(null); setTopicDraft(""); }
                      }}
                    />
                    <button type="button" className="cm-btn primary" disabled={!topicDraft.trim()} onClick={() => addTopic(chapter.id)}>
                      Aggiungi
                    </button>
                    <button type="button" className="cm-btn" onClick={() => { setAddingTopicTo(null); setTopicDraft(""); }}>
                      Annulla
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="cm-btn add"
                    onClick={() => { setAddingTopicTo(chapter.id); setTopicDraft(""); }}
                  >
                    ＋ Aggiungi argomento
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* zona azioni danger: eliminazione corso con conferma */}
      <div className="cm-danger">
        {confirming?.type === "course" ? (
          <ConfirmBar
            message={"Eliminare il corso \"" + courseName + "\" con tutti i suoi contenuti?"}
            onYes={() => onDeleteCourse(courseName)}
            onNo={() => setConfirming(null)}
          />
        ) : (
          <button type="button" className="cm-btn danger" onClick={() => setConfirming({ type: "course", id: courseName })}>
            🗑 Elimina corso
          </button>
        )}
      </div>
    </Modal>
  );
}
