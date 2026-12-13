import { useState } from "react";
import { IconPlus } from "./icons";
import { nodeMax } from "./nodeColors";
export { NewTabPopup } from "./NewTabPopup";

/*
 * TAB MATERIE — sostituiscono i "corsi" di Duolingo:
 * una pill per ogni materia/hobby + il tondo ➕ per aggiungerne una.
 * Le tab sono PIENE: il click su una pill chiama onSelect(t) e mostra
 * il relativo programma (anche quelle vuote: "Dai un nome al capitolo");
 * il ➕ chiama onAddTab() → App apre il popup per il nome del nuovo corso.
 */
export default function SubjectTabs({ tabs, active, onSelect, onAddTab }) {
  return (
    <nav className="tabs" aria-label="Materie">
      {tabs.map((t) => (
        <button
          key={t}
          type="button"
          className={"tab" + (t === active ? " active" : "")}
          aria-current={t === active ? "page" : undefined}
          onClick={onSelect ? () => onSelect(t) : undefined}
        >
          {t}
        </button>
      ))}
      <button
        type="button"
        className="tab add"
        aria-label="Aggiungi corso"
        title="Aggiungi un nuovo corso"
        onClick={onAddTab}
      >
        <IconPlus />
      </button>
    </nav>
  );
}

/* ---------- SEZIONE MANAGEMENT PROGETTI ----------
   Pannello della voce omonima della bottom nav: gestisce i CORSI
   (le tab in alto). Per ogni corso mostra:
     • capitoli totali, nodi, step totali e % di completamento;
     • rinomina (✏️) e elimina (🗑️) il corso;
     • apre il corso (vai alla tab) e ne mostra i capitoli in elenco
       con l'anteprima dei bottoni (📖 teoria / 🔨 esercizio, con i
       loro step) e lo stato (✓ completato / 🔒 bloccato).
   In fondo: ➕ aggiungi corso. */
