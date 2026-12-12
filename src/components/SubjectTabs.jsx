import { IconPlus } from "./icons";

/*
 * TAB MATERIE — sostituiscono i "corsi" di Duolingo:
 * una pill per ogni materia/hobby + il tondo ➕ per aggiungerne una.
 * Le tab funzionano: il click su una pill chiama onSelect(t) e la
 * tab attiva mostra il relativo programma.
 */
export default function SubjectTabs({ tabs, active, onSelect }) {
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
      <button type="button" className="tab add" aria-label="Aggiungi materia">
        <IconPlus />
      </button>
    </nav>
  );
}
