import { IconMedal, IconGift, IconRocket } from "./icons";

/*
 * CARD STATUS — "Completamento percorso":
 * medal + titolo, barra di avanzamento DINAMICA (il genitore passa la
 * % reale di nodi completati) e un RAZZO 🚀 che viaggia lungo la barra
 * assieme al riempimento, fino al regalo 🎁 finale.
 *
 * progress: percentuale 0–100 dello stato di completamento del percorso.
 */
export default function StatusCard({ progress = 0 }) {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  return (
    <section className="status" aria-label="Completamento percorso" aria-valuenow={pct}>
      <div className="status-head">
        <IconMedal />
        <h2>Completamento percorso</h2>
        <span className="pct" aria-hidden="true">{pct}%</span>
        <span className="pill reward">Regalo!</span>
      </div>

      <div className="bar-zone">
        <div className="status-bar">
          <div
            className="status-fill"
            style={{ width: pct + "%" }}
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          />
        </div>
        {/* il razzo segue la punta del riempimento: lo span esterno è
            stabile (la transizione su left scorre liscia) mentre la key
            sull'icona interna riavvia il "salto" a ogni progresso */}
        <span className="mark rocket" style={{ left: pct + "%" }} title="Sei qui">
          <span key={pct} className="rocket-jump">
            <IconRocket />
          </span>
        </span>
        <span className="mark gift" title="Ricompensa finale">
          <IconGift />
        </span>
      </div>
    </section>
  );
}
