import { IconPlus } from "./icons";

/*
 * AGGIUNGI NODO — il cerchio ➕ con etichetta, in coda al sentiero.
 *
 * onAdd: callback del genitore — apre il popup che chiede se il
 * blocco da aggiungere è di tipo "teoria" (📖 1 tap) o
 * "esercizio" (🔨 3 tap); il nodo viene poi aggiunto in fondo
 * al sentiero (ultimo capitolo) dal genitore.
 */
export default function AddNodeButton({ onAdd }) {
  return (
    <div className="add-node">
      <button type="button" className="plus" aria-label="Aggiungi nodo" onClick={onAdd}>
        <IconPlus />
      </button>
      <span className="label">Aggiungi</span>
    </div>
  );
}
