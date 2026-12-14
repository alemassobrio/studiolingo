/*
 * TOAST — notifica-banner in alto allo schermo (es. "Capitolo
 * completato!"). Argilla con bordo teal, solo testo: nessun simbolo.
 * App lo mostra e lo nasconde dopo pochi secondi.
 * title: testo principale · text: riga secondaria (facoltativa)
 */
export default function Toast({ title, text }) {
  return (
    <div className="toast" role="status">
      <span className="toast-body">
        <strong>{title}</strong>
        {text && <small>{text}</small>}
      </span>
    </div>
  );
}
