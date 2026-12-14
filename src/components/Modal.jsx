import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/*
 * MODALE RIUTILIZZABILE — card in overlay renderizzata in un PORTAL
 * su document.body (niente problemi di z-index / stacking context).
 *
 * Garantisce:
 *   • chiusura con Esc, clic sullo sfondo o pulsante ✕;
 *   • FOCUS TRAP: Tab / Shift+Tab restano dentro la card (WAI-ARIA);
 *   • ripristino del focus all'elemento che ha aperto la modale;
 *   • scroll del body bloccato mentre è aperta;
 *   • animazione di apertura/chiusura (fade + scale), disattivata
 *     se l'utente preferisce "riduci movimenti" (prefers-reduced-motion).
 *
 * title:    stringa usata come aria-label della finestra
 * subtitle: riga di contesto opzionale sotto il titolo
 * wide:     card più larga (per contenuti densi come la gestione corso)
 * onClose:  chiamata DOPO l'animazione di uscita (o subito se ridotta)
 */

const FOCUSABLE_SELECTOR = [
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "a[href]",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

const EXIT_MS = 180; // deve coincidere con la durata di .modal-* .closing

/** true se l'elemento è realmente visibile (per ignorare nodi nascosti) */
const isVisible = (el) => el.getClientRects().length > 0;

export default function Modal({ title, subtitle, wide = false, onClose, children }) {
  const cardRef = useRef(null);
  const restoreFocusRef = useRef(null);
  const [closing, setClosing] = useState(false);

  const requestClose = useCallback(() => setClosing(true), []);

  // al mount: memorizza il focus, blocca lo scroll; allo smontaggio: ripristina
  useEffect(() => {
    restoreFocusRef.current = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
      const el = restoreFocusRef.current;
      if (el && typeof el.focus === "function") el.focus();
    };
  }, []);

  // apertura: porta il focus dentro la card (elemento [data-autofocus] o primo)
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const target =
      card.querySelector("[data-autofocus]") ||
      [...card.querySelectorAll(FOCUSABLE_SELECTOR)].find(isVisible);
    if (target) target.focus();
  }, []);

  // chiusura animata: dopo EXIT_MS avvisa il genitore
  useEffect(() => {
    if (!closing) return undefined;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      onClose();
      return undefined;
    }
    const t = setTimeout(onClose, EXIT_MS);
    return () => clearTimeout(t);
  }, [closing, onClose]);

  // Esc per chiudere + focus trap su Tab (listener in capture: vince su input esterni)
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        requestClose();
        return;
      }
      if (e.key !== "Tab" || !cardRef.current) return;
      const nodes = [...cardRef.current.querySelectorAll(FOCUSABLE_SELECTOR)].filter(isVisible);
      if (nodes.length === 0) {
        e.preventDefault();
        return;
      }
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      const inside = cardRef.current.contains(active);
      if (e.shiftKey) {
        if (!inside || active === first) {
          e.preventDefault();
          last.focus();
        }
      } else if (!inside || active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [requestClose]);

  return createPortal(
    <div
      className={"modal-backdrop" + (closing ? " closing" : "")}
      onClick={requestClose} /* clic sullo sfondo = chiudi */
    >
      <div
        ref={cardRef}
        className={"modal-card" + (wide ? " wide" : "") + (closing ? " closing" : "")}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()} /* clic dentro la card: non chiudere */
      >
        <div className="modal-head">
          <div className="modal-titles">
            <h3>{title}</h3>
            {subtitle ? <p className="modal-subtitle">{subtitle}</p> : null}
          </div>
          <button
            type="button"
            className="modal-close"
            aria-label="Chiudi finestra"
            title="Chiudi (Esc)"
            onClick={requestClose}
          >
            ✕
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>,
    document.body
  );
}
