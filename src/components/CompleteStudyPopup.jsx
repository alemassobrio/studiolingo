import { useEffect } from "react";
import { IconCheck } from "./icons";

/*
 * POPUP "HO COMPLETATO LO STUDIO" — si apre quando premi un nodo
 * del percorso (teoria o esercizio) non ancora completo. Il
 * contatore accanto al bottone avanza di UNO step solo se confermi
 * con il bottone verde; "Annulla" (o sfondo/Esc) chiude senza
 * toccare i progressi.
 *
 * nodeKind:          "teoria" | "esercizio" — per il titolo
 * progress / max:    step fatti e step totali del nodo (sottotitolo)
 * onConfirm:         "Ho completato lo studio" → il genitore fa avanzare il contatore
 * onClose:           chiude senza avanzare
 */
export default function CompleteStudyPopup({ nodeKind = "teoria", progress = 0, max = 1, onConfirm, onClose }) {
  // Esc chiude il popup
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const title = nodeKind === "esercizio" ? "Esercitazione" : "Teoria";
  return (
    <div className="popup-backdrop" onClick={onClose}>
      <div
        className="popup"
        role="dialog"
        aria-modal="true"
        aria-label="Completa studio"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="popup-head">
          <span className={"popup-badge " + nodeKind}><IconCheck /></span>
          <h3>{title}</h3>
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
