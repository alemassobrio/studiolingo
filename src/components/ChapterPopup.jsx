import { useEffect, useState } from "react";
import { IconBook, IconDown, IconFlag, IconHammer, IconPlus, IconUp } from "./icons";
import { nodeMax } from "./nodeColors";

/*
 * POPUP GESTIONE CAPITOLO — si apre toccando QUALUNQUE etichetta di
 * capitolo (bloccato o sbloccato: tutte restano cliccabili). Permette di:
 *   • modificare il NOME del capitolo (campo testo + "Salva nome");
 *   • modificare la DISPOSIZIONE DELLE LEZIONI: i bottoni teoria ed
 *     esercizio del capitolo si spostano in su/giù con le frecce ▲▼;
 *   • AGGIUNGERE UN NUOVO BOTTONE dentro questo capitolo (si apre il
 *     popup "Aggiungi" con la scelta del tipo e del numero di step).
 *
 * chapter:            { num, name, nodes } del capitolo da gestire
 * onRename(name):     nome confermato (il numero del capitolo resta)
 * onMove(index, dir): sposta la lezione i-esima di dir (-1 su / +1 giu)
 * onAddNode():        chiede al genitore di aprire il popup "Aggiungi"
 *                     con questo capitolo come destinazione
 * onClose:            chiude il popup (sfondo, "Chiudi" o tasto Esc)
 */
export default function ChapterPopup({ chapter, onRename, onMove, onAddNode, onClose }) {
  const [name, setName] = useState(chapter.name);

  // Esc chiude il popup
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const cleanName = name.trim();
  // "Salva nome" attivo solo se il nome e' stato davvero cambiato
  const canSave = cleanName.length > 0 && cleanName !== chapter.name;

  return (
    <div className="popup-backdrop" onClick={onClose}>
      <div
        className="popup chapter-popup"
        role="dialog"
        aria-modal="true"
        aria-label={"Gestisci Cap. " + chapter.num + " - " + chapter.name}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="popup-head">
          <span className="popup-badge capitolo"><IconFlag /></span>
          <h3>Capitolo {chapter.num}</h3>
        </div>
        <p className="popup-sub">
          Rinomina il capitolo, riordina le sue lezioni o aggiungi nuovi bottoni.
        </p>

        <label className="cp-label" htmlFor="cp-name">Nome del capitolo</label>
        <input
          id="cp-name"
          className="popup-input"
          type="text"
          value={name}
          maxLength={40}
          placeholder={chapter.name}
          aria-label="Nome del capitolo"
          onChange={(e) => setName(e.target.value)}
        />
        <button
          type="button"
          className="popup-save cp-save"
          disabled={!canSave}
          onClick={() => onRename(cleanName)}
        >
          Salva nome
        </button>

        <div className="cp-section">
          <span className="cp-section-title">Lezioni del capitolo</span>
          {chapter.nodes.length === 0 ? (
            <p className="cp-empty">Nessuna lezione: aggiungi il primo bottone qui sotto.</p>
          ) : (
            <ul className="cp-node-list">
              {chapter.nodes.map((node, i) => {
                const teoria = node.nodeKind === "teoria";
                const Icon = teoria ? IconBook : IconHammer;
                return (
                  <li key={node.id} className={"cp-node " + (teoria ? "teoria" : "esercizio")}>
                    <span className="cp-node-icon"><Icon /></span>
                    <span className="cp-node-text">
                      <strong>{teoria ? "Teoria" : "Esercitazione"}</strong>
                      <small>{nodeMax(node)} step dal colore di partenza al verde</small>
                    </span>
                    <span className="cp-move">
                      <button
                        type="button"
                        aria-label="Sposta la lezione in alto"
                        title="Sposta in alto"
                        disabled={i === 0}
                        onClick={() => onMove(i, -1)}
                      >
                        <IconUp />
                      </button>
                      <button
                        type="button"
                        aria-label="Sposta la lezione in basso"
                        title="Sposta in basso"
                        disabled={i === chapter.nodes.length - 1}
                        onClick={() => onMove(i, 1)}
                      >
                        <IconDown />
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <button type="button" className="cp-add" onClick={onAddNode}>
            <IconPlus />
            <span>Aggiungi un bottone in questo capitolo</span>
          </button>
        </div>

        <button type="button" className="popup-cancel" onClick={onClose}>
          Chiudi
        </button>
      </div>
    </div>
  );
}
