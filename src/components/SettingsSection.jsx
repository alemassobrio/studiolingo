import { useState } from "react";
import { IconSave } from "./icons";

/*
 * SEZIONE IMPOSTAZIONI — pannello mostrato dalla voce "Impostazioni"
 * della bottom nav. Contiene il sistema di memoria in JSON:
 *   • SALVA ORA             → scrive subito il file .json su disco;
 *   • ESPORTA .JSON         → scarica il file dei contenuti;
 *   • IMPORTA .JSON         → sceglie un file e richiama onImport.
 * E la zona "manutenzione":
 *   • RIPRISTINA SCHEDE TEST → riporta il programma di Test al completo;
 *   • ELIMINA TUTTO          → svuota tutte le schede (doppia conferma).
 * I salvataggi automatici nel tempo sono gestiti dall'app.
 *
 * onExport(): esporta il file .json
 * onImportFile(file): riceve il File scelto dall'utente
 * onSaveNow(): salva subito (facoltativo)
 * onRestoreTest(): ripristina il programma completo di Test (facoltativo)
 * onClearAll(): svuota tutte le schede (facoltativo)
 */
export default function SettingsSection({ onExport, onImportFile, onSaveNow, onRestoreTest, onClearAll, savedLabel }) {
  // "Elimina tutto" chiede una seconda conferma prima di agire
  const [confirmClear, setConfirmClear] = useState(false);
  return (
    <section className="settings" aria-label="Impostazioni">
      <div className="settings-card">
        <div className="settings-head">
          <span className="settings-icon"><IconSave /></span>
          <div>
            <h2>Memoria dell'app</h2>
            <p>
              I contenuti che crei (capitoli, nodi e progressi) restano
              salvati nel browser. {savedLabel}
            </p>
          </div>
        </div>

        <div className="settings-actions">
          {onSaveNow && (
            <button type="button" className="settings-btn green" onClick={onSaveNow}>
              Salva ora
            </button>
          )}
          <button type="button" className="settings-btn blue" onClick={onExport}>
            Esporta .json
          </button>
          <label className="settings-btn orange">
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

      <div className="settings-card danger">
        <div className="settings-head">
          <span className="settings-icon red"><IconTrash /></span>
          <div>
            <h2>Manutenzione</h2>
            <p>Ripristina il programma di prova o azzera tutto.</p>
          </div>
        </div>

        <div className="settings-actions">
          {onRestoreTest && (
            <button type="button" className="settings-btn purple" onClick={onRestoreTest}>
              Ripristina schede Test
            </button>
          )}
          {onClearAll && (
            <button
              type="button"
              className={"settings-btn red" + (confirmClear ? " armed" : "")}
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
          "Ripristina schede Test" rimette il programma completo di Test;
          "Elimina tutto" svuota tutte le schede e azzera i progressi.
        </p>
      </div>
    </section>
  );
}

/* piccolo cestino per la card "Manutenzione" */
function IconTrash() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="icon" aria-hidden="true">
      <path d="M4 6.5h16" />
      <path d="M9 6.5V4.8c0-.7.5-1.3 1.2-1.3h3.6c.7 0 1.2.6 1.2 1.3v1.7" />
      <path d="M6.5 6.5l1 12.2c.1 1 .9 1.8 2 1.8h5c1.1 0 1.9-.8 2-1.8l1-12.2" />
      <path d="M10 10.5v6M14 10.5v6" />
    </svg>
  );
}
