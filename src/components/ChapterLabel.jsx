import { IconCheck, IconLock } from "./icons";

/*
 * ETICHETTA CAPITOLO — la scatolina "CAP. N · ..." del disegno.
 * status:   "active" in gioco · "done" completato (✓ verde) · "locked" bloccato (🔒 grigio)
 * style:    spostamento laterale sulla curva sinusoidale (variabile --x)
 * onRename: se presente l'etichetta diventa un bottone cliccabile
 *           (tocco → popup per cambiare il nome del capitolo)
 */
export default function ChapterLabel({ label, status = "active", style, onRename }) {
  const badge = status === "done" ? <IconCheck /> : status === "locked" ? <IconLock /> : null;
  const Tag = onRename ? "button" : "div";
  return (
    <Tag
      className={"chapter " + status + (onRename ? " editable" : "")}
      style={style}
      {...(onRename
        ? { type: "button", onClick: onRename, title: "Tocca per rinominare il capitolo" }
        : {})}
    >
      {badge}
      <span>{label}</span>
    </Tag>
  );
}
