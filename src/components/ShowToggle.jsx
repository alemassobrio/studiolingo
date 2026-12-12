/*
 * TOGGLE "MODALITÀ MODIFICA" — interruttore a levetta in stile
 * Duolingo, accanto al tasto RESET.
 * checked=true  → modalità MODIFICA: compare il tasto ➕ "Aggiungi";
 * checked=false → modalità VISUALIZZAZIONE: compare il pulsante REGALO (viola).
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
      title={checked ? "Modalità modifica: attiva (➕ Aggiungi visibile)" : "Modalità visualizzazione (🎁 Regalo visibile)"}
      className={"toggle" + (checked ? " on" : "")}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-knob" />
      </span>
    </button>
  );
}
