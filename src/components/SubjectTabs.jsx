import { IconPlus } from "./icons";
import { NewTabPopup } from "./NewTabPopup";

/*
 * TAB MATERIE — sostituiscono i "corsi" di Duolingo:
 * una pill per ogni materia/hobby + il tondo ➕ per aggiungerne una.
 * Le tab sono PIENE: il click su una pill chiama onSelect(t) e mostra
 * il relativo programma (anche quelle vuote: "Dai un nome al capitolo");
 * il ➕ chiama onAddTab() → App apre il popup per il nome del nuovo corso.
 */
export default function SubjectTabs({ tabs, active, onSelect, onAddTab }) {
  return (
    <nav className="tabs" aria-label="Materie">
      {tabs.map((t) => (
        <button
          key={t}
          type="button"
          className={"tab" + (t === active ? " active" : "")}
          aria-current={t === active ? "page" : undefined}
          onClick={onSelect ? () => onSelect(t) : undefined}
        >
          {t}
        </button>
      ))}
      <button
        type="button"
        className="tab add"
        aria-label="Aggiungi corso"
        title="Aggiungi un nuovo corso"
        onClick={onAddTab}
      >
        <IconPlus />
      </button>
    </nav>
  );
}

export { NewTabPopup };
