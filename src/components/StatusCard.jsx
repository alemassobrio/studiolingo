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
 *
 * GESTURA ORIZZONTALE (rubber band): trascinando il dito in orizzontale
 * dentro la card, SOLO il riempimento della barra segue il dito
 * (allunga/accorcia come una molla); al rilascio rimbalza elastico
 * tornando al valore reale. Il tap sul nome corso non viene toccato:
 * la gesture si attiva solo oltre la soglia di movimento (drag), mai su
 * un tap fermo, quindi il click apre comunque il menu a tendina.
 */
import { useEffect, useRef, useState } from "react";

/* rubber band in stile iOS: il tratto oltre la soglia viene "frenato"
 * progressivamente — all'inizio la barra segue il dito 1:1, poi la
 * molla si indurisce e il movimento cresce sempre meno (asintoto). */
const dampen = (v, k) => Math.sign(v) * (1 - 1 / (1 + Math.abs(v) / k)) * k;

export default function StatusCard({ progress = 0, courseName, bump = 0, onCourseNameClick }) {
  const pct = Math.max(0, Math.min(100, Math.round(progress)));
  const fillRef = useRef(null);
  const sectionRef = useRef(null);
  /* offset elastico in % della barra (0 = barra al suo valore reale) */
  const [stretch, setStretch] = useState(0);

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
  /* ---------------- GESTURA ORIZZONTALE "RUBBER BAND" ----------------
     Solo la barra segue il dito; al rilascio rimbalzo elastico verso lo
     stato reale. Listener nativi (non React) per poter usare le opzioni
     passive e preventDefault mirato. La gesture si attiva SOLO quando il
     movimento prevalente è orizzontale oltre una soglia (~8px): un tap
     fermo (sopra il nome corso o altrove) non viene mai interrotto. */
  useEffect(() => {
    const card = sectionRef.current;
    const track = card && card.querySelector(".status-bar");
    if (!card || !track) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const d = { id: null, x0: 0, y0: 0, active: false, locked: false, w: 1, offset: 0, vel: 0, raf: 0, t: 0 };
    const SPRING_K = 190;   // rigidezza della molla del rimbalzo
    const SPRING_C = 16;    // smorzamento: sotto-critico → un rimbalzo

    const tick = () => {
      const dt = Math.min((performance.now() - d.t) / 1000, 0.05);
      d.t = performance.now();
      const a = -SPRING_K * d.offset - SPRING_C * d.vel;
      d.vel += a * dt;
      d.offset += d.vel * dt;
      if (Math.abs(d.offset) < 0.05 && Math.abs(d.vel) < 2) {
        d.offset = 0; d.raf = 0;
        setStretch(0);
        return;
      }
      setStretch(d.offset);
      d.raf = requestAnimationFrame(tick);
    };
    const startSpring = () => {
      if (!d.raf) { d.t = performance.now(); d.raf = requestAnimationFrame(tick); }
    };
    const stopSpring = () => {
      if (d.raf) { cancelAnimationFrame(d.raf); d.raf = 0; }
      d.vel = 0;
    };

    const onTouchStart = (e) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0];
      d.id = t.identifier; d.x0 = t.clientX; d.y0 = t.clientY;
      d.active = false; d.locked = false;
    };
    const onTouchMove = (e) => {
      const t = [...e.touches].find((x) => x.identifier === d.id);
      if (!t) return;
      const dx = t.clientX - d.x0, dy = t.clientY - d.y0;
      if (!d.active) {
        if (d.locked) return;
        /* soglia: la gesture si attiva solo se il movimento prevalente
           è orizzontale — un tap fermo non la_attsiva mai, quindi il
           click sul nome corso arriva intatto al bottone */
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          d.active = true;
          d.w = track.getBoundingClientRect().width || 1;
          stopSpring();
        } else if (Math.abs(dy) > 8) {
          d.locked = true; /* verticale: la pagina scrolla normalmente */
          return;
        }
      }
      if (!d.active) return;
      e.preventDefault(); /* drag orizzontale: blocca lo scroll */
      /* il dito "afferra" la punta della barra: l'offset è la distanza
         della punta dal valore reale, frenata dalla molla (rubber) */
      const fingerPct = ((t.clientX - track.getBoundingClientRect().left) / d.w) * 100;
      d.offset = dampen(fingerPct - pctRef.current, d.w / 3);
      setStretch(d.offset);
    };
    const onTouchEnd = (e) => {
      if ([...e.touches].some((x) => x.identifier === d.id)) return;
      if (d.active) { d.active = false; startSpring(); }
      d.id = null; d.locked = false;
    };

    card.addEventListener("touchstart", onTouchStart, { passive: true });
    card.addEventListener("touchmove", onTouchMove, { passive: false });
    card.addEventListener("touchend", onTouchEnd, { passive: true });
    card.addEventListener("touchcancel", onTouchEnd, { passive: true });

    /* --- supporto MOUSE (desktop): stessa identica logica, con gli
       eventi mouse invece che touch (niente preventDefault: il drag
       orizzontale non genera scroll di pagina col mouse) --- */
    const onMouseDown = (e) => {
      if (e.button !== 0) return;
      d.id = "mouse"; d.x0 = e.clientX; d.y0 = e.clientY;
      d.active = false; d.locked = false;
      window.addEventListener("mousemove", onMouseMove);
      window.addEventListener("mouseup", onMouseUp);
    };
    const onMouseMove = (e) => {
      const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
      if (!d.active) {
        if (d.locked) return;
        if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.5) {
          d.active = true;
          d.w = track.getBoundingClientRect().width || 1;
          stopSpring();
        } else if (Math.abs(dy) > 8) {
          d.locked = true;
          return;
        }
      }
      if (!d.active) return;
      const fingerPct = ((e.clientX - track.getBoundingClientRect().left) / d.w) * 100;
      d.offset = dampen(fingerPct - pctRef.current, d.w / 3);
      setStretch(d.offset);
    };
    const onMouseUp = () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      if (d.active) { d.active = false; startSpring(); }
      d.id = null; d.locked = false;
    };
    card.addEventListener("mousedown", onMouseDown);

    return () => {
      card.removeEventListener("touchstart", onTouchStart);
      card.removeEventListener("touchmove", onTouchMove);
      card.removeEventListener("touchend", onTouchEnd);
      card.removeEventListener("touchcancel", onTouchEnd);
      card.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      stopSpring();
    };
  }, []);

  /* la gesture legge il % reale di partenza: ref aggiornato a ogni render */
  const pctRef = useRef(pct);
  pctRef.current = pct;

  const shown = Math.max(0, Math.min(108, pct + stretch));
  const dragging = stretch !== 0;
  /* LO STYLE INLINE VA SEMPRE: se durante il drag restituiscessi
     undefined, React al rilascio non riapplicherebbe la width reale
     (prop invariata undefined → undefined) e la barra resterebbe
     "attaccata" all'ultima larghezza del drag. Con lo style sempre
     presente la transizione CSS gestisce il rientro morbido quando
     non si trascina, e "transition: none" quando si trascina. */

  return (
    <section ref={sectionRef} className="status" aria-label={"Completamento " + (courseName || "")} aria-valuenow={pct}>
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
            style={{ width: shown + "%", transition: dragging ? "none" : undefined }}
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
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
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
