import { useState } from "react";
import { deviceLabel, ORIENTATION_LABELS } from "../deviceProfile";

/*
 * SEZIONE IMPOSTAZIONI — pannello mostrato dalla voce "Impostazioni"
 * della bottom nav. Contiene il sistema di memoria in JSON:
 *   • SALVA ORA (teal)    → scrive subito il file .json su disco;
 *   • ESPORTA .JSON (sky) → scarica il file dei contenuti;
 *   • IMPORTA .JSON (sun) → sceglie un file e richiama onImport.
 * Poi il card "File di test":
 *   • SCARICA ARGOMENTI-TEST.JSON → scarica il file di prova con tutti
 *     i formati che il parser degli argomenti gestisce (asset statico
 *     in public/, servito così com'è); si usa nell'import della card
 *     "Modifica" del corso ("Obiettivi e argomenti" → "Importa .json").
 * E la zona "manutenzione":
 *   • RIPRISTINA SCHEDE TEST (bubble) → riporta il programma di Test al completo;
 *   • ELIMINA TUTTO (danger, diventa "Sei sicuro?" armed sun) → svuota tutto.
 * I salvataggi automatici nel tempo sono gestiti dall'app.
 *
 * I bottoni usano i modificatori jelly condivisi (j-teal, j-sky, j-sun,
 * j-bubble, j-danger, j-armed): stesse fisiche di squish per tutti.
 *
 * onExport(): esporta il file .json
 * onImportFile(file): riceve il File scelto dall'utente
 * onSaveNow(): salva subito (facoltativo)
 * onRestoreTest(): ripristina il programma completo di Test (facoltativo)
 * onClearAll(): svuota tutte le schede (facoltativo)
 * onVerifyScreen(): riesegue la rilevazione del formato schermo (facoltativo)
 *
 * deviceType / orientation: profilo e orientamento correnti, mostrati come
 * chip di stato nella card "Schermo e layout".
 */
export default function SettingsSection({ onExport, onImportFile, onSaveNow, onRestoreTest, onClearAll, deviceType, orientation, onVerifyScreen }) {
  // "Elimina tutto" chiede una seconda conferma prima di agire
  const [confirmClear, setConfirmClear] = useState(false);

  // scarica il file di prova del parser (asset statico in public/):
  // anchor creato al volo + attributo download → stesso nome sul disco.
  // href RELATIVO: funziona sia in dev sia se la build è servita da
  // una sottocartella.
  const downloadTestFile = () => {
    const a = document.createElement("a");
    a.href = "argomenti-test.json";
    a.download = "argomenti-test.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  return (
    <section className="settings" aria-label="Impostazioni">
      <div className="settings-card">
        <div className="settings-head">
          <div>
            <h2>Memoria dell'app</h2>
            <p>
              I contenuti che crei (capitoli, nodi e progressi) restano
              salvati nel browser.
            </p>
          </div>
        </div>

        <div className="settings-actions">
          {onSaveNow && (
            <button type="button" className="settings-btn j-teal" onClick={onSaveNow}>
              Salva ora
            </button>
          )}
          <button type="button" className="settings-btn j-sky" onClick={onExport}>
            Esporta .json
          </button>
          <label className="settings-btn j-sun">
            Importa .json
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => {
                const file = e.target.files && e.target.files[0];
                if (file) onImportFile(file);
                e.target.value = ""; // rilegge lo stesso file se ri-importato
              }}
            />
          </label>
        </div>

        <p className="settings-note">
          L'esportazione crea un file <code>.json</code> sul tuo dispositivo;
          l'importazione lo ricarica in app e sostituisce i contenuti attuali.
        </p>
      </div>

      {/* Card "File di test": download del file .json di prova per il
          parser degli argomenti (tutti i formati di marcatore cfu). */}
      <div className="settings-card">
        <div className="settings-head">
          <div>
            <h2>File di test</h2>
            <p>
              Scarica il file di prova con tutti i formati che il parser
              degli argomenti gestisce (sezioni, cfu con e senza numero).
            </p>
          </div>
        </div>

        <div className="settings-actions">
          <button type="button" className="settings-btn j-sky" onClick={downloadTestFile}>
            Scarica argomenti-test.json
          </button>
        </div>

        <p className="settings-note">
          Si usa per provare l'import degli obiettivi: in Management apri
          il corso con "Modifica" → "Obiettivi e argomenti" → "Importa
          .json". Non è il file di esportazione dell'app.
        </p>
      </div>

      {/* Card "Schermo e layout": mostra il profilo rilevato e permette di
          rieseguire la verifica. È una semplice action (niente conferma
          distruttiva), coerente con le altre card. */}
      <div className="settings-card">
        <div className="settings-head">
          <div>
            <h2>Schermo e layout</h2>
            <p>
              Il layout si adatta al formato del dispositivo. Al primo avvio le
              proporzioni dello schermo vengono rilevate una volta e salvate nei
              dati dell'app.
            </p>
          </div>
        </div>

        <div className="device-status" role="status" aria-live="polite">
          <span className="pill device-pill">
            Profilo: <strong>{deviceLabel(deviceType)}</strong>
          </span>
          <span className="pill device-pill">
            Orientamento: <strong>{ORIENTATION_LABELS[orientation] || orientation}</strong>
          </span>
        </div>

        {onVerifyScreen && (
          <div className="settings-actions">
            <button
              type="button"
              className="settings-btn j-sky"
              onClick={onVerifyScreen}
              title="Rileva di nuovo dimensioni e formato dello schermo"
            >
              Verifica proporzioni schermo
            </button>
          </div>
        )}

        <p className="settings-note">
          La verifica rileva dimensioni, rapporto d'aspetto e user-agent e
          aggiorna il profilo di layout salvato. Su smartphone il layout resta
          verticale anche se ruoti il dispositivo.
        </p>
      </div>

      <div className="settings-card danger">
        <div className="settings-head">
          <div>
            <h2>Manutenzione</h2>
            <p>Ripristina il programma di prova di Test o azzera tutto.</p>
          </div>
        </div>

        <div className="settings-actions">
          {onRestoreTest && (
            <button type="button" className="settings-btn j-bubble" onClick={onRestoreTest}>
              Ripristina schede Test
            </button>
          )}
          {onClearAll && (
            <button
              type="button"
              className={"settings-btn " + (confirmClear ? "j-armed" : "j-danger")}
              onClick={() => {
                if (confirmClear) {
                  onClearAll();
                  setConfirmClear(false);
                } else {
                  setConfirmClear(true);
                  // la conferma scade da sola dopo pochi secondi
                  setTimeout(() => setConfirmClear(false), 4000);
                }
              }}
            >
              {confirmClear ? "Sei sicuro?" : "Elimina tutto"}
            </button>
          )}
        </div>

        <p className="settings-note">
          "Ripristina schede Test" riporta la tab Test alla versione di
          default (il programma demo completo) e rimette nella Wishlist gli
          obiettivi d'esempio: le riscosse che avevi fatto su quelli vengono
          annullate. "Elimina tutto" elimina PROPRIAMENTE tutto: anche i
          corsi spariscono e livelli, note, obiettivi e wishlist ripartono
          da zero.
        </p>
      </div>
    </section>
  );
}
