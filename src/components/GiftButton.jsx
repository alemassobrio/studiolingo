import { IconGift } from "./icons";

/*
 * PULSANTE REGALO — compare in coda al sentiero quando il toggle
 * accanto al RESET nasconde il tasto "Aggiungi nodo".
 * Stesso cerchio del ➕ ma VIOLA, con il simbolo del regalo: usa il
 * meccanismo "premi 3D" condiviso con tutti gli altri tasti
 * (ombra piena sotto + translateY alla pressione).
 */
export default function GiftButton() {
  return (
    <div className="gift-node">
      <button type="button" className="gift" aria-label="Ricompensa" title="Regali e ricompense (in arrivo)">
        <IconGift />
      </button>
      <span className="label">Ricompensa!</span>
    </div>
  );
}