export function ManagementSection({ programs, levels = {}, activeTab, onAddTab, onRenameTab, onDeleteTab, onOpenTab }) {
  const [editingTab, setEditingTab] = useState(null); // nome del corso in rinomina
  const [confirmDelete, setConfirmDelete] = useState(null); // nome in attesa di conferma
  const [openChapterTab, setOpenChapterTab] = useState(activeTab); // accordione espansa

  const tabNames = Object.keys(programs);

  return (
    <section className="settings" aria-label="Management progetti">
      <div className="settings-card">
        <div className="settings-head">
          <span className="settings-icon purple"><IconBooks /></span>
          <div>
            <h2>I tuoi corsi</h2>
            <p>
              Rinomina, apri o elimina i corsi (le tab in alto).
              Ogni corso ha il suo programma di capitoli e bottoni.
            </p>
          </div>
        </div>

        {tabNames.length === 0 ? (
          <p className="cp-empty">Nessun corso: aggiungine uno qui sotto.</p>
        ) : (
          <ul className="mg-list">
            {tabNames.map((name) => {
              const chapters = programs[name] || [];
              const nodes = chapters.flatMap((c) => c.nodes);
              const totalSteps = nodes.reduce((s, n) => s + nodeMax(n), 0);
              const doneSteps = nodes.reduce((s, n) => s + Math.min(levels[n.id] || 0, nodeMax(n)), 0);
              const pct = totalSteps === 0 ? 0 : Math.round((doneSteps / totalSteps) * 100);

              const renaming = editingTab === name;
              const confirming = confirmDelete === name;
              const open = openChapterTab === name;

              return (
                <li key={name} className={"mg-item" + (name === activeTab ? " active" : "")}>
                  <div className="mg-row">
                    <span className="mg-icon"><IconBooks /></span>

                    {renaming ? (
                      <input
                        className="popup-input mg-rename"
                        type="text"
                        defaultValue={name}
                        maxLength={24}
                        aria-label={"Nome del corso " + name}
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            const v = e.target.value.trim();
                            if (v && v !== name && !tabNames.includes(v)) onRenameTab(name, v);
                            setEditingTab(null);
                          }
                          if (e.key === "Escape") setEditingTab(null);
                        }}
                        onBlur={(e) => {
                          const v = e.target.value.trim();
                          if (v && v !== name && !tabNames.includes(v)) onRenameTab(name, v);
                          setEditingTab(null);
                        }}
                      />
                    ) : (
                      <button type="button" className="mg-name" onClick={() => setOpenChapterTab(open ? null : name)} title="Mostra i capitoli">
                        <strong>{name}</strong>
                        <small>
                          {chapters.length === 0
                            ? "corso vuoto"
                            : chapters.length + (chapters.length === 1 ? " capitolo" : " capitoli") + " · " + nodes.length + (nodes.length === 1 ? " bottone" : " bottoni") + " · " + pct + "%"}
                        </small>
                      </button>
                    )}

                    <span className="mg-pct">{pct}%</span>

                    <span className="mg-actions">
                      {name !== activeTab && (
                        <button type="button" title="Apri il corso" aria-label={"Apri " + name} onClick={() => onOpenTab(name)}>
                          <IconArrowRight />
                        </button>
                      )}
                      <button type="button" title="Rinomina" aria-label={"Rinomina " + name} onClick={() => setEditingTab(name)}>
                        <IconPencil />
                      </button>
                      <button
                        type="button"
                        className={"mg-delete" + (confirming ? " armed" : "")}
                        title={confirming ? "Clicca ancora per eliminare" : "Elimina il corso"}
                        aria-label={"Elimina " + name}
                        onClick={() => {
                          if (confirming) {
                            onDeleteTab(name);
                            setConfirmDelete(null);
                          } else {
                            setConfirmDelete(name);
                            setTimeout(() => setConfirmDelete((c) => (c === name ? null : c)), 4000);
                          }
                        }}
                      >
                        {confirming ? "✓" : <IconTrashSmall />}
                      </button>
                    </span>
                  </div>

                  {/* dettaglio: capitoli e bottoni del corso */}
                  {open && (
                    <div className="mg-detail">
                      {chapters.length === 0 ? (
                        <p className="cp-empty">Nessun capitolo: aprilo e crea il primo dal tasto ➕.</p>
                      ) : (
                        chapters.map((ch, i) => {
                          const chNodes = ch.nodes;
                          const chDone = (c) =>
                            c.nodes.length > 0 && c.nodes.every((n) => (levels[n.id] || 0) >= nodeMax(n));
                          const allDone = chNodes.length > 0 && chNodes.every((n) => (levels[n.id] || 0) >= nodeMax(n));
                          const firstUnfinished = chapters.findIndex((c) => !chDone(c));
                          const locked = firstUnfinished !== -1 && i > firstUnfinished;
                          return (
                            <div key={ch.id} className="mg-chapter">
                              <span className="mg-chapter-title">
                                {allDone ? "✓" : locked ? "🔒" : "▸"} Cap. {ch.num} · {ch.name}
                                {chNodes.length === 0 && <small> — vuoto</small>}
                              </span>
                              <div className="mg-nodes">
                                {chNodes.map((n) => {
                                  const teoria = n.nodeKind === "teoria";
                                  const max = nodeMax(n);
                                  const done = (levels[n.id] || 0) >= max;
                                  return (
                                    <span key={n.id} className={"mg-node " + (teoria ? "teoria" : "esercizio") + (done ? " done" : "")} title={(teoria ? "Teoria" : "Esercitazione") + " · " + max + " step"}>
                                      {teoria ? "📖" : "🔨"} {levels[n.id] || 0}/{max}
                                    </span>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <div className="settings-actions" style={{ marginTop: 14 }}>
          <button type="button" className="settings-btn green" onClick={onAddTab}>
            <IconPlus /> Aggiungi corso
          </button>
        </div>

        <p className="settings-note">
          Rinominare un corso cambia solo la tab: capitoli e progressi restano agganciati al corso.
          Eliminare un corso toglie anche tutti i suoi capitoli e i suoi progressi.
        </p>
      </div>
    </section>
  );
}

/* ---------- icone locali ---------- */
function IconBooks(p) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={"icon " + (p.className || "")} aria-hidden="true">
      <path d="M4 5.5h6v15H4z" />
      <path d="M10 5.5h6v15h-6" />
      <path d="M16 6.5l4 .9-2.6 13.8-4-.9" />
    </svg>
  );
}
function IconArrowRight(p) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={"icon " + (p.className || "")} aria-hidden="true">
      <path d="M4.5 12h15M13.5 6l6 6-6 6" />
    </svg>
  );
}
function IconPencil(p) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={"icon " + (p.className || "")} aria-hidden="true">
      <path d="M4.5 19.5l.9-3.6L16.8 4.5c.9-.9 2.3-.9 3.2 0l.5.5c.9.9.9 2.3 0 3.2L9.1 19.6l-4.6-.1z" />
      <path d="M14.5 6.8l2.7 2.7" />
    </svg>
  );
}
function IconTrashSmall() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="icon" aria-hidden="true">
      <path d="M4 6.5h16" />
      <path d="M9 6.5V4.8c0-.7.5-1.3 1.2-1.3h3.6c.7 0 1.2.6 1.2 1.3v1.7" />
      <path d="M6.5 6.5l1 12.2c.1 1 .9 1.8 2 1.8h5c1.1 0 1.9-.8 2-1.8l1-12.2" />
    </svg>
  );
}
