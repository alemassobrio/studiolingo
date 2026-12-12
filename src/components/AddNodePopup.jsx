import { useEffect } from "react";
import { IconBook, IconFlag, IconHammer, IconPlus } from "./icons";

/*
 * POPUP "AGGIUNGI" — modale che chiede cosa aggiungere in fondo
 * al sentiero:
 *   • teoria            → 📖 libro blu, 1 tap per completarlo
 *   • esercizio         → 🔨 martello rosso, 3 tap per completarlo
 *   • aggiungi capitolo → 🚩 nuovo separatore di capitolo vuoto
 *
 * onChoose(kind): scelta fatta (kind = "teoria" | "esercizio" | "capitolo")
 * onClose:        chiude senza aggiungere (sfondo o "Annulla", o tasto Esc)
 */
export default function AddNodePopup({ onChoose, onClose }) {
  // Esc chiude il popup
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="popup-backdrop" onClick={onClose}>
      <div
        className="popup"
        role="dialog"
        aria-modal="true"
        aria-label="Aggiungi"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="popup-head">
          <span className="popup-badge"><IconPlus /></span>
          <h3>Aggiungi</h3>
        </div>
        <p className="popup-sub">Cosa vuoi aggiungere al percorso?</p>

        <button type="button" className="choice teoria" onClick={() => onChoose("teoria")}>
          <span className="choice-icon"><IconBook /></span>
          <span className="choice-text">
            <strong>Teoria</strong>
            <small>1 lettura e il nodo diventa verde</small>
          </span>
        </button>

        <button type="button" className="choice esercizio" onClick={() => onChoose("esercizio")}>
          <span className="choice-icon"><IconHammer /></span>
          <span className="choice-text">
            <strong>Esercitazione</strong>
            <small>3 allenamenti per completarlo</small>
          </span>
        </button>

        <button type="button" className="choice capitolo" onClick={() => onChoose("capitolo")}>
          <span className="choice-icon"><IconFlag /></span>
          <span className="choice-text">
            <strong>Aggiungi capitolo</strong>
            <small>Un nuovo capitolo in fondo al percorso</small>
          </span>
        </button>

        <button type="button" className="popup-cancel" onClick={onClose}>
          Annulla
        </button>
      </div>
    </div>
  );
}
