import { useState } from "react";
import { IconPlus } from "./icons";

/*
 * POPUP "NUOVO CORSO" — chiede il nome della nuova tab (corso).
 * nameTaken: array dei nomi gia' in uso → il bottone resta disabilitato
 *            finche' il nome non e' vuoto e nuovo.
 * onCreate(name): nome confermato · onClose: annulla (sfondo o "Annulla")
 */
export function NewTabPopup({ nameTaken = [], onCreate, onClose }) {
  const [name, setName] = useState("");

  const clean = name.trim();
  const canCreate = clean.length > 0 && !nameTaken.includes(clean);

  return (
    <div className="popup-backdrop" onClick={onClose}>
      <div
        className="popup"
        role="dialog"
        aria-modal="true"
        aria-label="Nuovo corso"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="popup-head">
          <span className="popup-badge"><IconPlus /></span>
          <h3>Nuovo corso</h3>
        </div>
        <p className="popup-sub">
          Dai un nome alla nuova tab: il corso nasce vuoto e ci metti
          dentro capitoli e bottoni come gli altri.
        </p>

        <label className="cp-label" htmlFor="tab-name">Nome del corso</label>
        <input
          id="tab-name"
          className="popup-input"
          type="text"
          value={name}
          maxLength={24}
          placeholder="Es. Francese, Chitarra…"
          aria-label="Nome del corso"
          autoFocus
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && canCreate) onCreate(clean);
          }}
        />
        {clean && nameTaken.includes(clean) && (
          <p className="step-hint" style={{ color: "var(--red-dark)" }}>
            Esiste già un corso con questo nome.
          </p>
        )}

        <div className="popup-actions">
          <button type="button" className="popup-cancel" onClick={onClose}>
            Annulla
          </button>
          <button type="button" className="popup-save" disabled={!canCreate} onClick={() => onCreate(clean)}>
            Crea corso
          </button>
        </div>
      </div>
    </div>
  );
}

