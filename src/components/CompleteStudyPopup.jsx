import { useEffect, useState } from "react";

/*
 * POPUP "HO COMPLETATO LO STUDIO" — si apre quando premi un nodo
 * del percorso (teoria o esercizio) non ancora completo. Gli step
 * (ora letti dai LED dentro al bottone) avanzano di UNO solo se
 * confermi; "Annulla" (o sfondo/Esc) chiude senza toccare i progressi.
 *
 * R2: il TITOLO del popup è il nome del bottone in un div incassato
 * (stile "rientrato" come gli altri campi): la larghezza segue il
 * testo e, se supera la card, il testo va a capo. Cliccandolo si
 * rinomina il bottone (onRename): il nome è persistente e si vede
 * anche nella scritta sopra il bottone nel sentiero.
 *
 * exerciseName:      nome corrente del bottone (o default generato)
 * progress / max:    step fatti e step totali del nodo (sottotitolo)
 * onConfirm:         "Ho completato lo studio" → il genitore fa avanzare gli step
 * onRename(name):    salva il nuovo nome (persistente nel .json)
 * onClose:           chiude senza avanzare
 */
export default function CompleteStudyPopup({ nodeKind = "teoria", exerciseName, progress = 0, max = 1, onConfirm, onRename, onClose }) {
  // Esc chiude il popup
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // R2: stato di rinomina del titolo — click sul div → campo testo
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(exerciseName || "");

  const commitRename = () => {
    const clean = draft.trim();
    setEditing(false);
    if (clean && onRename) onRename(clean);
  };
  return (
    <div className="popup-backdrop" onClick={onClose}>
      <div
        className="popup"
        role="dialog"
        aria-modal="true"
        aria-label="Completa studio"
        onClick={(e) => e.stopPropagation()}
      >
        {/* R2: titolo = nome del bottone, in div incassato e rinominabile */}
        <div className="popup-head node-name-head">
          {editing ? (
            <input
              className="popup-input node-name-input"
              type="text"
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitRename();
                if (e.key === "Escape") { setEditing(false); setDraft(exerciseName || ""); }
              }}
              onBlur={commitRename}
              aria-label="Nome del bottone"
            />
          ) : (
            <button
              type="button"
              className="node-name-title"
              title="Clicca per rinominare"
              onClick={() => { setDraft(exerciseName || ""); setEditing(true); }}
            >
              {exerciseName}
            </button>
          )}
        </div>
        <p className="popup-sub">
          Hai completato lo studio di questo nodo? Il contatore avanzerà da {progress}/{max} a {Math.min(progress + 1, max)}/{max}.
        </p>

        <button type="button" className="popup-save study-confirm" onClick={onConfirm}>
          Ho completato lo studio
        </button>

        <button type="button" className="popup-cancel" onClick={onClose}>
          Annulla
        </button>
      </div>
    </div>
  );
}
