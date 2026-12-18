/*
 * PULSANTE REGALO — compare in coda al sentiero quando il toggle
 * accanto al RESET nasconde il tasto "Aggiungi nodo".
 * Stessa pillola jelly del ➕ ma bubblegum: solo la parola, nessun
 * simbolo. Usa il meccanismo "squish" condiviso con tutti gli altri
 * tasti (schiacciamento + rimbalzo con molla).
 *
 * locked: il premio non è ancora assegnato (o è già stato riscosso) →
 * il bottone resta GRIGIO e disabilitato invece di promettere un
 * errore al click; la spiegazione sta nel title/aria-label.
 */
export default function GiftButton({ onClick, locked = false, lockedLabel = "Premio bloccato", lockedTitle }) {
  return (
    <div className="gift-node">
      <button
        type="button"
        className={"path-cta " + (locked ? "gift-locked" : "j-bubble")}
        aria-label={locked ? lockedLabel : "Ricompensa"}
        title={locked ? lockedTitle || lockedLabel : "Il premio del corso"}
        disabled={locked}
        onClick={locked ? undefined : onClick}
      >
        {locked ? lockedLabel : "Ricompensa!"}
      </button>
    </div>
  );
}
