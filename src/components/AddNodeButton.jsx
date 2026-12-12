import { IconPlus } from "./icons";

/*
 * AGGIUNGI NODO — il cerchio ➕ con etichetta, in coda al sentiero.
 *
 * onAdd: callback del genitore; ogni nodo aggiunto è modulare,
 * quindi i nodi di tipo "esercizio" nascono già con la loro
 * progress bar a 3 terzi attorno al bottone.
 */
export default function AddNodeButton({ onAdd }) {
  return (
    <div className="add-node">
      <button type="button" className="plus" aria-label="Aggiungi nodo" onClick={onAdd}>
        <IconPlus />
      </button>
      <span className="label">Aggiungi nodo</span>
    </div>
  );
}
