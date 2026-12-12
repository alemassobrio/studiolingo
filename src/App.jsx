import { Fragment, useEffect, useRef, useState } from "react";
import TopBar from "./components/TopBar";
import SubjectTabs from "./components/SubjectTabs";
import ChapterLabel from "./components/ChapterLabel";
import PathNode from "./components/PathNode";
import AddNodeButton from "./components/AddNodeButton";
import AddNodePopup from "./components/AddNodePopup";
import ChapterEditPopup from "./components/ChapterEditPopup";
import ShowToggle from "./components/ShowToggle";
import GiftButton from "./components/GiftButton";
import NewChapterButton from "./components/NewChapterButton";
import SettingsSection from "./components/SettingsSection";
import Toast from "./components/Toast";
import StatusCard from "./components/StatusCard";
import { IconReset } from "./components/icons";
import BottomNav from "./components/BottomNav";

/* ============================================================
   STUDIOLINGO — schermata Home

   MEMORIA IN .JSON: i contenuti (programmi) e i livelli dei bottoni
   si salvano nel browser (localStorage, chiave STUDIOLINGO_DATA_v1)
   a ogni modifica, così restano sempre all'apertura dell'app.
   Dalla voce "Impostazioni" della bottom nav si può esportare o
   importare il file .json su/from disco.

   LE TAB SI COSTRUISCONO: Inglese e Render partono vuote e mostrano
   il segnaposto "Dai un nome al capitolo": al tocco apre il popup
   per battezzare e creare il primo capitolo. La tab "Test" invece è
   già piena (programma completo di prova).
   Il toggle accanto al RESET attiva la MODIFICA: solo lì compare il
   tasto ➕ "Aggiungi"; fuori modifica compare il pulsante REGALO 🎁
   (da quando esiste almeno un capitolo).

   STRUTTURA MODULARE: il sentiero è uno stato React con id stabili.
   Ogni bottone di percorso ha un colore a step (livello = tap fatti):
     • esercizio: rosso → arancio → giallo → verde (3 tap)
     • teoria:    blu → verde (1 tap)
   Il tasto "Aggiungi" in coda apre un popup: scegli "teoria", "esercizio"
   oppure "aggiungi capitolo"; tutto entra in fondo al sentiero.

   PROGRESSIONE A CAPITOLI: si gioca solo il primo capitolo; i nodi
   degli altri capitoli sono bloccati (🔒) finché non completi tutti
   i nodi del capitolo corrente. A capitolo finito parte una notifica
   (toast) e si sblocca il capitolo successivo.
   Ogni capitolo ha un numero e un nome separati (l'etichetta è
   "Cap. N · nome"): toccando l'etichetta si può RINOMINARE il
   capitolo tramite un popup con campo di testo.
   Il sentiero non è zig-zag ma ONDA SINUSOIDALE: ogni elemento
   (capitolo o nodo) riceve uno spostamento laterale sin(i) via CSS
   --x, come il percorso di Duolingo.
   Il RESET azzera i livelli di tutti i nodi, anche quelli aggiunti.
   ============================================================ */

// curva del sentiero: oscillazione laterale di ogni elemento.
// amp = spostamento massimo (px), step = quanto la fase avanza
// per elemento (più basso = onda più lenta e ampia).
const SINE_AMP = 46;
const SINE_STEP = 0.9;

// tab in alto: le "materie" (gli equivalenti dei corsi di Duolingo).
// La tab "Test" è quella di default all'apertura dell'app.
const TABS = ["Test", "Inglese", "Render"];
const DEFAULT_TAB = "Test";

// ---------- MEMORIA DELL'APP (file .json) ----------
// Chiave del salvataggio nel browser: tutto ciò che l'utente crea
// (programmi, livelli, tab attiva) vive in questo "file" in formato
// JSON, che si può esportare/importare da Impostazioni.
const STORAGE_KEY = "STUDIOLINGO_DATA_v1";

function loadPersisted() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    // controllo di base: serve un oggetto con la mappa dei programmi
    return data && typeof data === "object" && data.programs ? data : null;
  } catch {
    return null; // file corrotto o localStorage non disponibile
  }
}

// convalida un file .json importato: deve avere la stessa forma di
// INITIAL_PROGRAMS (ogni chiave = tab con lista di capitoli/nodi)
function validateImport(data) {
  if (!data || typeof data !== "object" || !data.programs || typeof data.programs !== "object") return false;
  return Object.values(data.programs).every(
    (chapters) =>
      Array.isArray(chapters) &&
      chapters.every(
        (c) =>
          c && typeof c === "object" && typeof c.id === "string" && typeof c.name === "string" && Array.isArray(c.nodes)
      )
  );
}

