import { IconPlus } from "./icons";

/*
 * AGGIUNGI NODO — il cergrande ➕ con etichetta, in coda al sentiero.
 */
export default function AddNodeButton() {
  return (
    <div className="add-node">
      <button type="button" className="plus" aria-label="Aggiungi nodo">
        <IconPlus />
      </button>
      <span className="label">Aggiungi nodo</span>
    </div>
  );
}
