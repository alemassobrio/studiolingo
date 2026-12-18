import { useState } from "react";
import Modal from "./Modal";
import {
  DEFAULT_SHORT_REWARD,
  goalState,
  canRedeemShort,
  canRedeemLong,
  courseHasLongTerm,
  completedNodeIds,
  nextGoalId,
} from "../wishlist";

/* ============================================================
   SEZIONE WISHLIST — vista aperta dalla voce omonima della
   bottom nav. Due contenitori DISTINTI con logica separata:

   • .wishlist-long  → obiettivi a lungo termine ("ricompensa"):
     sblocco al completamento del corso associato, bottone
     "Ricompensa" che apre il popup del premio; riscattato →
     sola lettura (rilogibile).

   • .wishlist-short → obiettivi a breve termine: sblocco a ogni
     lezione completata, bottone verde cliccabile per riscattare;
     riscattato → sola lettura. Se NON esiste nessun goal
     short-term, compare il premio di default (flat/inset,
     non interattivo): "Lavora su una app a tua scelta!".

   Il form di creazione permette di associare zero o più corsi;
   un corso può avere al massimo un long-term (i corsi che ce
   l'hanno già sono esclusi dalla scelta).

   onAddGoal(text, type, courseIds) / onRedeemGoal(goalId) /
   onToast(title, text) arrivano da App.jsx.
   ============================================================ */

// popup del premio: riusato dal bottone "Ricompensa!" del sentiero
// (montato in App.jsx) e dai bottoni della sezione wishlist.
export function PrizePopup({ goal, programs, levels, onRedeem, onClose }) {
  const state = goalState(goal, programs, levels);
  const unlocked = state === "unlockable";
  const redeemed = state === "redeemed";
  const courses = goal.courseIds.length
    ? goal.courseIds.join(" · ")
    : "senza corso associato";
  return (
    <Modal title="Il tuo premio" subtitle={courses} onClose={onClose}>
      <div className="prize-body">
        {unlocked || redeemed ? (
          <>
            <h4 className="prize-congrats">COMPLIMENTI, HAI VINTO UN PREMIO</h4>
            <p className="prize-text">{goal.text}</p>
            {redeemed ? (
              <p className="prize-read">
                Premio già riscattato il {new Date(goal.redeemedAt).toLocaleDateString("it-IT")}.
              </p>
            ) : null}
          </>
        ) : (
          <p className="prize-locked">
            Questo premio si sblocca quando completi il corso associato. Continua così!
          </p>
        )}
        {unlocked ? (
          <button type="button" className="popup-save j-bubble" onClick={onRedeem} data-autofocus>
            Riscatta
          </button>
        ) : (
          <button type="button" className="popup-cancel" onClick={onClose}>
            Chiudi
          </button>
        )}
      </div>
    </Modal>
  );
}

// chip dei corsi associati (o "senza corso" se orfano): i nomi dei
// corsi eliminati sono già rimossi dall'associazione in deleteTab,
// ma filtriamo comunque coi nomi esistenti (file importati).
function CourseChips({ goal, valid }) {
  const known = goal.courseIds.filter((n) => valid.includes(n));
  if (known.length === 0)
    return <span className="wl-chip wl-chip-none">senza corso</span>;
  return known.map((name) => (
    <span key={name} className="wl-chip">{name}</span>
  ));
}

