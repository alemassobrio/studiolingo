/*
 * ETICHETTA CAPITOLO — il banner argilla "CAP. N · ..." del sentiero.
 * Solo testo: lo stato vive nel colore del banner e del bordo
 * (bubble = corrente, teal = completato, grigio = bloccato) ed è
 * dichiarato in sr-only per gli screen reader (niente simboli).
 *
 * status:   "active" in gioco · "done" completato · "locked" bloccato
 * style:    spostamento laterale sulla curva sinusoidale (variabile --x)
 * onOpen:   se presente l'etichetta diventa un bottone cliccabile —
 *           SEMPRE, anche bloccato/completato: il tocco apre il popup
 *           di gestione (nome, disposizione lezioni, aggiungi bottoni)
 */
export default function ChapterLabel({ label, status = "active", style, onOpen }) {
  // il bottone è SEMPRE un <button type="button"> (anche senza onOpen:
  // disabilitato) così lo stato "squish" e il click non dipendono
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
      {status !== "active" && (
        <span className="sr-only">{status === "done" ? "Completato. " : "Bloccato. "}</span>
      )}
      <span>{label}</span>
    </button>
  );
}
