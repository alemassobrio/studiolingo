import { IconCheck } from "./icons";

/*
 * TOAST — notifica-banner in alto allo schermo (es. "Capitolo
 * completato!"). App lo mostra e lo nasconde dopo pochi secondi.
 * title: testo principale · text: riga secondaria (facoltativa)
 */
export default function Toast({ title, text }) {
  return (
    <div className="toast" role="status">
      <span className="toast-icon"><IconCheck /></span>
      <span className="toast-body">
        <strong>{title}</strong>
        {text && <small>{text}</small>}
      </span>
    </div>
  );
}
