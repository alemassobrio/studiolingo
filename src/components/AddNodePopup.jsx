import { useEffect, useState } from "react";
import { IconBook, IconCheck, IconFlag, IconHammer, IconPlus } from "./icons";
import { DEFAULT_STEPS, stepColor } from "./nodeColors";

/*
 * POPUP "AGGIUNGI" — modale in due fasi:
 *
 * 1) SCELTA DEL TIPO:
 *    • teoria            → 📖 libro blu
 *    • esercizio         → 🔨 martello rosso
 *    • aggiungi capitolo → 🚩 nuovo separatore di capitolo vuoto
 *
 * 2) SCELTA DEL NUMERO DI STEP (solo per teoria/esercizio):
 *    i bottoni − e + decidono in quanti step dividere lo studio.
 *    L'anteprima mostra i pallini che vanno dal colore di partenza
 *    (blu per la teoria, rosso per l'esercizio) al verde: il nodo
 *    passerà per tutti i colori intermedi prima di diventare verde.
 *    "Indietro" torna alla scelta del tipo; "Aggiungi" conferma.
 *
 * onChoose(kind, steps): scelta confermata
 *                        (kind = "teoria" | "esercizio" | "capitolo")
 * onClose:               chiude senza aggiungere (sfondo, "Annulla" o Esc;
 *                        al fase step, Esc/Indietro prima torna al tipo)
 * targetLabel:           se presente, il nodo entra in quel capitolo
 *                        (etichetta "Cap. N · nome" mostrata nel testo)
 */

const MIN_STEPS = 1;
const MAX_STEPS = 10;

const KINDS = {
  teoria: { label: "Teoria", Icon: IconBook },
  esercizio: { label: "Esercitazione", Icon: IconHammer },
};

export default function AddNodePopup({ onChoose, onClose, targetLabel }) {
  // null = fase 1 (scelta del tipo); "teoria"/"esercizio" = fase 2 (step)
  const [kind, setKind] = useState(null);
  const [steps, setSteps] = useState(1);

  // Esc: nella fase step torna al tipo, altrimenti chiude
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      if (kind) setKind(null);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [kind, onClose]);

  const pick = (k) => {
    if (k === "capitolo") {
      onChoose("capitolo", 1);
      return;
    }
    // apre la fase step col numero di step di partenza del tipo
    setKind(k);
    setSteps(DEFAULT_STEPS[k] || 1);
  };

  const dec = () => setSteps((s) => Math.max(MIN_STEPS, s - 1));
  const inc = () => setSteps((s) => Math.min(MAX_STEPS, s + 1));

  // anteprima: un pallino per ogni step, dal colore di partenza al verde
  const dots = [];
  if (kind) {
    for (let p = 0; p <= steps; p++) {
      const col = stepColor(kind, p, steps);
      dots.push(
        <span
          key={p}
          className="step-dot"
          style={{ "--dot-c": col.c, "--dot-d": col.d }}
          title={p === 0 ? "inizio" : "step " + p}
        />
      );
    }
  }

  const Info = kind ? KINDS[kind] : null;

  return (
    <div className="popup-backdrop" onClick={onClose}>
      <div
        className="popup"
        role="dialog"
        aria-modal="true"
        aria-label="Aggiungi"
        onClick={(e) => e.stopPropagation()}
      >
        {!kind ? (
          <>
            <div className="popup-head">
              <span className="popup-badge"><IconPlus /></span>
              <h3>Aggiungi</h3>
            </div>
            <p className="popup-sub">
              Cosa vuoi aggiungere {targetLabel ? "al capitolo " + targetLabel + "?" : "al percorso?"}
            </p>

            <button type="button" className="choice teoria" onClick={() => pick("teoria")}>
              <span className="choice-icon"><IconBook /></span>
              <span className="choice-text">
                <strong>Teoria</strong>
                <small>Poi scegli in quanti step dividere lo studio</small>
              </span>
            </button>

            <button type="button" className="choice esercizio" onClick={() => pick("esercizio")}>
              <span className="choice-icon"><IconHammer /></span>
              <span className="choice-text">
                <strong>Esercitazione</strong>
                <small>Poi scegli in quanti step dividere lo studio</small>
              </span>
            </button>

            <button type="button" className="choice capitolo" onClick={() => pick("capitolo")}>
              <span className="choice-icon"><IconFlag /></span>
              <span className="choice-text">
                <strong>Aggiungi capitolo</strong>
                <small>Un nuovo capitolo {targetLabel ? "" : "in fondo al percorso"}</small>
              </span>
            </button>

            <button type="button" className="popup-cancel" onClick={onClose}>
              Annulla
            </button>
          </>
        ) : (
          <>
            <div className="popup-head">
              <span className={"popup-badge " + kind}><Info.Icon /></span>
              <h3>{Info.label}</h3>
            </div>
            <p className="popup-sub">
              In quanti step dividere lo studio? {targetLabel ? "Il bottone entra nel capitolo " + targetLabel + "." : "Il bottone va in fondo al percorso."}
            </p>

            {/* selettore del numero di step: − / numero / + */}
            <div className="stepper">
              <button
                type="button"
                className="step-btn"
                onClick={dec}
                disabled={steps <= MIN_STEPS}
                aria-label="Meno step"
                title="Meno step"
              >
                &minus;
              </button>
              <span className="step-count" aria-live="polite">{steps}</span>
              <button
                type="button"
                className="step-btn"
                onClick={inc}
                disabled={steps >= MAX_STEPS}
                aria-label="Piu step"
                title="Piu step"
              >
                +
              </button>
            </div>
            <p className="step-hint">
              {steps === 1
                ? "1 step: dal colore di partenza subito verde."
                : steps + " step: dal colore di partenza al verde, un colore per step."}
            </p>

            {/* anteprima dei colori: pallino per ogni step */}
            <div className="step-preview" aria-hidden="true">{dots}</div>

            <div className="popup-actions">
              <button type="button" className="popup-cancel" onClick={() => setKind(null)}>
                Indietro
              </button>
              <button type="button" className="popup-save" onClick={() => onChoose(kind, steps)}>
                <IconCheck /> Aggiungi
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
