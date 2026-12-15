import { STATUS_LABELS, STATUS_COLORS, topicStatus, nextStatus } from "../objectives";

/*
 * QUESTIONARIO DI AUTOVALUTAZIONE — elenco di argomenti con una
 * checkbox a TRE STATI per ciascuno. La checkbox si cicla al click:
 *
 *   blu (non spuntata)  → "todo"     argomento non ancora affrontato
 *   verde (spuntata)    → "mastered" argomento capito/padroneggiato
 *   gialla (spuntata)   → "review"   argomento visto ma da rivedere
 *
 * Stesso componente in due contesti:
 *   • consultazione (popup capitolo in Home): solo click sulla
 *     checkbox per cambiare stato;
 *   • gestione (Gestione corsi): in più il tasto ✕ per eliminare
 *     l'argomento (onRemove).
 *
 * Props:
 *   topics:      [{ id, text, status? }] — status assente = "todo"
 *   onSetStatus?(topicId, status)  cambia stato (assente = sola lettura)
 *   onRemove?(topicId)             mostra il tasto elimina (gestione)
 */
export default function TopicChecklist({ topics, onSetStatus, onRemove }) {
  if (!topics || topics.length === 0) return null;

  return (
    <ul className="obj-list">
      {topics.map((t) => {
        const status = topicStatus(t);
        const label = STATUS_LABELS[status];
        const clickable = Boolean(onSetStatus);
        const box = (
          <span
            className={"obj-check " + status}
            style={{ "--obj-c": STATUS_COLORS[status] }}
            aria-hidden="true"
          >
            {/* il "check" compare solo negli stati spuntati */}
            {status !== "todo" && (
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M4.5 12.5 10 18 19.5 6.5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </span>
        );
        return (
          <li key={t.id} className={"obj-item " + status}>
            {clickable ? (
              <button
                type="button"
                className="obj-check-btn"
                aria-label={t.text + " — " + label + ". Clicca per cambiare stato."}
                title={label + " — clicca per cambiare stato"}
                aria-pressed={status !== "todo"}
                onClick={() => onSetStatus(t.id, nextStatus(status))}
              >
                {box}
              </button>
            ) : (
              box
            )}
            <span className="obj-text">{t.text}</span>
            <span className="sr-only">{label}</span>
            {onRemove && (
              <button
                type="button"
                className="obj-remove"
                aria-label={"Elimina argomento: " + t.text}
                title="Elimina argomento"
                onClick={() => onRemove(t.id)}
              >
                ✕
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

// legenda dei tre colori, mostrata sopra il questionario
export function TopicLegend() {
  return (
    <div className="obj-legend" aria-hidden="true">
      <span><i style={{ background: STATUS_COLORS.mastered }} /> capito</span>
      <span><i style={{ background: STATUS_COLORS.review }} />da rivedere</span>
      <span><i style={{ background: STATUS_COLORS.todo }} />non affrontato</span>
    </div>
  );
}
