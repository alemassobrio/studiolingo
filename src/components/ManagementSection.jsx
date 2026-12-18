import { useState } from "react";
import { nodeMax } from "./nodeColors";

/* ---------- SEZIONE MANAGEMENT PROGETTI ----------
   Pannello della voce omonima della bottom nav: gestisce i CORSI
   (le tab in alto). Per ogni corso mostra:
     • capitoli totali, nodi, step totali e % di completamento;
     • elimina il corso (bottone tondo con cestino, doppia pressione
       per confermare) e lo modifica (bottone tondo con matita);
       i bottoni d'azione sono grandi e comodi da premere da telefono.
       Il titolo del corso occupa almeno meta' della larghezza della
       card (max 2 righe, ellipsis) e resta leggibile anche con nomi
       lunghi; la progress bar sottostante resta invariata.
     • apre il corso (vai alla tab) e ne mostra i capitoli in elenco
       con l'anteprima dei bottoni (pallino azzurro teoria / corallo
       esercizio, con i loro step) e lo stato (dichiarato in sr-only).
   In fondo: "Aggiungi corso" (jelly coral, solo testo). */
export function ManagementSection({ programs, levels = {}, activeTab, onAddTab, onDeleteTab, onManageTab, onOpenTab }) {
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
          <p>Modifica o elimina i corsi. Ogni corso ha il suo programma di capitoli e lezioni.</p>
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
            <span className="mg-stat-label">lezioni</span>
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

            const confirming = confirmDelete === name;
            const open = openChapterTab === name;

            return (
              <li key={name} className={"mg-item" + (name === activeTab ? " active" : "") + (open ? " open" : "")}>
                <div className="mg-row">
                  <button type="button" className="mg-name" onClick={() => setOpenChapterTab(open ? null : name)} aria-expanded={open} title="Mostra i capitoli">
                    <span className="mg-name-line">
                      <strong>{name}</strong>
                      {name === activeTab && <span className="mg-badge-active">attivo</span>}
                    </span>
                    <small>
                      {chapters.length === 0
                        ? "Corso vuoto — crea il primo capitolo"
                        : chapters.length + (chapters.length === 1 ? " capitolo" : " capitoli") + " · " + nodeCount + (nodeCount === 1 ? " lezione" : " lezioni")}
                    </small>
                  </button>

                  <span className={"mg-pct" + (pct === 100 ? " full" : "")}>{pct}%</span>

                  <span className="mg-actions">
                    {/* apre la card modale di gestione: lì si rinomina, riordina
                        e si completa il corso — matita instead di "Modifica" */}
                    <button type="button" className="mg-icon-btn mg-edit" title="Modifica il corso" aria-label={"Modifica " + name} onClick={() => onManageTab?.(name)}>
                      {/* matita */}
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                        <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      className={"mg-icon-btn mg-delete" + (confirming ? " armed" : "")}
                      title={confirming ? "Clicca ancora per eliminare" : "Elimina il corso"}
                      aria-label={confirming ? "Conferma: elimina " + name : "Elimina " + name}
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
                      {/* cestino */}
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                        <path d="M3 6h18" />
                        <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                        <path d="M10 11v6" />
                        <path d="M14 11v6" />
                      </svg>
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
