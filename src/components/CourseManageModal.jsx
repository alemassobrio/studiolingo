import { useMemo, useRef, useState } from "react";
import Modal from "./Modal";
import { nodeMax } from "./nodeColors";

/*
 * GESTIONE CORSO (card modale) — apre il corso come overlay invece che
 * come navigazione full-page. Dentro la card:
 *   • rinomina il corso (input inline, Enter salva, nome unico);
 *   • barra di progresso (x/y step, colorata);
 *   • CRUD completo dei CAPITOLI: aggiungi, rinomina, sposta (Su/Giù),
 *     elimina (conferma a due stadi);
 *   • CRUD completo delle LEZIONI dentro ogni capitolo: aggiungi
 *     (teoria/esercizio + numero di step), modifica la frammentazione
 *     (−/+ step), completa/annulla il completamento, elimina, e
 *     riordina — sia dentro il capitolo sia TRASCINANDO tra capitoli;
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

  // trova la riga lezione / zona capitolo sotto un punto dello schermo
  const hitTarget = (x, y) => {
    const el = document.elementFromPoint(x, y);
    if (!el) return null;
    const lesson = el.closest(".cm-lesson");
    if (lesson) {
      const chapter = lesson.closest(".cm-chapter");
      if (!chapter) return null;
      const nodes = [...chapter.querySelectorAll(".cm-lesson")];
      const index = nodes.indexOf(lesson);
      return index === -1 ? null : { chapterId: chapter.dataset.chapterId, index };
    }
    const chap = el.closest(".cm-chapter");
    if (chap) {
      const nodes = [...chap.querySelectorAll(".cm-lesson")];
      return { chapterId: chap.dataset.chapterId, index: nodes.length };
    }
    return null;
  };

  // ---- inizio trascinamento dalla maniglia ⠿ (pointerdown) ----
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
    }
    const d = { ...dragRef.current, x: e.clientX, y: e.clientY };
    dragRef.current = d;
    setDragging(d);
    const target = hitTarget(e.clientX, e.clientY);
    // se il puntatore è su un vuoto, il hint resta dov'era
    if (target) { dropHintRef.current = target; setDropHint(target); }
  };

  // ---- rilascio: scioglie il drop (o annulla se non c'era hint) ----
  const onGripPointerUp = (e) => {
    pointerStart.current = null;
    if (!dragRef.current) return; // era solo un click sulla maniglia
    const d = dragRef.current;
    const hint = dropHintRef.current;
    dragRef.current = null;
    dropHintRef.current = null;
    document.body.style.userSelect = "";
    setDragging(null);
    setDropHint(null);
    if (hint) relocateNode(d, hint.chapterId, hint.index);
    else onToast("Trascinamento annullato", "La lezione è rimasta dov'era.");
  };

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

  const moveChapter = (index, dir) => {
    const j = index + dir;
    if (j < 0 || j >= chapters.length) return;
    mapChapters((prev) => {
      const next = [...prev];
      [next[index], next[j]] = [next[j], next[index]];
      return renumber(next);
    });
  };

  const deleteChapter = (id) => {
    mapChapters((prev) => renumber(prev.filter((c) => c.id !== id)));
    setConfirming(null);
    onToast("Capitolo eliminato", "Le sue lezioni sono state rimosse.");
  };

  // --- mutazioni sulle lezioni -----------------------------------------
  const addNode = (chapterId) => {
    const id = nextNodeId();
    mapChapters((prev) =>
      prev.map((c) =>
        c.id === chapterId
          ? { ...c, nodes: [...c.nodes, { id, nodeKind: newKind, steps: newSteps }] }
          : c
      )
    );
    setAddingTo(null);
    setNewKind("teoria");
    setNewSteps(1);
    onToast("Lezione aggiunta", newKind === "teoria" ? "Nuovo blocco di teoria nel capitolo." : "Nuova esercitazione nel capitolo.");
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
                  ? { ...n, steps: Math.max(1, Math.min(9, nodeMax(n) + delta)) }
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

  const moveNode = (chapterId, index, dir) => {
    mapChapters((prev) =>
      prev.map((c) => {
        if (c.id !== chapterId) return c;
        const j = index + dir;
        if (j < 0 || j >= c.nodes.length) return c;
        const nodes = [...c.nodes];
        [nodes[index], nodes[j]] = [nodes[j], nodes[index]];
        return { ...c, nodes };
      })
    );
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
        const at = Math.max(0, Math.min(toIndex > from.index && from.chapterId === toChapterId ? toIndex - 1 : toIndex, nodes.length));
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
      title={"Gestisci corso · " + courseName}
      subtitle="Rinomina, riordina e completa le lezioni senza lasciare la pagina."
      onClose={onClose}
    >
      {/* "fantasma" che segue il dito/mouse durante il trascinamento */}
      {dragging && (
        <div className="cm-drag-ghost" aria-hidden="true" style={{ left: dragging.x, top: dragging.y }}>
          ⠿ lezione
        </div>
      )}

      {/* progresso del corso */}
      <div className="cm-progress" aria-label={"Completamento: " + totals.pct + "%"}>
        <div className="cm-progress-track">
          <div className="cm-progress-fill" style={{ width: totals.pct + "%" }} />
        </div>
        <span className="cm-progress-text">
          {totals.done}/{totals.total} step · {totals.pct}%
        </span>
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
          const prog = chapterProgress(chapter, levels);
          const isOpen = !!expanded[chapter.id];
          const isRenaming = chapterRenaming?.id === chapter.id;
          return (
            <li key={chapter.id} className="cm-chapter" data-chapter-id={chapter.id}>
              {/* riga intestazione capitolo */}
              <div className="cm-chapter-row">
                <button
                  type="button"
                  className="cm-chevron"
                  aria-expanded={isOpen}
                  aria-label={(isOpen ? "Comprimi " : "Espandi ") + "Capitolo " + chapter.num}
                  onClick={() => setExpanded((p) => ({ ...p, [chapter.id]: !isOpen }))}
                >
                  {isOpen ? "▾" : "▸"}
                </button>
                <span className="cm-chip" aria-hidden="true">{chapter.num}</span>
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
                <span className={"cm-badge" + (prog.total > 0 && prog.done === prog.total ? " done" : "")}>
                  {prog.done}/{prog.total}
                </span>
                <span className="cm-row-actions">
                  <button type="button" className="cm-btn mini" title="Capitolo su" aria-label="Sposta capitolo in alto" disabled={ci === 0} onClick={() => moveChapter(ci, -1)}>▲</button>
                  <button type="button" className="cm-btn mini" title="Capitolo giù" aria-label="Sposta capitolo in basso" disabled={ci === chapters.length - 1} onClick={() => moveChapter(ci, 1)}>▼</button>
                  {confirming?.type === "chapter" && confirming.id === chapter.id ? (
                    <ConfirmBar
                      message={"Eliminare \"" + chapter.name + "\" e le sue lezioni?"}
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
                        return (
                          <li
                            key={node.id}
                            className={
                              "cm-lesson" +
                              (teoria ? " teoria" : " esercizio") +
                              (done ? " done" : "") +
                              (dragging?.chapterId === chapter.id && dragging.index === ni ? " dragging" : "") +
                              (hintHere ? " hint" : "")
                            }
                          >
                            <span
                              className="cm-grip"
                              role="button"
                              tabIndex={0}
                              aria-label={(done ? "Annulla completamento di " : "Trascina per riordinare: ") + (teoria ? "teoria" : "esercizio") + " " + (cur + 1) + " di " + chapter.nodes.length}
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
                              <strong>{teoria ? "Teoria" : "Esercizio"}</strong>
                              <small>
                                {cur}/{max} step
                                <span className="cm-steps" aria-label="Frammentazione della lezione">
                                  <button type="button" className="cm-btn mini" aria-label="Riduci step" onClick={() => setNodeSteps(chapter.id, node.id, -1)}>−</button>
                                  <span aria-hidden="true">{max}</span>
                                  <button type="button" className="cm-btn mini" aria-label="Aumenta step" onClick={() => setNodeSteps(chapter.id, node.id, 1)}>+</button>
                                </span>
                              </small>
                            </span>
                            <span className="cm-row-actions">
                              <button type="button" className="cm-btn mini" title="Sposta in alto" aria-label="Sposta lezione in alto" disabled={ni === 0} onClick={() => moveNode(chapter.id, ni, -1)}>▲</button>
                              <button type="button" className="cm-btn mini" title="Sposta in basso" aria-label="Sposta lezione in basso" disabled={ni === chapter.nodes.length - 1} onClick={() => moveNode(chapter.id, ni, 1)}>▼</button>
                              {confirming?.type === "node" && confirming.id === node.id ? (
                                <ConfirmBar
                                  message="Eliminare questa lezione?"
                                  onYes={() => deleteNode(chapter.id, node.id)}
                                  onNo={() => setConfirming(null)}
                                />
                              ) : (
                                <button type="button" className="cm-btn mini danger" title="Elimina lezione" onClick={() => setConfirming({ type: "node", id: node.id })}>🗑</button>
                              )}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  {/* form "aggiungi lezione" del capitolo */}
                  {addingTo === chapter.id ? (
                    <div className="cm-add-form">
                      <div className="cm-kind" role="radiogroup" aria-label="Tipo di lezione">
                        <button type="button" role="radio" aria-checked={newKind === "teoria"} className={"cm-btn" + (newKind === "teoria" ? " primary" : "")} onClick={() => { setNewKind("teoria"); setNewSteps(1); }}>Teoria</button>
                        <button type="button" role="radio" aria-checked={newKind === "esercizio"} className={"cm-btn" + (newKind === "esercizio" ? " primary" : "")} onClick={() => { setNewKind("esercizio"); setNewSteps(3); }}>Esercizio</button>
                      </div>
                      <span className="cm-steps">
                        Step:
                        <button type="button" className="cm-btn mini" aria-label="Riduci step" onClick={() => setNewSteps((s) => Math.max(1, s - 1))}>−</button>
                        <span aria-hidden="true">{newSteps}</span>
                        <button type="button" className="cm-btn mini" aria-label="Aumenta step" onClick={() => setNewSteps((s) => Math.min(9, s + 1))}>+</button>
                      </span>
                      <button type="button" className="cm-btn primary" onClick={() => addNode(chapter.id)}>Aggiungi</button>
                      <button type="button" className="cm-btn" onClick={() => setAddingTo(null)}>Annulla</button>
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
