import { IconMedal, IconGift, IconStar } from "./icons";

/*
 * CARD STATUS — "Completamento percorso":
 * medal + titolo, barra di avanzamento con la stellina sotto il punto
 * di riempimento, regalo 🎁 alla fine e pillola "REGALO!".
 * progress: percentuale 0–100 (sola rappresentazione).
 */
export default function StatusCard({ progress }) {
  const pct = Math.max(0, Math.min(100, progress));
  return (
    <section className="status" aria-label="Completamento percorso">
      <div className="status-head">
        <IconMedal />
        <h2>Completamento percorso</h2>
        <span className="pill reward">Regalo!</span>
      </div>

      <div className="bar-zone">
        <div className="status-bar">
          <div className="status-fill" style={{ width: pct + "%" }} />
        </div>
        <span className="mark star" style={{ left: pct + "%" }} title="Sei qui">
          <IconStar />
        </span>
        <span className="mark gift" title="Ricompensa finale">
          <IconGift />
        </span>
      </div>
    </section>
  );
}