export default function WishlistSection({
  goals,
  programs,
  levels,
  courseNames,
  onAddGoal,
  onRedeemGoal,
  onDeleteGoal,
  onToast,
}) {
  const longGoals = goals.filter((g) => g.type === "long");
  const shortGoals = goals.filter((g) => g.type === "short");
  const empty = goals.length === 0;

  // form di creazione
  const [text, setText] = useState("");
  const [type, setType] = useState("long");
  const [selected, setSelected] = useState([]);

  // cestino: id del goal in attesa di conferma (prima pressione = armato,
  // seconda pressione = elimina — stessa UX del cestino dei corsi)
  const [confirmDelete, setConfirmDelete] = useState(null);

  // premio aperto nel popup (goal id) — long e short
  const [prizeId, setPrizeId] = useState(null);
  const prizeGoal = goals.find((g) => g.id === prizeId) || null;

  const toggleCourse = (name) =>
    setSelected((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );

  const submit = (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean) {
      onToast("Scrivi il tuo obiettivo", "Anche un piccolo desiderio conta!");
      return;
    }
    onAddGoal(nextGoalId(), clean, type, selected);
    setText("");
    setSelected([]);
    onToast("Obiettivo aggiunto!", "Il tuo sogno è nella wishlist.");
  };

  // click sul cestino: doppia pressione per eliminare (come Management).
  // I goal si possono eliminare SOLO manualmente: mai in automatico.
  const pressDelete = (goal) => {
    if (confirmDelete === goal.id) {
      onDeleteGoal(goal.id);
      setConfirmDelete(null);
      if (prizeId === goal.id) setPrizeId(null);
    } else {
      setConfirmDelete(goal.id);
    }
  };

  // click sul bottone di un goal: verde → riscatto, già riscosso → lettura
  const pressGoal = (goal) => {
    const short = canRedeemShort(goal, programs, levels);
    const long = canRedeemLong(goal, programs, levels);
    if (short || long) {
      onRedeemGoal(goal.id); // riscatto immediato (come da richiesta)
    }
    setPrizeId(goal.id);
  };

  return (
    <div className="wishlist">
      <header className="settings-head">
        <h2>Wishlist</h2>
        <p>I tuoi obiettivi, dal primo caffè alla PlayStation.</p>
      </header>

      {prizeGoal && (
        <PrizePopup
          goal={prizeGoal}
          programs={programs}
          levels={levels}
          onRedeem={() => {
            onRedeemGoal(prizeGoal.id);
            setPrizeId(null);
          }}
          onClose={() => setPrizeId(null)}
        />
      )}

      {/* stato vuoto: ironico come da richiesta */}
      {empty && (
        <div className="mg-empty wl-empty">
          <strong>Davvero?</strong>
          <p>Non hai un sogno da realizzare? Non mentire, aggiungi quello che vuoi!</p>
        </div>
      )}

      {/* CONTENITORE LONG-TERM */}
      <section className="wishlist-container wishlist-long" aria-label="Obiettivi a lungo termine">
        <h3 className="wl-title">🏆 A lungo termine</h3>
        <p className="wl-hint">Si sbloccano al completamento del corso associato.</p>
        {longGoals.length === 0 ? (
          <p className="wl-none">Nessun premio grande in arrivo: aggiungine uno qui sotto.</p>
        ) : (
          <ul className="wl-list">
            {longGoals.map((goal) => {
              const st = goalState(goal, programs, levels);
              return (
                <li key={goal.id} className="wl-item">
                  <div className="wl-item-main">
                    <strong className="wl-item-text">{goal.text}</strong>
                    <div className="wl-chips"><CourseChips goal={goal} valid={courseNames} /></div>
                  </div>
                  <button
                    type="button"
                    className={
                      "wl-btn" +
                      (st === "unlockable" ? " green" : "") +
                      (st === "redeemed" ? " read" : "")
                    }
                    disabled={st === "locked"}
                    onClick={() => pressGoal(goal)}
                  >
                    {st === "unlockable" ? "Ricompensa!" : st === "redeemed" ? "Rileggi" : "Bloccato"}
                  </button>
                  <button
                    type="button"
                    className={"wl-del mg-icon-btn" + (confirmDelete === goal.id ? " armed" : "")}
                    title={confirmDelete === goal.id ? "Clicca ancora per eliminare" : "Elimina obiettivo"}
                    aria-label={confirmDelete === goal.id ? "Conferma: elimina " + goal.text : "Elimina " + goal.text}
                    onClick={() => pressDelete(goal)}
                  >
                    {/* cestino */}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                      <path d="M3 6h18" />
                      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                      <path d="M10 11v6" />
                      <path d="M14 11v6" />
                    </svg>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* CONTENITORE SHORT-TERM */}
      <section className="wishlist-container wishlist-short" aria-label="Obiettivi a breve termine">
        <h3 className="wl-title">⚡ A breve termine</h3>
        <p className="wl-hint">Si sbloccano a ogni lezione completata.</p>
        {shortGoals.length === 0 ? (
          <ul className="wl-list">
            {/* premio di default: visibile ma NON interattivo, in piano */}
            <li className="wl-item wl-default">
              <div className="wl-item-main">
                <strong className="wl-item-text">{DEFAULT_SHORT_REWARD}</strong>
                <div className="wl-chips"><span className="wl-chip wl-chip-none">premio di default</span></div>
              </div>
            </li>
          </ul>
        ) : (
          <ul className="wl-list">
            {shortGoals.map((goal) => {
              const st = goalState(goal, programs, levels);
              // lezioni completate non ancora riscattate (informativo)
              const pending = goal.courseIds.reduce(
                (n, name) =>
                  n +
                  completedNodeIds(programs[name], levels).filter(
                    (id) => !goal.redeemedLessons.includes(id)
                  ).length,
                0
              );
              return (
                <li key={goal.id} className="wl-item">
                  <div className="wl-item-main">
                    <strong className="wl-item-text">{goal.text}</strong>
                    <div className="wl-chips">
                      <CourseChips goal={goal} valid={courseNames} />
                      {pending > 0 && st !== "redeemed" ? (
                        <span className="wl-chip wl-chip-pending">
                          {pending} {pending === 1 ? "lezione" : "lezioni"} da riscattare
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={
                      "wl-btn" +
                      (st === "unlockable" ? " green" : "") +
                      (st === "redeemed" ? " read" : "")
                    }
                    disabled={st === "locked"}
                    onClick={() => pressGoal(goal)}
                  >
                    {st === "unlockable" ? "Riscatta!" : st === "redeemed" ? "Rileggi" : "Bloccato"}
                  </button>
                  <button
                    type="button"
                    className={"wl-del mg-icon-btn" + (confirmDelete === goal.id ? " armed" : "")}
                    title={confirmDelete === goal.id ? "Clicca ancora per eliminare" : "Elimina obiettivo"}
                    aria-label={confirmDelete === goal.id ? "Conferma: elimina " + goal.text : "Elimina " + goal.text}
                    onClick={() => pressDelete(goal)}
                  >
                    {/* cestino */}
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                      <path d="M3 6h18" />
                      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                      <path d="M10 11v6" />
                      <path d="M14 11v6" />
                    </svg>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* FORM DI CREAZIONE */}
      <form className="settings-card wl-form" onSubmit={submit}>
        <h3 className="wl-title">Nuovo obiettivo</h3>
        <input
          className="popup-input"
          type="text"
          value={text}
          placeholder="Es. Comprare una PlayStation"
          aria-label="Testo dell'obiettivo"
          onChange={(e) => setText(e.target.value)}
        />
        <div className="wl-kind" role="group" aria-label="Tipo di obiettivo">
          <button
            type="button"
            className={"wl-kind-btn" + (type === "long" ? " active" : "")}
            aria-pressed={type === "long"}
            onClick={() => setType("long")}
          >
            Lungo termine
          </button>
          <button
            type="button"
            className={"wl-kind-btn" + (type === "short" ? " active" : "")}
            aria-pressed={type === "short"}
            onClick={() => setType("short")}
          >
            Breve termine
          </button>
        </div>
        <p className="wl-hint">
          {courseNames.length === 0
            ? "Nessun corso nell'app: crea un corso prima di associare gli obiettivi."
            : "Associa uno o più corsi (opzionale):"}
        </p>
        {courseNames.length > 0 && (
        <div className="wl-courses">
          {courseNames.map((name) => {
            const taken = type === "long" && courseHasLongTerm(name, goals);
            const checked = selected.includes(name) || taken;
            return (
              <label
                key={name}
                className={"wl-course" + (taken ? " taken" : "")}
                title={
                  taken
                    ? "Questo corso ha già il suo premio a lungo termine: un corso può averne uno solo."
                    : undefined
                }
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={taken}
                  aria-describedby={taken ? "wl-taken-note" : undefined}
                  onChange={() => toggleCourse(name)}
                />
                <span>{name}</span>
              </label>
            );
          })}
          {type === "long" && longGoals.some((g) => g.courseIds.length > 0) && (
            /* microcopy: perché alcuni corsi sono grigi */
            <p className="wl-hint wl-hint-small" id="wl-taken-note">
              I corsi grigi hanno già un premio a lungo termine: ogni corso ne può avere uno solo.
            </p>
          )}
        </div>
        )}
        <div className="popup-actions">
          <button type="submit" className="popup-save j-bubble">Aggiungi</button>
        </div>
      </form>
    </div>
  );
}
