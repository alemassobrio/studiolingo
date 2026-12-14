import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import TopBar from "./components/TopBar";
import CourseDropdown from "./components/CourseDropdown";
import ChapterLabel from "./components/ChapterLabel";
import PathNode from "./components/PathNode";
import AddNodeButton from "./components/AddNodeButton";
import AddNodePopup from "./components/AddNodePopup";
import { NewTabPopup } from "./components/NewTabPopup";
import { ManagementSection } from "./components/ManagementSection";
import CourseManageModal from "./components/CourseManageModal";
import ChapterEditPopup from "./components/ChapterEditPopup";
import ChapterPopup from "./components/ChapterPopup";
import CompleteStudyPopup from "./components/CompleteStudyPopup";
import { nodeMax } from "./components/nodeColors";
import ShowToggle from "./components/ShowToggle";
import GiftButton from "./components/GiftButton";
import NewChapterButton from "./components/NewChapterButton";
import SettingsSection from "./components/SettingsSection";
import Toast from "./components/Toast";
import StatusCard from "./components/StatusCard";
import BottomNav from "./components/BottomNav";
import { detectDevice, getOrientation, isValidDeviceType, deviceLabel } from "./deviceProfile";
import { initZoomGuard } from "./zoomGuard";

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
   bottone "Aggiungi"; fuori modifica compare il pulsante "Ricompensa!"
   (da quando esiste almeno un capitolo).

   STRUTTURA MODULARE: il sentiero è uno stato React con id stabili.
   Ogni bottone di percorso ha un colore a step PERSONALIZZATO: il
   numero di step si sceglie con i bottoni −/+ quando lo aggiungi
   (default: teoria 1, esercizio 3). Il colore interpola dal colore
   di partenza (blu teoria / rosso esercizio) al verde in N step:
   i colori sono in nodeColors.js e vivono in variabili CSS inline.
   Il tasto "Aggiungi" apre un popup: scegli "teoria", "esercizio"
   oppure "aggiungi capitolo"; il nodo entra in fondo al sentiero (o
   dentro il capitolo indicato dalla gestione capitolo).

   POPUP "HO COMPLETATO LO STUDIO": premendo un bottone del percorso
   non si avanza più direttamente — si apre un popup e il contatore
   accanto avanza di uno step solo dopo la conferma.

   PROGRESSIONE A CAPITOLI: si gioca solo il primo capitolo; i nodi
   degli altri capitoli sono bloccati (argilla opaca) finché non
   completi tutti i nodi del capitolo corrente. A capitolo finito parte una notifica
   (toast) e si sblocca il capitolo successivo.
   ogni capitolo ha un numero e un nome separati (l'etichetta è
   "Cap. N · nome"): toccando l'etichetta — bloccato, corrente o
   completato, sono tutti bottoni cliccabili — si apre il popup di
   GESTIONE CAPITOLO: rinominare, riordinare le lezioni (▲▼) e
   aggiungere nuovi bottoni dentro quel capitolo.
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

// Le "materie" (i corsi) sono DINAMICHE: nascono da INITIAL_PROGRAMS
// ma si possono aggiungere (bottone "Nuovo" accanto alle tab), rinominare ed
// eliminare dalla sezione "Management Progetti" della bottom nav.
// L'elenco dei nomi si salva nel .json (campo "tabs") e si ricostruisce
// dalle chiavi di programs se manca (file vecchi).
const DEFAULT_TAB = "Test";

// nomi dei corsi in ordine: da programs (o da un file importato)
const tabNamesOf = (programs) => Object.keys(programs || INITIAL_PROGRAMS);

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

// ogni nodo ha i suoi step (node.steps, scelti quando lo aggiungi);
// il default per tipo sta in nodeColors.js (teoria 1, esercizio 3)
const isNodeDone = (node, levels) => (levels[node.id] || 0) >= nodeMax(node);
// un capitolo è completo solo se ha almeno un nodo e tutti sono verdi:
// un capitolo appena creato (vuoto) non è "completato" ma è il corrente.
const isChapterDone = (chapter, levels) =>
  chapter.nodes.length > 0 && chapter.nodes.every((n) => isNodeDone(n, levels));

// etichetta mostrata nel sentiero: "Cap. N · nome"
const chapterLabel = (ch) => "Cap. " + ch.num + " · " + ch.name;

