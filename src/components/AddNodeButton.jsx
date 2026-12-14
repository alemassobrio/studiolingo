/*
 * AGGIUNGI NODO — pillola jelly in coda al sentiero.
 * Una sola parola, nessun simbolo: il colore coral→sole dice
 * "crea qualcosa". Usa il meccanismo "squish" condiviso
 * (schiacciamento + rimbalzo con molla).
 *
 * onAdd: callback del genitore — apre il popup che chiede se il
 * blocco da aggiungere è di tipo "teoria" (1 tap) o "esercizio"
 * (3 tap); il nodo viene poi aggiunto in fondo al sentiero
 * (ultimo capitolo) dal genitore.
 */
export default function AddNodeButton({ onAdd }) {
  return (
    <div className="add-node">
      <button type="button" className="path-cta j-coral" aria-label="Aggiungi nodo al percorso" onClick={onAdd}>
        Aggiungi
      </button>
    </div>
  );
}
