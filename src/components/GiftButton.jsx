/*
 * PULSANTE REGALO — compare in coda al sentiero quando il toggle
 * accanto al RESET nasconde il tasto "Aggiungi nodo".
 * Stessa pillola jelly del ➕ ma bubblegum: solo la parola, nessun
 * simbolo. Usa il meccanismo "squish" condiviso con tutti gli altri
 * tasti (schiacciamento + rimbalzo con molla).
 */
export default function GiftButton() {
  return (
    <div className="gift-node">
      <button type="button" className="path-cta j-bubble" aria-label="Ricompensa" title="Regali e ricompense (in arrivo)">
        Ricompensa!
      </button>
    </div>
  );
}