// il più alto numeretto tra gli id "new-N"/"cap-new-N" già presenti nei
// programmi (anche importati da .json): serve per non riutilizzare id
// e creare chiavi React duplicate
const maxNumericId = (programs) => {
  let max = 0;
  for (const chapters of Object.values(programs || {}))
    for (const c of chapters || []) {
      const m = /^cap-new-(\d+)$/.exec(c.id);
      if (m) max = Math.max(max, +m[1]);
      for (const n of c.nodes || []) {
        const nm = /^new-(\d+)$/.exec(n.id);
        if (nm) max = Math.max(max, +nm[1]);
      }
    }
  return max;
};

// Il programma di ogni tab: lista di capitoli (ognuno con nodi
// teoria/esercizio). Le tab Inglese e Render NASCONO vuote: il
// contenuto lo crei tu ("Dai un nome al capitolo" + "Aggiungi" in
// modalità modifica). La tab "Test" invece nasce GIÀ PIENA con un programma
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
        { id: "t-n1", nodeKind: "teoria" },
        { id: "t-n2", nodeKind: "esercizio" },
        { id: "t-n3", nodeKind: "esercizio", pill: "Switch!" },
      ],
    },
    {
      id: "t-c2",
      num: 2,
      name: "Livello intermedio",
      nodes: [
        { id: "t-n4", nodeKind: "teoria" },
        { id: "t-n5", nodeKind: "esercizio" },
      ],
    },
    {
      id: "t-c3",
      num: 3,
      name: "Sfida finale",
      nodes: [
        { id: "t-n6", nodeKind: "esercizio" },
        { id: "t-n7", nodeKind: "teoria" },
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

  // ogni corso (tab) ha il suo programma; all'apertura si parte da "Test"
  const [programs, setPrograms] = useState(persisted ? persisted.programs : INITIAL_PROGRAMS);
  const [activeTab, setActiveTab] = useState(
    persisted && persisted.activeTab && persisted.programs && persisted.programs[persisted.activeTab]
      ? persisted.activeTab
      : DEFAULT_TAB
  );
  const tabs = tabNamesOf(programs);
  const chapters = programs[activeTab] || [];

  // aggiorna solo il programma della tab attiva
  const updateProgram = (updater) =>
    setPrograms((prev) => ({ ...prev, [activeTab]: updater(prev[activeTab]) }));

  // livelli colore dei bottoni: { idNodo: tapFatti }
  // (esercizio arriva a 3 → verde, teoria a 1 → verde)
  const [levels, setLevels] = useState(persisted ? persisted.levels : {});

  // Profilo dispositivo (smartphone / tablet-portrait / tablet-landscape /
  // desktop): al boot si legge dai dati persistiti; se assente (primo avvio)
  // si esegue una rilevazione automatica e la si salva nel .json. Il pulsante
  // "Verifica proporzioni schermo" in Impostazioni riesegue la rilevazione.
  const [deviceState, setDeviceState] = useState(() => {
    const stored = persisted && persisted.device;
    if (stored && isValidDeviceType(stored.type)) return stored;
    return detectDevice();
  });

  // Orientamento live: guida il layout adattivo e la mostra in Impostazioni.
  const [orientation, setOrientation] = useState(getOrientation);

  // popup "Aggiungi nodo" + toast "capitolo completato"
  const [popupOpen, setPopupOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // popup "Ho completato lo studio": il nodo in attesa di conferma
  const [studyPopup, setStudyPopup] = useState(null); // { ci, node }

  // capitolo gestito dal popup di gestione (tocco su un'etichetta)
  const [manageChapterId, setManageChapterId] = useState(null);

  // se impostato, il popup "Aggiungi" mette il bottone DENTRO questo
  // capitolo (dal popup di gestione); null = in fondo al sentiero
  const [addTargetChapterId, setAddTargetChapterId] = useState(null);

  // popup "nuovo corso" (bottone "Nuovo" accanto alle tab / da Management)
  const [newTabOpen, setNewTabOpen] = useState(false);

  // nome del corso aperto nella card modale di gestione (null = chiusa)
  const [manageCourseName, setManageCourseName] = useState(null);

  // toggle accanto al RESET = MODALITÀ MODIFICA: accesa compare il
  // bottone "Aggiungi"; spenta compare il pulsante "Ricompensa!" (se ci sono capitoli)
  const [editMode, setEditMode] = useState(true);

  // sezione attiva: "home" (sentiero) oppure "impostazioni"
  const [view, setView] = useState("home");

  // popup "dai un nome al capitolo": true finché si battezza il primo capitolo
  const [namingNew, setNamingNew] = useState(false);

  // partie dal più alto id numerico presente: niente collisioni
  // con nodi/capitoli creati in una sessione precedente o importati
  const nextId = useRef(maxNumericId(programs) + 1);
  const toastTimer = useRef(null);

  // il file .json da salvare: contenuti + livelli + tab attiva.
  // Memoizzato: si ricalcola solo quando cambiano i dati, non a ogni render.
  // Si riscrive nel browser a ogni modifica → niente si perde.
  const persistData = useMemo(
    () => ({
      version: 3,
      savedAt: new Date().toISOString(),
      device: deviceState,
      programs,
      levels,
      activeTab,
    }),
    [programs, levels, activeTab, deviceState]
  );
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persistData));
    } catch {
      // storage pieno/non disponibile: l'app continua a funzionare
    }
  }, [persistData]);

  // Applica il profilo di layout al documento: il CSS legge data-device
  // (custom properties per formato) e data-orientation (regole orientamento).
  useEffect(() => {
    document.documentElement.setAttribute("data-device", deviceState.type);
  }, [deviceState.type]);

  // Traccia l'orientamento con la Screen Orientation API dove supportata,
  // con fallback su orientationchange + matchMedia. Si AGGIORNA solo lo
  // stato/layout: non si chiama mai screen.orientation.lock() (vedi nota
  // in deviceProfile.js — il lock non esiste su iOS e blocca l'utente).
  useEffect(() => {
    const apply = () => {
      const next = getOrientation();
      document.documentElement.setAttribute("data-orientation", next);
      setOrientation((prev) => (prev === next ? prev : next));
    };
    apply(); // stato iniziale coerente con il dispositivo corrente

    // Tre sorgenti COMPLEMENTARI, tutte attive insieme (non mutually
    // esclusive): il change di matchMedia scatta a ogni inversione del
    // viewport (anche al resize della finestra desktop), orientationchange
    // è la rete di sicurezza legacy, screen.orientation.change copre la
    // rotazione fisica su mobile. Tenerle tutte evita stati "stali" se
    // una sola sorgente non notifica il cambio.
    const mq = window.matchMedia("(orientation: landscape)");
    const onMQ = () => apply();
    if (mq.addEventListener) mq.addEventListener("change", onMQ);
    else mq.addListener(onMQ); // Safari < 14
    window.addEventListener("orientationchange", apply);
    const so = window.screen && window.screen.orientation;
    if (so && typeof so.addEventListener === "function") {
      so.addEventListener("change", apply);
    }
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onMQ);
      else mq.removeListener(onMQ);
      window.removeEventListener("orientationchange", apply);
      if (so && typeof so.removeEventListener === "function") {
        so.removeEventListener("change", apply);
      }
    };
  }, []);

  // Blocco dei gesti di zoom (pinch, doppio tap, Ctrl+rotella) per
  // l'esperienza immersiva da home screen. Il cleanup rimuove i listener.
  useEffect(() => initZoomGuard(), []);

  // spostamento sinusoidale dell'i-esimo elemento del sentiero:
  // si azzera a ogni render, quindi è una funzione pura della posizione
  // (un nodo aggiunto in coda non sposta gli elementi precedenti).
  let curveStep = 0;
  const curveStyle = () => ({ "--x": Math.round(Math.sin(curveStep++ * SINE_STEP) * SINE_AMP) + "px" });

  // stato di completamento DEL PERCORSO (tab attiva): % di nodi
  // già verdi sul totale dei nodi — guida la barra nella StatusCard.
  // Un solo passaggio sul sentiero.
  let totalNodes = 0;
  let doneNodes = 0;
  for (const c of chapters)
    for (const n of c.nodes) {
      totalNodes++;
      if (isNodeDone(n, levels)) doneNodes++;
    }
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

  // premere un nodo: se non è già verde si apre il popup "Ho completato
  // lo studio" — il contatore avanzerà solo alla conferma.
  const pressNode = (chapterIndex, node) => {
    if ((levels[node.id] || 0) >= nodeMax(node)) return; // già completato
    setStudyPopup({ ci: chapterIndex, node });
  };

  // "Ho completato lo studio": il contatore avanza di uno step e si
  // controlla se il capitolo è completo (toast + sblocco del prossimo).
  const confirmStudy = () => {
    if (!studyPopup) return;
    const { ci, node } = studyPopup;
    const chapter = chapters[ci];
    const nextLevels = {
      ...levels,
      [node.id]: Math.min((levels[node.id] || 0) + 1, nodeMax(node)),
    };
    setStudyPopup(null);
    setLevels(nextLevels);

    if (!isChapterDone(chapter, levels) && isChapterDone(chapter, nextLevels)) {
      if (chapters.every((c) => isChapterDone(c, nextLevels))) {
        showToast("Percorso completato!", "Hai finito tutti i capitoli: regalo in arrivo!");
      } else {
        const next = chapters[ci + 1];
        showToast("Capitolo completato!", "Sbloccato: " + (next ? chapterLabel(next) : "il prossimo capitolo"));
      }
    }
  };

  const resetAll = () => setLevels({});

  // "Verifica proporzioni schermo": riesegue la rilevazione e aggiorna il
  // profilo salvato nel .json. Utile quando lo stesso file viene aperto su
  // un dispositivo diverso, o dopo un cambio di formato ambiguo.
  const verifyScreen = () => {
    const next = detectDevice();
    setDeviceState(next);
    showToast("Proporzioni schermo verificate", "Profilo di layout: " + deviceLabel(next.type) + ".");
  };

  // impostazioni: ripristina il programma completo di Test (copia fresca)
  // e azzera i livelli dei suoi nodi, così riparte come nuovo.
  const restoreTest = () => {
    const fresh = structuredClone(INITIAL_PROGRAMS.Test);
    const freshIds = new Set(fresh.flatMap((c) => c.nodes.map((n) => n.id)));
    setPrograms((prev) => ({ ...prev, Test: fresh }));
    setLevels((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !freshIds.has(id))));
    showToast("Schede Test ripristinate", "Il programma completo di Test è di nuovo pronto.");
  };

  // impostazioni: elimina tutto → tutte le schede vuote e zero progressi
  const clearAll = () => {
    setPrograms(Object.fromEntries(Object.keys(INITIAL_PROGRAMS).map((k) => [k, []])));
    setLevels({});
    setActiveTab(DEFAULT_TAB);
    showToast("Tutto eliminato", "Le schede sono vuote: crea un nuovo percorso!");
  };

  // ---------- gestione dei corsi (le tab): crea / rinomina / elimina ----------
  const createTab = (name) => {
    if (!name || programs[name]) return; // vuoto o gia' esistente
    setPrograms((prev) => ({ ...prev, [name]: [] }));
    setActiveTab(name);
    setNewTabOpen(false);
    showToast("Corso creato!", "\"" + name + "\" e' pronto: crea il primo capitolo.");
  };

  // rinomina: l'ordine delle tab segue quello di programs
  const renameTab = (oldName, newName) => {
    if (!newName || oldName === newName || programs[newName]) return;
    setPrograms((prev) =>
      Object.fromEntries(Object.entries(prev).map(([k, v]) => [k === oldName ? newName : k, v]))
    );
    if (activeTab === oldName) setActiveTab(newName);
    // i livelli restano agganciati agli id dei nodi, non cambiano
  };

  // eliminare un corso toglie anche i livelli dei suoi nodi;
  // se era l'ultimo, l'app parte da un corso vuoto di default
  const deleteTab = (name) => {
    setPrograms((prev) => {
      const rest = Object.fromEntries(Object.entries(prev).filter(([k]) => k !== name));
      if (Object.keys(rest).length === 0) return { Test: [] };
      return rest;
    });
    const goneIds = new Set((programs[name] || []).flatMap((c) => c.nodes.map((n) => n.id)));
    if (goneIds.size > 0) {
      setLevels((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !goneIds.has(id))));
    }
    if (activeTab === name) {
      setActiveTab(Object.keys(programs).find((k) => k !== name) || DEFAULT_TAB);
    }
    showToast("Corso eliminato", "\"" + name + "\" e tutti i suoi contenuti sono stati rimossi.");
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
        if (data.activeTab && data.programs[data.activeTab]) setActiveTab(data.activeTab);
        else if (!data.programs[DEFAULT_TAB]) setActiveTab(Object.keys(data.programs)[0]);
        setView("home");
        showToast("Importazione riuscita!", "I contenuti del file sono stati caricati nell'app.");
      } catch {
        showToast("File non valido", "Usa un file .json esportato da STUDIOLINGO.");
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

  // ---------- gestione capitolo (popup aperto da ogni etichetta) ----------
  const manageChapter = chapters.find((c) => c.id === manageChapterId) || null;

  // rinomina: il numero resta, cambia solo il nome
  const renameChapter = (chapterId, name) => {
    updateProgram((prev) => prev.map((c) => (c.id === chapterId ? { ...c, name } : c)));
  };

  // riordina le lezioni del capitolo: scambia la lezione i-esima con
  // la vicina (dir = −1 su, +1 giù)
  const moveNode = (chapterId, index, dir) => {
    updateProgram((prev) =>
      prev.map((c) => {
        if (c.id !== chapterId) return c;
        const j = index + dir;
        if (j < 0 || j >= c.nodes.length) return c;
        const nodes = [...c.nodes];
        [nodes[index], nodes[j]] = [nodes[j], nodes[index]];
        return { ...c, nodes };
      })
    );
  };

  // il popup "Aggiungi" ha chiesto cosa aggiungere:
  //   "teoria" / "esercizio" (+ steps scelti con −/+) → nuovo bottone
  //     dentro il capitolo di addTargetChapterId (se impostato),
  //     altrimenti in fondo al sentiero
  //   "capitolo" → nuovo separatore di capitolo in fondo al sentiero
  const closeAddPopup = () => {
    setPopupOpen(false);
    setAddTargetChapterId(null);
  };
  const addNode = (kind, steps = 1) => {
    if (kind === "capitolo") {
      const capId = "cap-new-" + nextId.current++;
      updateProgram((prev) => [
        ...prev,
        { id: capId, num: prev.length + 1, name: "Nuovo capitolo", nodes: [] },
      ]);
      closeAddPopup();
      return;
    }
    const id = "new-" + nextId.current++;
    const target = addTargetChapterId
      ? chapters.findIndex((c) => c.id === addTargetChapterId)
      : chapters.length - 1;
    if (target >= 0) {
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
                    steps, // step dal colore di partenza al verde
                  },
                ],
              }
            : c
        )
      );
    }
    closeAddPopup();
  };

  // capitolo di destinazione del popup "Aggiungi" (per il testo del popup)
  const addPopupTarget = chapters.find((c) => c.id === addTargetChapterId) || null;

  return (
    <div className="app">
      <TopBar xp={XP} streak={STREAK} />
      {/* selector a tendina "Scegli Corso": in overlay (position fisso
          fuori dal flusso) — nessuna riga nel layout: il sentiero scorre
          sotto di esso. Il trigger si allinea all'altezza di RESET + toggle */}
      {/* overlay fuori dal flusso: trigger "Scegli Corso" a sinistra e
          gruppo RESET + toggle a destra, entrambi alla stessa altezza */}
      <div className="overlay-bar">
        {/* MODIFICA 2: il trigger (ora a icona hamburger) viene montato
            SOLO nella schermata Home. Nelle altre viste il pulsante non
            e' presente nel DOM: .overlay-bar e' position:absolute con
            pointer-events:none, quindi la sua assenza non provoca
            alcuno spostamento di layout ne' stili rotti. */}
        {view === "home" && (
          <CourseDropdown
            tabs={tabs}
            active={activeTab}
            onTabSelect={setActiveTab}
            onAddTab={() => setNewTabOpen(true)}
          />
        )}
        {view === "home" && (
          <div className="path-tools">
            <button type="button" className="reset" onClick={resetAll} title="Ripristina i bottoni alla situazione di partenza">
              Reset
            </button>
            <ShowToggle checked={editMode} onChange={setEditMode} />
          </div>
        )}
      </div>
      {/* notifica + popup; se il file è corrotto al boot lo segnalo */}
      {toast && <Toast title={toast.title} text={toast.text} />}
      {popupOpen && (
        <AddNodePopup
          onChoose={addNode}
          onClose={closeAddPopup}
          targetLabel={addPopupTarget ? chapterLabel(addPopupTarget) : null}
        />
      )}
      {studyPopup && (
        <CompleteStudyPopup
          nodeKind={studyPopup.node.nodeKind}
          progress={levels[studyPopup.node.id] || 0}
          max={nodeMax(studyPopup.node)}
          onConfirm={confirmStudy}
          onClose={() => setStudyPopup(null)}
        />
      )}
      {manageChapter && (
        <ChapterPopup
          chapter={manageChapter}
          onRename={(name) => renameChapter(manageChapter.id, name)}
          onMove={(index, dir) => moveNode(manageChapter.id, index, dir)}
          onAddNode={() => {
            setAddTargetChapterId(manageChapter.id);
            setManageChapterId(null);
            setPopupOpen(true);
          }}
          onClose={() => setManageChapterId(null)}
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
      {newTabOpen && (
        <NewTabPopup
          nameTaken={tabs}
          onCreate={createTab}
          onClose={() => setNewTabOpen(false)}
        />
      )}
      {manageCourseName && programs[manageCourseName] && (
        <CourseManageModal
          courseName={manageCourseName}
          chapters={programs[manageCourseName]}
          levels={levels}
          takenNames={tabs}
          onRenameCourse={renameTab}
          onSetChapters={(updater) =>
            setPrograms((prev) => ({
              ...prev,
              [manageCourseName]: updater(prev[manageCourseName] || []),
            }))
          }
          onSetNodeLevel={(nodeId, level) =>
            setLevels((prev) => {
              const next = { ...prev };
              if (level === null) delete next[nodeId];
              else next[nodeId] = level;
              return next;
            })
          }
          onDeleteCourse={(name) => { deleteTab(name); setManageCourseName(null); }}
          onGoToPath={() => { setActiveTab(manageCourseName); setManageCourseName(null); setView("home"); }}
          onClose={() => setManageCourseName(null)}
          onToast={showToast}
        />
      )}

      <main className="main">
        {/* RESET + toggle: ora vivono nell'.overlay-bar sopra il sentiero */}
        {view === "management" ? (
          <ManagementSection
            programs={programs}
            levels={levels}
            activeTab={activeTab}
            onAddTab={() => setNewTabOpen(true)}
            onRenameTab={renameTab}
            onDeleteTab={deleteTab}
            onManageTab={setManageCourseName}
            onOpenTab={(name) => {
              setActiveTab(name);
              setView("home");
            }}
          />
        ) : view === "settings" ? (
          <SettingsSection
            onExport={exportJson}
            onImportFile={importJson}
            onRestoreTest={restoreTest}
            onClearAll={clearAll}
            deviceType={deviceState.type}
            orientation={orientation}
            onVerifyScreen={verifyScreen}
            onSaveNow={() => {
              try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(persistData));
                showToast("Salvataggio completato", "I dati dell'app sono aggiornati nel browser.");
              } catch {
                showToast("Salvataggio non riuscito", "Storage del browser non disponibile.");
              }
            }}
          />
        ) : (
        <>
        <div className="path-zone">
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
                  onOpen={() => setManageChapterId(chapter.id)}
                />
                {chapter.nodes.map((node) => (
                  <PathNode
                    key={node.id}
                    {...node}
                    style={curveStyle()}
                    progress={levels[node.id] || 0}
                    max={nodeMax(node)}
                    locked={!unlocked}
                    onPress={() => pressNode(ci, node)}
                  />
                ))}
              </Fragment>
            );
          })}
          {/* tab vuota → segnaposto "dai un nome al capitolo";
              in modifica → bottone "Aggiungi"; fuori modifica con almeno
              un capitolo → pulsante "Ricompensa!" */}
          {chapters.length === 0 && <NewChapterButton onCreate={() => setNamingNew(true)} />}
          {editMode ? (
            <AddNodeButton onAdd={() => setPopupOpen(true)} />
          ) : chapters.length > 0 ? (
            <GiftButton />
          ) : null}
          </div>
        </div>
        </>
        )}
      </main>

      {/* card "Completamento percorso": fascia FISSA tra l'area scorrevole
          e la bottom nav — nessun bottone può apparire nello spazio tra
          i suoi bordi e la nav (l'area scorre solo sopra di essa). */}
      {view === "home" && <StatusCard progress={progressPct} />}

      <BottomNav
        active={view === "settings" ? "Impostazioni" : view === "management" ? "Management Progetti" : "Home"}
        onSelect={(label) => {
          if (label === "Impostazioni") setView("settings");
          else if (label === "Management Progetti") setView("management");
          else if (label === "Home") setView("home");
        }}
      />
    </div>
  );
}
