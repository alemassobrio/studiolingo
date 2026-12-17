import { useEffect, useRef, useState } from "react";

/*
 * CARD ANNOTAZIONI (R3) — si apre dal pulsante "annotazioni" accanto
 * a un bottone del percorso. Dentro: un campo di testo incassato con
 * il placeholder "annota le cose importanti!". La nota si SALVA a ogni
 * a capo (Enter): ogni riga conclusa diventa una voce della lista
 * sottostante (le più recenti in cima). La lista vive nel .json
 * dell'app (stato "notes" in App.jsx), agganciata all'id del nodo.
 *
 * exerciseName: nome del bottone (o default) per il titolo
 * notes:        stringhe già salvate (ordine di inserimento)
 * onSave(text): salva una nuova nota a ogni a capo
 * onClose:      chiude la card (X, sfondo o Esc)
 */
export default function NotePopup({ exerciseName, notes = [], onSave, onClose }) {
  const [draft, setDraft] = useState("");
  const inputRef = useRef(null);

  // Esc chiude la card
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // R3: a ogni a capo la riga scritta diventa una nota salvata
  const handleKeyDown = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const text = draft.trim();
    if (!text) return; // riga vuota: niente da salvare
    onSave(text);
    setDraft("");
  };

  return (
    <div className="popup-backdrop" onClick={onClose}>
      <div
        className="popup notes-popup"
        role="dialog"
        aria-modal="true"
        aria-label={"Annotazioni di " + exerciseName}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="popup-head">
          <h3>Annotazioni</h3>
          {/* chiusura rapida in alto a destra (come nel popup capitolo) */}
          <button
            type="button"
            className="popup-close"
            aria-label="Chiudi annotazioni"
            title="Chiudi"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        <p className="node-name-sub">{exerciseName}</p>

        {/* campo incassato: stile come gli altri div "rientrati" */}
        <input
          ref={inputRef}
          className="popup-input notes-input"
          type="text"
          placeholder="annota le cose importanti!"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label="Scrivi una nota: premi Invio per salvarla"
        />

        {notes.length > 0 && (
          <ul className="notes-list">
            {[...notes].reverse().map((note, i) => (
              <li key={notes.length - 1 - i}>
                <span className="note-bullet" aria-hidden="true" />
                {note}
              </li>
            ))}
          </ul>
        )}
        <p className="settings-note notes-hint">
          Ogni a capo salva una nuova nota. Le note compaiono nella tab
          "Grafici e progressi", ordinate per numero di esercitazione.
        </p>
      </div>
    </div>
  );
}