// scarica il file .json con i contenuti correnti
function downloadJson(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// statistiche dell'header (come disegnate: 53XP e streak 3)
const XP = 53;
const STREAK = 3;

// tap necessari per completare un nodo (e colorarlo di verde)
const MAX_TAPS = { esercizio: 3, teoria: 1 };

const isNodeDone = (node, levels) => (levels[node.id] || 0) >= (MAX_TAPS[node.nodeKind] || 1);
// un capitolo è completo solo se ha almeno un nodo e tutti sono verdi:
// un capitolo appena creato (vuoto) non è "completato" ma è il corrente.
const isChapterDone = (chapter, levels) =>
  chapter.nodes.length > 0 && chapter.nodes.every((n) => isNodeDone(n, levels));

// etichetta mostrata nel sentiero: "Cap. N · nome"
const chapterLabel = (ch) => "Cap. " + ch.num + " · " + ch.name;

// Il programma di ogni tab: lista di capitoli (ognuno con nodi
// teoria/esercizio). Le tab Inglese e Render NASCONO vuote: il
// contenuto lo crei tu ("Dai un nome al capitolo" + ➕ in modalità
// modifica). La tab "Test" invece nasce GIÀ PIENA con un programma
// completo per provare subito tutte le meccaniche.
// Gli id dei nodi/capitoli sono stabili: i progressi sono agganciati
// all'id, non alla posizione, e le tab non si contaminano fra loro.
// I capitoli si sbloccano in ordine: si gioca solo quello "corrente"
// (il primo non ancora completato) finché tutti i suoi nodi non sono verdi.
const INITIAL_PROGRAMS = {
  Test: [
    {
      id: "t-c1",
      num: 1,
      name: "Le basi",
      nodes: [
        { id: "t-n1", nodeKind: "teoria", icon: "book" },
        { id: "t-n2", nodeKind: "esercizio", icon: "practice" },
        { id: "t-n3", nodeKind: "esercizio", icon: "practice", pill: "Switch!" },
      ],
    },
    {
      id: "t-c2",
      num: 2,
      name: "Livello intermedio",
      nodes: [
        { id: "t-n4", nodeKind: "teoria", icon: "book" },
        { id: "t-n5", nodeKind: "esercizio", icon: "practice" },
      ],
    },
    {
      id: "t-c3",
      num: 3,
      name: "Sfida finale",
      nodes: [
        { id: "t-n6", nodeKind: "esercizio", icon: "practice" },
        { id: "t-n7", nodeKind: "teoria", icon: "book" },
      ],
    },
  ],
  Inglese: [],
  Render: [],
};

export default function App() {
  // i dati salvati nel browser all'avvio (null = prima volta):
  // programme, livelli e tab attiva si ripristinano da qui
  const [persisted] = useState(loadPersisted);

  // ogni tab ha il suo programma; all'apertura si parte da "Test"
  const [programs, setPrograms] = useState(persisted ? persisted.programs : INITIAL_PROGRAMS);
  const [activeTab, setActiveTab] = useState(
    persisted && persisted.activeTab && TABS.includes(persisted.activeTab) ? persisted.activeTab : DEFAULT_TAB
  );
  const chapters = programs[activeTab];

  // aggiorna solo il programma della tab attiva
  const updateProgram = (updater) =>
    setPrograms((prev) => ({ ...prev, [activeTab]: updater(prev[activeTab]) }));

  // livelli colore dei bottoni: { idNodo: tapFatti }
  // (esercizio arriva a 3 → verde, teoria a 1 → verde)
  const [levels, setLevels] = useState(persisted ? persisted.levels : {});

  // popup "Aggiungi nodo" + toast "capitolo completato"
  const [popupOpen, setPopupOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // toggle accanto al RESET = MODALITÀ MODIFICA: accesa compare il
  // tasto ➕ "Aggiungi"; spenta compare il pulsante REGALO (se ci sono capitoli)
  const [editMode, setEditMode] = useState(true);

  // id del capitolo da rinominare (null = popup chiuso)
  const [editingChapterId, setEditingChapterId] = useState(null);

  // sezione attiva: "home" (sentiero) oppure "impostazioni"
  const [view, setView] = useState("home");

  // popup "dai un nome al capitolo": true finché si battezza il primo capitolo
  const [namingNew, setNamingNew] = useState(false);

  const nextId = useRef(1);
  const toastTimer = useRef(null);

  // il file .json da salvare: contenuti + livelli + tab attiva.
  // Si riscrive nel browser a ogni modifica → niente si perde.
  const persistData = {
    version: 1,
    savedAt: new Date().toISOString(),
    programs,
    levels,
    activeTab,
  };
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persistData));
    } catch {
      // storage pieno/non disponibile: l'app continua a funzionare
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [programs, levels, activeTab]);

  // spostamento sinusoidale dell'i-esimo elemento del sentiero:
  // si azzera a ogni render, quindi è una funzione pura della posizione
  // (un nodo aggiunto in coda non sposta gli elementi precedenti).
  let curveStep = 0;
  const curveStyle = () => ({ "--x": Math.round(Math.sin(curveStep++ * SINE_STEP) * SINE_AMP) + "px" });

  // stato di completamento DEL PERCORSO (tab attiva): % di nodi
  // già verdi sul totale dei nodi — guida la barra nella StatusCard.
  const totalNodes = chapters.reduce((sum, c) => sum + c.nodes.length, 0);
  const doneNodes = chapters.reduce(
    (sum, c) => sum + c.nodes.filter((n) => isNodeDone(n, levels)).length,
    0
  );
  const progressPct = totalNodes === 0 ? 0 : Math.round((doneNodes / totalNodes) * 100);

  // il capitolo "corrente" è il primo non ancora completato:
  // solo lui (e i già completati) sono giocabili, gli altri restano bloccati.
  // (-1 = percorso tutto finito → tutti sbloccati)
  const currentChapterIndex = chapters.findIndex((c) => !isChapterDone(c, levels));
  const unlockedLimit = currentChapterIndex === -1 ? chapters.length - 1 : currentChapterIndex;

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const showToast = (title, text) => {
    clearTimeout(toastTimer.current);
    setToast({ title, text });
    toastTimer.current = setTimeout(() => setToast(null), 4200);
  };

  const pressNode = (chapterIndex, node) => {
    const chapter = chapters[chapterIndex];
    const max = MAX_TAPS[node.nodeKind] || 1;
    const nextLevels = { ...levels, [node.id]: Math.min((levels[node.id] || 0) + 1, max) };
    setLevels(nextLevels);

    // il tap ha completato il capitolo? → notifica, prossimo capitolo sbloccato
    if (!isChapterDone(chapter, levels) && isChapterDone(chapter, nextLevels)) {
      if (chapters.every((c) => isChapterDone(c, nextLevels))) {
        showToast("Percorso completato! 🏆", "Hai finito tutti i capitoli: regalo in arrivo!");
      } else {
        const next = chapters[chapterIndex + 1];
        showToast("Capitolo completato! 🎉", "Sbloccato: " + (next ? chapterLabel(next) : "il prossimo capitolo"));
      }
    }
  };

  const resetAll = () => setLevels({});

  // impostazioni: ripristina il programma completo di Test (copia fresca)
  // e azzera i livelli dei suoi nodi, così riparte come nuovo.
  const restoreTest = () => {
    const fresh = structuredClone(INITIAL_PROGRAMS.Test);
    const freshIds = new Set(fresh.flatMap((c) => c.nodes.map((n) => n.id)));
    setPrograms((prev) => ({ ...prev, Test: fresh }));
    setLevels((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !freshIds.has(id))));
    showToast("Schede Test ripristinate ✅", "Il programma completo di Test è di nuovo pronto.");
  };

  // impostazioni: elimina tutto → tutte le schede vuote e zero progressi
  const clearAll = () => {
    setPrograms(Object.fromEntries(Object.keys(INITIAL_PROGRAMS).map((k) => [k, []])));
    setLevels({});
    setActiveTab(DEFAULT_TAB);
    showToast("Tutto eliminato 🗑️", "Le schede sono vuote: crea un nuovo percorso!");
  };

  // ---------- memoria .json: esporta / importa / salva ----------
  const exportJson = () => {
    downloadJson("studiolingo.json", persistData);
    showToast("Esportazione completata", "Il file studiolingo.json è stato salvato sul tuo dispositivo.");
  };

  const importJson = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (!validateImport(data)) throw new Error("formato non valido");
        setPrograms(data.programs);
        setLevels(data.levels && typeof data.levels === "object" ? data.levels : {});
        if (data.activeTab && TABS.includes(data.activeTab)) setActiveTab(data.activeTab);
        setView("home");
        showToast("Importazione riuscita! ✅", "I contenuti del file sono stati caricati nell'app.");
      } catch {
        showToast("File non valido ❌", "Usa un file .json esportato da STUDIOLINGO.");
      }
    };
    reader.readAsText(file);
  };

  // primo capitolo di una tab vuota: nasce col nome scelto nel popup
  const createChapter = (name) => {
    updateProgram((prev) => [
      ...prev,
      { id: "cap-new-" + nextId.current++, num: prev.length + 1, name, nodes: [] },
    ]);
    setNamingNew(false);
  };

  // rinomina: il numero resta, cambia solo il nome
  const editingChapter = chapters.find((c) => c.id === editingChapterId) || null;
  const renameChapter = (name) => {
    updateProgram((prev) => prev.map((c) => (c.id === editingChapterId ? { ...c, name } : c)));
    setEditingChapterId(null);
  };

  // il popup ha chiesto cosa aggiungere:
  //   "teoria" (📖 1 tap) / "esercizio" (🔨 3 tap) → nodo in fondo al sentiero
  //   "capitolo" → nuovo separatore di capitolo in fondo al sentiero
  const addNode = (kind) => {
    if (kind === "capitolo") {
      const capId = "cap-new-" + nextId.current++;
      updateProgram((prev) => [
        ...prev,
        { id: capId, num: prev.length + 1, name: "Nuovo capitolo", nodes: [] },
      ]);
      setPopupOpen(false);
      return;
    }
    const id = "new-" + nextId.current++;
    const target = chapters.length - 1;
    updateProgram((prev) =>
      prev.map((c, i) =>
        i === target
          ? {
              ...c,
              nodes: [
                ...c.nodes,
                {
                  id,
                  nodeKind: kind,
                  icon: kind === "teoria" ? "book" : "practice",
                },
              ],
            }
          : c
      )
    );
    setPopupOpen(false);
  };

  return (
    <div className="app">
      <TopBar xp={XP} streak={STREAK} />
      <SubjectTabs tabs={TABS} active={activeTab} onSelect={setActiveTab} />

      {/* notifica + popup; se il file è corrotto al boot lo segnalo */}
      {toast && <Toast title={toast.title} text={toast.text} />}
      {popupOpen && <AddNodePopup onChoose={addNode} onClose={() => setPopupOpen(false)} />}
      {editingChapter && (
        <ChapterEditPopup
          currentName={editingChapter.name}
          onSave={renameChapter}
          onClose={() => setEditingChapterId(null)}
        />
      )}
      {namingNew && (
        <ChapterEditPopup
          title="Nuovo capitolo"
          currentName=""
          onSave={createChapter}
          onClose={() => setNamingNew(false)}
        />
      )}

      <main className="main">
        {view === "settings" ? (
          <SettingsSection
            onExport={exportJson}
            onImportFile={importJson}
            onRestoreTest={restoreTest}
            onClearAll={clearAll}
            onSaveNow={() => {
              try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(persistData));
                showToast("Salvataggio completato 💾", "I dati dell'app sono aggiornati nel browser.");
              } catch {
                showToast("Salvataggio non riuscito ❌", "Storage del browser non disponibile.");
              }
            }}
          />
        ) : (
        <>
        <div className="path-zone">
          {/* RESET + toggle "mostra/nascondi aggiungi nodo" in overlay */}
          <div className="path-tools">
            <button type="button" className="reset" onClick={resetAll} title="Ripristina i bottoni alla situazione di partenza">
              <IconReset />
              <span className="reset-label">Reset</span>
            </button>
            <ShowToggle checked={editMode} onChange={setEditMode} />
          </div>

          <div className="path">
          {chapters.map((chapter, ci) => {
            const unlocked = ci <= unlockedLimit;
            const status = isChapterDone(chapter, levels) ? "done" : unlocked ? "active" : "locked";
            return (
              <Fragment key={chapter.id}>
                <ChapterLabel
                  label={chapterLabel(chapter)}
                  status={status}
                  style={curveStyle()}
                  onRename={() => setEditingChapterId(chapter.id)}
                />
                {chapter.nodes.map((node) => (
                  <PathNode
                    key={node.id}
                    {...node}
                    style={curveStyle()}
                    progress={levels[node.id] || 0}
                    max={MAX_TAPS[node.nodeKind] || 1}
                    locked={!unlocked}
                    onPress={() => pressNode(ci, node)}
                  />
                ))}
              </Fragment>
            );
          })}
          {/* tab vuota → segnaposto "dai un nome al capitolo";
              in modifica → ➕ Aggiungi; fuori modifica con almeno un
              capitolo → pulsante REGALO */}
          {chapters.length === 0 && <NewChapterButton onCreate={() => setNamingNew(true)} />}
          {editMode ? (
            <AddNodeButton onAdd={() => setPopupOpen(true)} />
          ) : chapters.length > 0 ? (
            <GiftButton />
          ) : null}
          </div>
        </div>

        <StatusCard progress={progressPct} />
        </>
        )}
      </main>

      <BottomNav
        active={view === "settings" ? "Impostazioni" : "Home"}
        onSelect={(label) => {
          if (label === "Impostazioni") setView("settings");
          else if (label === "Home") setView("home");
        }}
      />
    </div>
  );
}
