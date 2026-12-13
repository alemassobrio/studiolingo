import { IconCheck, IconLock } from "./icons";

/*
 * ETICHETTA CAPITOLO — la scatolina "CAP. N · ..." del disegno.
 * status:   "active" in gioco · "done" completato (✓ verde) · "locked" bloccato (🔒 grigio)
 * style:    spostamento laterale sulla curva sinusoidale (variabile --x)
 * onOpen:   se presente l'etichetta diventa un bottone cliccabile —
 *           SEMPRE, anche bloccato/completato: il tocco apre il popup
 *           di gestione (nome, disposizione lezioni, aggiungi bottoni)
 */
export default function ChapterLabel({ label, status = "active", style, onOpen }) {
  const badge = status === "done" ? <IconCheck /> : status === "locked" ? <IconLock /> : null;
  // il bottone è SEMPRE un <button type="button"> (anche senza onOpen:
  // disabilitato) così lo stato "premi 3D" e il click non dipendono
  // mai dall'ordine di rendering; la pressione non "salta" la curva --x
  return (
    <button
      type="button"
      className={"chapter " + status + (onOpen ? " editable" : "")}
      style={style}
      disabled={!onOpen}
      onClick={onOpen}
      title={onOpen ? "Tocca per gestire il capitolo" : undefined}
    >
      {badge}
      <span>{label}</span>
    </button>
  );
}
