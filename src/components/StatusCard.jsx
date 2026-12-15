/*
 * CARD STATUS — "Completamento · NOME-CORSO":
 * il titolo mostra il corso aperto — il NOME brilla in tinta accento
 * (stesso colore del testo della tab del corso selezionata nel
 * dropdown "Scegli Corso"); poi chip percentuale, barra di avanzamento
 * DINAMICA (il genitore passa la % reale di nodi completati) e una
 * CARAMHELLA che viaggia lungo la barra assieme al riempimento, fino
 * alla pallina della meta' finale. Nessun simbolo: segnalatore e meta'
 * sono forme di caramella.
 *
 * progress: percentuale 0–100 dello stato di completamento del percorso.
 * courseName: nome del corso attivo (mostrato nel titolo).
 */
export default function StatusCard({ progress = 0, courseName }) {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  return (
    <section className="status" aria-label={"Completamento " + (courseName || "")} aria-valuenow={pct}>
      <div className="status-head">
        <h2>
          Completamento
          {courseName ? (
            <>
              <span className="status-sep" aria-hidden="true"> · </span>
              <span className="course-name" title={courseName}>{courseName}</span>
            </>
          ) : null}
        </h2>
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
        {/* la caramella segue la punta del riempimento: lo span esterno è
            stabile (la transizione su left scorre liscia) mentre la key
            sull'interno riavvia il "salto" a ogni progresso */}
        <span className="mark knob" style={{ left: pct + "%" }} title="Sei qui">
          <span key={pct} className="knob-hop" />
        </span>
        <span className="mark goal" title="Ricompensa finale" />
      </div>
    </section>
  );
}
