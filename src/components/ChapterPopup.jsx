import { useEffect, useState } from "react";
import TopicChecklist, { TopicLegend } from "./TopicChecklist";
import { buildQuestionnaireGroups } from "../objectives";

/*
 * POPUP CAPITOLO — si apre toccando QUALUNQUE etichetta di
 * capitolo nella Home (bloccato o sbloccato: tutte restano cliccabili).
 * Permette di:
 *   • modificare il NOME del capitolo (campo testo + "Salva nome");
 *   • CONSULTARE il questionario di autovalutazione DEL CORSO
 *     COMPLETO: tutti gli argomenti, anche quelli futuri, divisi in
 *     sezioni — una per ogni parentesi cfu — così ordinate:
 *       1. in alto i capitoli FUTURI, con la scritta sotto il
 *          titolo "Nei prossimi capitoli" (gli argomenti già
 *          spuntati restano nella loro sezione);
 *       2. il capitolo aperto;
 *       3. in fondo i capitoli PRECEDENTI.
 *   Ogni argomento ha una checkbox a tre stati (verde capito /
 *   gialla da rivedere / blu non affrontato), spuntabile da qui.
 *
 * Il RIORDINO delle lezioni e l'AGGIUNTA dei bottoni NON vivono più
 * qui: si fanno nella sezione "Gestione corsi" (Modifica del corso),
 * dove la funzione è già disponibile.
 *
 * chapter:            { num, name, ... } del capitolo aperto
 * chapters:           tutti i capitoli del corso (per le sezioni)
 * objSections:        sezioni obiettivi "senza capitoli" del corso
 * onRename(name):     nome confermato (il numero del capitolo resta)
 * onSetTopicStatus(group, topicId, status):
 *                     cambia lo stato di un argomento del questionario
 * onClose:            chiude il popup (sfondo, "Chiudi" o tasto Esc)
 */
export default function ChapterPopup({ chapter, chapters = [], objSections = [], onRename, onSetTopicStatus, onClose }) {
  const currentIndex = chapters.findIndex((c) => c.id === chapter.id);
  const groups = buildQuestionnaireGroups(chapters, objSections, currentIndex);
  const totalTopics = groups.reduce((s, g) => s + g.topics.length, 0);
  const [name, setName] = useState(chapter.name);

  // Esc chiude il popup
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const cleanName = name.trim();
  // "Salva nome" attivo solo se il nome e' stato davvero cambiato
  const canSave = cleanName.length > 0 && cleanName !== chapter.name;

  return (
    <div className="popup-backdrop" onClick={onClose}>
      <div
        className="popup chapter-popup"
        role="dialog"
        aria-modal="true"
        aria-label={"Gestisci Cap. " + chapter.num + " - " + chapter.name}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="popup-head">
          <h3>Capitolo {chapter.num}</h3>
          {/* chiusura rapida in alto a destra: stessa azione del
              click sullo sfondo / "Chiudi" — su telefono evita di
              dover mirare il bottone in fondo alla card */}
          <button
            type="button"
            className="popup-close"
            aria-label="Chiudi e torna al percorso"
            title="Chiudi (Esc)"
            onClick={onClose}
          >
            ✕
          </button>
        </div>
        <p className="popup-sub">
          Rinomina il capitolo e valuta i suoi argomenti.
        </p>

        <label className="cp-label" htmlFor="cp-name">Nome del capitolo</label>
        <input
          id="cp-name"
          className="popup-input"
          type="text"
          value={name}
          maxLength={40}
          placeholder={chapter.name}
          aria-label="Nome del capitolo"
          onChange={(e) => setName(e.target.value)}
        />
        <button
          type="button"
          className="popup-save cp-save"
          disabled={!canSave}
          onClick={() => onRename(cleanName)}
        >
          Salva nome
        </button>

        {/* ---------- QUESTIONARIO DI AUTOVALUTAZIONE ----------
            TUTTO il corso: una sezione per ogni blocco cfu. I
            capitoli futuri in alto ("Nei prossimi capitoli"), il
            corrente in mezzo, i precedenti in fondo. Gli stati si
            cambiano cliccando le checkbox, anche sugli argomenti
            dei capitoli futuri. */}
        <div className="cp-section obj-section">
          <span className="cp-section-title">
            Questionario di autovalutazione
            {totalTopics > 0 ? <small className="cp-cfu"> · {totalTopics} argomenti</small> : null}
          </span>
          {totalTopics === 0 ? (
            <p className="cp-empty">
              Nessun argomento tracciato per questo corso: importa il file .json
              degli obiettivi o aggiungili a mano dalla Gestione corso.
            </p>
          ) : (
            <>
              <TopicLegend />
              {groups.map((g) => (
                <div key={g.key} className={"obj-group" + (g.future ? " future" : "")}>
                  <div className="obj-group-head">
                    <span className="obj-group-title">
                      {g.title}
                      {g.cfu ? <small className="obj-group-cfu"> · {g.cfu} cfu</small> : null}
                    </span>
                    {g.future && <span className="obj-group-note">Nei prossimi capitoli</span>}
                  </div>
                  <TopicChecklist topics={g.topics} onSetStatus={(topicId, status) => onSetTopicStatus(g, topicId, status)} />
                </div>
              ))}
            </>
          )}
        </div>

        <button type="button" className="popup-cancel" onClick={onClose}>
          Chiudi
        </button>
      </div>
    </div>
  );
}
