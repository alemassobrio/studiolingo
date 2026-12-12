import { useEffect, useRef, useState } from "react";
import { IconCheck } from "./icons";

/*
 * POPUP NOME CAPITOLO — modale con campo di testo. Si chiude con Esc,
 * clic sullo sfondo o "Annulla"; "Salva" (o Invio) conferma il nome
 * (mai vuoto: Salva è disabilitato).
 * Si usa sia per RINOMINARE sia per BATTEZZARE il primo capitolo.
 *
 * currentName: nome attuale ("" = nuovo capitolo: campo vuoto)
 * title:       titolo del popup (default "Rinomina capitolo")
 * onSave(name): nome confermato
 * onClose:      chiude senza salvare
 */
export default function ChapterEditPopup({ currentName = "", title = "Rinomina capitolo", onSave, onClose }) {
  const [name, setName] = useState(currentName);
  const inputRef = useRef(null);

  // apre con il testo già selezionato: basta scrivere per sostituire
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  // Esc chiude il popup
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = (e) => {
    e.preventDefault();
    const clean = name.trim();
    if (clean) onSave(clean);
  };

  return (
    <div className="popup-backdrop" onClick={onClose}>
      <form
        className="popup"
        role="dialog"
        aria-modal="true"
        aria-label="Rinomina capitolo"
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
      >
        <div className="popup-head">
          <span className="popup-badge"><IconCheck /></span>
          <h3>{title}</h3>
        </div>
        <p className="popup-sub">
          {currentName ? "Come si chiama questo capitolo?" : "Dai un nome al nuovo capitolo."}
        </p>

        <input
          ref={inputRef}
          className="popup-input"
          type="text"
          value={name}
          maxLength={40}
          placeholder={currentName || "Dai un nome al capitolo"}
          aria-label="Nome del capitolo"
          onChange={(e) => setName(e.target.value)}
        />

        <div className="popup-actions">
          <button type="button" className="popup-cancel" onClick={onClose}>
            Annulla
          </button>
          <button type="submit" className="popup-save" disabled={!name.trim()}>
            Salva
          </button>
        </div>
      </form>
    </div>
  );
}
