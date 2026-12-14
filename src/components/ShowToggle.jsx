/*
 * TOGGLE "MODALITÀ MODIFICA" — interruttore a levetta d'argilla,
 * accanto al tasto RESET.
 * checked=true  → modalità MODIFICA: compare il bottone "Aggiungi";
 * checked=false → modalità VISUALIZZAZIONE: compare il bottone "Ricompensa!".
 *
 * onChange(next): il genitore aggiorna lo stato.
 */
export default function ShowToggle({ checked, onChange }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label="Modalità modifica"
      title={checked
        ? "Modalità modifica: attiva (bottone Aggiungi visibile)"
        : "Modalità visualizzazione (bottone Ricompensa visibile)"}
      className={"toggle" + (checked ? " on" : "")}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-knob" />
      </span>
    </button>
  );
}
