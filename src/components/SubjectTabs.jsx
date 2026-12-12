import { IconPlus } from "./icons";

/*
 * TAB MATERIE — sostituiscono i "corsi" di Duolingo:
 * una pill per ogni materia/hobby + il tondo ➕ per aggiungerne una.
 * (Solo interfaccia: il click non fa ancora nulla.)
 */
export default function SubjectTabs({ tabs, active }) {
  return (
    <nav className="tabs" aria-label="Materie">
      {tabs.map((t) => (
        <button
          key={t}
          type="button"
          className={"tab" + (t === active ? " active" : "")}
          aria-current={t === active ? "page" : undefined}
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
