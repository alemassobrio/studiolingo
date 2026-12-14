import { useState } from "react";
import { nodeMax } from "./nodeColors";

/* ---------- SEZIONE MANAGEMENT PROGETTI ----------
   Pannello della voce omonima della bottom nav: gestisce i CORSI
   (le tab in alto). Per ogni corso mostra:
     • capitoli totali, nodi, step totali e % di completamento;
     • rinomina ed elimina il corso (pillole di testo, stesse fisiche
       di squish degli altri tasti);
     • apre il corso (vai alla tab) e ne mostra i capitoli in elenco
       con l'anteprima dei bottoni (pallino azzurro teoria / corallo
       esercizio, con i loro step) e lo stato (dichiarato in sr-only).
   In fondo: "Aggiungi corso" (jelly coral, solo testo). */
export function ManagementSection({ programs, levels = {}, activeTab, onAddTab, onRenameTab, onDeleteTab, onOpenTab }) {
  const [editingTab, setEditingTab] = useState(null); // nome del corso in rinomina
  const [confirmDelete, setConfirmDelete] = useState(null); // nome in attesa di conferma
  const [openChapterTab, setOpenChapterTab] = useState(activeTab); // accordione espansa

  const tabNames = Object.keys(programs);

  // un capitolo è completo se ha almeno un nodo e tutti sono verdi
  const isChapterDone = (c) =>
    c.nodes.length > 0 && c.nodes.every((n) => (levels[n.id] || 0) >= nodeMax(n));

  // indice del primo capitolo non completato (calcolato una sola volta):
  // i capitoli successivi restano bloccati finché non si completa
  // il corrente — stessa regola del sentiero in App.jsx
  return (
    <section className="settings mg" aria-label="Management progetti">

      {/* ---------- PANNELLO RIASSUNTIVO ---------- */}
      <header className="mg-hero">
        <div className="mg-hero-text">
          <h2>I tuoi corsi</h2>
          <p>Rinomina, apri o elimina i corsi. Ogni corso ha il suo programma di capitoli e bottoni.</p>
        </div>
        <div className="mg-stats">
          <div className="mg-stat">
            <span className="mg-stat-num">{tabNames.length}</span>
            <span className="mg-stat-label">{tabNames.length === 1 ? "corso" : "corsi"}</span>
          </div>
          <div className="mg-stat">
            <span className="mg-stat-num">{tabNames.reduce((s, n) => s + (programs[n] || []).length, 0)}</span>
            <span className="mg-stat-label">capitoli</span>
          </div>
          <div className="mg-stat">
            <span className="mg-stat-num">{tabNames.reduce((s, n) => s + (programs[n] || []).reduce((k, c) => k + c.nodes.length, 0), 0)}</span>
            <span className="mg-stat-label">bottoni</span>
          </div>
        </div>
      </header>

      {tabNames.length === 0 ? (
        <div className="mg-empty">
          <strong>Nessun corso</strong>
          <p>Aggiungine uno qui sotto per iniziare il tuo primo percorso.</p>
        </div>
      ) : (
        <ul className="mg-list">
          {tabNames.map((name) => {
            const chapters = programs[name] || [];
            // un solo passaggio sui nodi: step totali e step fatti
            let totalSteps = 0;
            let doneSteps = 0;
            let nodeCount = 0;
            for (const c of chapters)
              for (const n of c.nodes) {
                const max = nodeMax(n);
                nodeCount++;
                totalSteps += max;
                doneSteps += Math.min(levels[n.id] || 0, max);
              }
            const pct = totalSteps === 0 ? 0 : Math.round((doneSteps / totalSteps) * 100);
            // primo capitolo non completato (una sola volta per corso)
            const firstUnfinished = chapters.findIndex((c) => !isChapterDone(c));

            const renaming = editingTab === name;
            const confirming = confirmDelete === name;
            const open = openChapterTab === name;

            return (
              <li key={name} className={"mg-item" + (name === activeTab ? " active" : "") + (open ? " open" : "")}>
                <div className="mg-row">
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
                    <button type="button" className="mg-name" onClick={() => setOpenChapterTab(open ? null : name)} aria-expanded={open} title="Mostra i capitoli">
                      <span className="mg-name-line">
                        <strong>{name}</strong>
                        {name === activeTab && <span className="mg-badge-active">attivo</span>}
                      </span>
                      <small>
                        {chapters.length === 0
                          ? "Corso vuoto — crea il primo capitolo"
                          : chapters.length + (chapters.length === 1 ? " capitolo" : " capitoli") + " · " + nodeCount + (nodeCount === 1 ? " bottone" : " bottoni")}
                      </small>
                    </button>
                  )}

                  <span className={"mg-pct" + (pct === 100 ? " full" : "")}>{pct}%</span>

                  <span className="mg-actions">
                    {name !== activeTab && (
                      <button type="button" className="mg-open" title="Apri il corso" aria-label={"Apri " + name} onClick={() => onOpenTab(name)}>
                        Apri
                      </button>
                    )}
                    <button type="button" title="Rinomina" aria-label={"Rinomina " + name} onClick={() => setEditingTab(name)}>
                      Rinomina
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
                      {confirming ? "Conferma" : "Elimina"}
                    </button>
                  </span>
                </div>

                {/* mini barra di avanzamento del corso */}
                <div className="mg-bar" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={"Completamento di " + name}>
                  <div className="mg-bar-fill" style={{ width: pct + "%" }} />
                </div>

                {/* dettaglio: capitoli e bottoni del corso */}
                {open && (
                  <div className="mg-detail">
                    {chapters.length === 0 ? (
                      <p className="cp-empty">Nessun capitolo: apri il corso e creane uno dal bottone "Aggiungi".</p>
                    ) : (
                      chapters.map((ch, i) => {
                        const chNodes = ch.nodes;
                        const allDone = isChapterDone(ch);
                        const locked = firstUnfinished !== -1 && i > firstUnfinished;
                        const chPct = chNodes.length === 0 ? 0 :
                          Math.round((chNodes.reduce((s, n) => s + Math.min(levels[n.id] || 0, nodeMax(n)), 0) /
                            chNodes.reduce((s, n) => s + nodeMax(n), 0)) * 100);
                        return (
                          <div key={ch.id} className={"mg-chapter" + (allDone ? " done" : locked ? " locked" : "")}>
                            <div className="mg-chapter-head">
                              <span className="mg-chapter-num">{ch.num}</span>
                              <span className="mg-chapter-title">
                                {ch.name}
                                {chNodes.length === 0 && <small> — vuoto</small>}
                              </span>
                              {/* stato del capitolo: solo testo per screen reader */}
                              <span className="sr-only">
                                {allDone ? "Completato" : locked ? "Bloccato" : "In corso"}
                              </span>
                            </div>
                            <div className="mg-nodes">
                              {chNodes.map((n) => {
                                const teoria = n.nodeKind === "teoria";
                                const max = nodeMax(n);
                                const done = (levels[n.id] || 0) >= max;
                                return (
                                  <span key={n.id} className={"mg-node " + (teoria ? "teoria" : "esercizio") + (done ? " done" : "")} title={(teoria ? "Teoria" : "Esercitazione") + " · " + max + " step"}>
                                    <span className="candy-dot mini" aria-hidden="true" />
                                    <b>{levels[n.id] || 0}/{max}</b>
                                    <span className="sr-only">{(teoria ? "Teoria" : "Esercitazione") + ": " + (levels[n.id] || 0) + " su " + max + " step"}</span>
                                  </span>
                                );
                              })}
                            </div>
                            {chNodes.length > 0 && (
                              <div className="mg-chapter-bar"><div className="mg-chapter-bar-fill" style={{ width: chPct + "%" }} /></div>
                            )}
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

      <div className="mg-footer">
        <button type="button" className="settings-btn j-coral" onClick={onAddTab}>
          Aggiungi corso
        </button>
        <p className="settings-note">
          Rinominare un corso cambia solo la tab: capitoli e progressi restano agganciati al corso.
          Eliminare un corso toglie anche tutti i suoi capitoli e i suoi progressi.
        </p>
      </div>
    </section>
  );
}
