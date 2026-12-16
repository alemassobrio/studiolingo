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
 * bump: counter che fa "rimbalzare" la barra quando un nodo si completa.
 * onCourseNameClick(rect): tocco sul nome corso → apre il menu a tendina
 * "Scegli Corso" che si ancora alla card e scende dal basso.
 */
import { useEffect, useRef } from "react";

export default function StatusCard({ progress = 0, courseName, bump = 0, onCourseNameClick }) {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  const fillRef = useRef(null);

  // "rimbalzo" alla fine del salto: pulse di luce sul riempimento,
  // riavviato a ogni bump (Web Animations API — niente remount, la
  // transizione di width resta fluida sullo stesso elemento).
  useEffect(() => {
    const el = fillRef.current;
    if (!bump || !el || typeof el.animate !== "function") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate(
      [
        { boxShadow: "0 0 10px rgba(103, 103, 103, 0.5)", filter: "brightness(1)" },
        { boxShadow: "0 0 22px rgba(123, 104, 238, 0.8)", filter: "brightness(1.2)", offset: 0.45 },
        { boxShadow: "0 0 10px rgba(103, 103, 103, 0.5)", filter: "brightness(1)" },
      ],
      { duration: 700, easing: "ease-out" }
    );
  }, [bump]);
  return (
    <section className="status" aria-label={"Completamento " + (courseName || "")} aria-valuenow={pct}>
      <div className="status-head">
        <h2>
          Completamento
          {courseName ? (
            <>
              <span className="status-sep" aria-hidden="true"> · </span>
              <button type="button" className="course-name" title={courseName}
              onClick={(e) => {
                // passo il rect della CARD intera (la section): il menu
                // così si ancora sopra tutto il blocco "Completamento",
                // non solo sopra la riga del titolo
                const card = e.currentTarget.closest("section");
                const rect = card ? card.getBoundingClientRect() : e.currentTarget.getBoundingClientRect();
                onCourseNameClick?.(rect);
              }}>{courseName}</button>
            </>
          ) : null}
        </h2>
        <span className="pct" aria-hidden="true">{pct}%</span>
      </div>

      <div className="bar-zone">
        <div className="status-bar">
          <div
            ref={fillRef}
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
        {/* la meta' finale: pallino rosa ingrandito con il regalo dentro */}
        <span className="mark goal" title="Ricompensa finale">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
            <rect x="3" y="8" width="18" height="4" rx="1" />
            <path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8" />
            <path d="M12 8v13" />
            <path d="M12 8a2.5 2.5 0 0 1 0-5c1.8 0 2.6 1.6 2.7 2.4" />
            <path d="M12 8a2.5 2.5 0 0 0 0-5c-1.8 0-2.6 1.6-2.7 2.4" />
          </svg>
        </span>
      </div>
    </section>
  );
}
