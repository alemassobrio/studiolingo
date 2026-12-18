import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import TopBar from "./components/TopBar";
import CourseDropdown from "./components/CourseDropdown";
import ChapterLabel from "./components/ChapterLabel";
import PathNode from "./components/PathNode";
import { NewTabPopup } from "./components/NewTabPopup";
import { ManagementSection } from "./components/ManagementSection";
import CourseManageModal from "./components/CourseManageModal";
import ChapterEditPopup from "./components/ChapterEditPopup";
import ChapterPopup from "./components/ChapterPopup";
import NewChapterButton from "./components/NewChapterButton";
import ProgressSection from "./components/ProgressSection";
import CompleteStudyPopup from "./components/CompleteStudyPopup";
import NotePopup from "./components/NotePopup";
import { nodeMax } from "./components/nodeColors";
import GiftButton from "./components/GiftButton";
import SettingsSection from "./components/SettingsSection";
import WishlistSection, { PrizePopup } from "./components/WishlistSection";
import Toast from "./components/Toast";
import StatusCard from "./components/StatusCard";
import BottomNav from "./components/BottomNav";
import { detectDevice, getOrientation, isValidDeviceType, deviceLabel } from "./deviceProfile";
import { initZoomGuard } from "./zoomGuard";
import {
  SEED_PROGRAMS,
  SEED_LEVELS,
  SEED_ACTIVE_TAB,
  SEED_WISHLIST,
  TEST_PROGRAM,
} from "./seedData";

/* ============================================================
   STUDIOLINGO — schermata Home

   MEMORIA IN .JSON: i contenuti (programmi) e i livelli dei bottoni
   si salvano nel browser (localStorage, chiave STUDIOLINGO_DATA_v1)
   a ogni modifica, così restano sempre all'apertura dell'app.
   Dalla voce "Impostazioni" della bottom nav si può esportare o
   importare il file .json su/from disco.

   LE TAB SI COSTRUISCONO: nascono vuote ("Dai un nome al capitolo")
   tranne la tab "Test", demo per provare subito le meccaniche.
   In coda al sentiero compare il pulsante "Ricompensa!" (da quando
   esiste almeno un capitolo). I nodi si aggiungono dalla gestione del
   corso: "Modifica" di ogni corso nella sezione Management.

   STRUTTURA MODULARE: il sentiero è uno stato React con id stabili.
   Ogni bottone di percorso ha un colore a step PERSONALIZZATO: il
   numero di step si sceglie con i bottoni −/+ quando lo aggiungi
   (default: teoria 1, esercizio 3). Il colore interpola dal colore
   di partenza (blu teoria / rosso esercizio) al verde in N step:
   i colori sono in nodeColors.js e vivono in variabili CSS inline.
   Nella card di gestione scegli "teoria" o "esercizio" e il numero
   di step — con anteprima dei colori dal colore di partenza al verde
   — e il nodo entra nel capitolo scelto.

   POPUP "HO COMPLETATO LO STUDIO": premendo un bottone del percorso
   non si avanza più direttamente — si apre un popup e il contatore
   accanto avanza di uno step solo dopo la conferma.

   PROGRESSIONE A CAPITOLI: si gioca solo il primo capitolo; i nodi
   degli altri capitoli sono bloccati (argilla opaca) finché non
   completi tutti i nodi del capitolo corrente. A capitolo finito parte una notifica
   (toast) e si sblocca il capitolo successivo.
   ogni capitolo ha un numero e un nome separati (l'etichetta è
   "Cap. N · nome"): toccando l'etichetta — bloccato, corrente o
   completato, sono tutti bottoni cliccabili — si apre il popup del
   capitolo: rinominare, aggiungere nuovi bottoni e consultare il
   QUESTIONARIO DI AUTOVALUTAZIONE dei suoi argomenti (checkbox a
   tre stati: verde capito / giallo da rivedere / blu non affrontato).
   Il riordino delle lezioni NON è più qui: si fa trascinando le
   maniglie nella sezione "Gestione corsi".

   OBIETTIVI DI APPRENDIMENTO: ogni capitolo può portare una lista
   di argomenti (campo "topics"), generata importando il .json del
   corso (Gestione corso → "Importa .json") o aggiunti a mano.
   La sezione "Grafici e progressi" disegna una torta verde/gialla/
   blu per corso a partire dagli stati delle checkbox.
   Il sentiero non è zig-zag ma ONDA SINUSOIDALE: ogni elemento
   (capitolo o nodo) riceve uno spostamento laterale sin(i) via CSS
   --x, come il percorso di Duolingo.
   Il RESET azzera i livelli di tutti i nodi, anche quelli aggiunti.
   ============================================================ */

// curva del sentiero: oscillazione laterale di ogni elemento.
// amp = spostamento massimo (px), step = quanto la fase avanza
// per elemento. STEP ≈ 2π/10 (un periodo ogni ~10 elementi, onda
// LENTA): con step grandi l'elemento successivo "scappava" rispetto
// al precedente e si vedevano salti (fino a 45px tra due vicini);
// con 2π/10 il salto massimo tra elementi consecutivi scende a 27px
// e il pendio non si inverte mai bruscamente.
const SINE_AMP = 46;
const SINE_STEP = (Math.PI * 2) / 10;

// Il tondo "annotazioni" (R3) vive nel flusso del sentiero ma resta
// sulla STESSA ascissa X per tutti i bottoni: l'offset che compensa la
// curva sinusoidale è nel margine sinistro CSS di .node-notes
// (mezza larghezza del disco + meta' del tondo + 2px di scarto, con
// valori ridotti sotto i 400px di schermo).

// Le "materie" (i corsi) sono DINAMICHE: al primo avvio nascono dal SEED
// (seedData.js), poi si possono aggiungere (bottone "Nuovo" accanto alle
// tab), rinominare ed eliminare dalla sezione "Management Progetti" della
// bottom nav. "Elimina tutto" le azzera del tutto: programs resta vuoto.
const DEFAULT_TAB = "Test";

// nomi dei corsi in ordine: da programs (o da un file importato).
// Con "Elimina tutto" programs è vuoto e la lista resta VUOTA: niente
// più il corso "Test" fantasma nei checkbox della wishlist o in gestione.
const tabNamesOf = (programs) => Object.keys(programs || {});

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
// SEED_PROGRAMS (ogni chiave = tab con lista di capitoli/nodi); un
// programs vuoto è lecito (file salvato dopo "Elimina tutto")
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

// R2: il nome di default di un'esercitazione è "esercitazione-<n>", dove
// <n> è il numero del bottone fra tutti i bottoni ESERCIZIO del corso
// (in ordine di sentiero). Il nome personalizzato vive su node.name.
const countExerciseIndex = (chapters) => {
  const map = new Map(); // id nodo → numero esercizio (1-based)
  let n = 0;
  for (const c of chapters || [])
    for (const node of c.nodes || [])
      if (node.nodeKind === "esercizio") map.set(node.id, ++n);
  return map;
};

// R3/R4: tutte le note del corso, in ordine cronologico per NUMERO di
// esercitazione (non per ordine di inserimento): se completo prima
// l'esercitazione 3 e poi la 2, le note della 2 vengono mostrate prima.
// Ogni voce: { exNum, exerciseName, text, at }.
const collectNotes = (chapters, notes) => {
  const exIdx = countExerciseIndex(chapters);
  const out = [];
  for (const [nodeId, list] of Object.entries(notes || {})) {
    if (!Array.isArray(list)) continue;
    const exNum = exIdx.get(nodeId) ?? Number.MAX_SAFE_INTEGER; // nodi rimossi: in fondo
    for (const text of list) out.push({ exNum, nodeId, text });
  }
  out.sort((a, b) => a.exNum - b.exNum);
  return out;
};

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
// teoria/esercizio). Le tab nascono vuote: il contenuto lo crei tu
// ("Dai un nome al capitolo" + gestione del corso). La tab "Test"
// invece nasce GIÀ PIENA con il programma demo completo.
// Gli id dei nodi/capitoli sono stabili: i progressi sono agganciati
// all'id, non alla posizione, e le tab non si contaminano fra loro.
// I capitoli si sbloccano in ordine: si gioca solo quello "corrente"
// (il primo non ancora completato) finché tutti i suoi nodi non sono verdi.
// NB: il programma demo di default NON vive più qui: è TEST_PROGRAM in
// seedData.js (usato dal seed iniziale e da "Ripristina schede Test").

export default function App() {
  // i dati salvati nel browser all'avvio (null = prima volta):
  // programme, livelli e tab attiva si ripristinano da qui
  const [persisted] = useState(loadPersisted);

  // ogni corso (tab) ha il suo programma: senza dati salvati si
  // parte dal SEED (backup dell'utente: Test/Analisi/Chimica), cosi'
  // l'app e' gia' pronta da testare
  const [programs, setPrograms] = useState(persisted ? persisted.programs : SEED_PROGRAMS);
  const [activeTab, setActiveTab] = useState(
    persisted && persisted.activeTab && persisted.programs && persisted.programs[persisted.activeTab]
      ? persisted.activeTab
      : SEED_PROGRAMS[SEED_ACTIVE_TAB] ? SEED_ACTIVE_TAB : DEFAULT_TAB
  );
  const tabs = tabNamesOf(programs);
  const chapters = programs[activeTab] || [];

  // aggiorna solo il programma della tab attiva
  const updateProgram = (updater) =>
    setPrograms((prev) => ({ ...prev, [activeTab]: updater(prev[activeTab]) }));

  // livelli colore dei bottoni: { idNodo: tapFatti }
  // (esercizio arriva a 3 → verde, teoria a 1 → verde)
  const [levels, setLevels] = useState(persisted ? persisted.levels : SEED_LEVELS);

  // R3: annotazioni per esercizio: { idNodo: ["nota 1", "nota 2"] } —
  // una nota per ogni a capo premuto nel popup "annotazioni".
  // Persiste nel .json come il resto (campo "notes").
  const [notes, setNotes] = useState(
    persisted && persisted.notes && typeof persisted.notes === "object"
      ? persisted.notes
      : {}
  );

  // R3: bottone il cui popup annotazioni è aperto (id del nodo)
  const [notesNode, setNotesNode] = useState(null);

  // menu a tendina "Scegli Corso": lo stato vive QUI (lifted) cosi'
  // il menu si apre SOLO dal nome corso nella card "Completamento"
  // (il pulsante hamburger ☰ è stato rimosso su richiesta —
  // CourseDropdown riceve hideTrigger). null = chiuso;
  // { anchor: "card", top } = aperto ancorato alla card (top = bottom
  // del nome corso in coordinate viewport): il menu appare appena
  // sopra la card, salendo dal basso.
  // FIX glitch chiusura: separo "aperto" da "anchor/top". Un flag
  // dropdownOpen che diventa false durante la transizione di chiusura
  // NON deve smontare .menuCard (top:auto + bottom inline), altrimenti
  // il menu salterebbe a top:112px (in cima allo schermo) a metà
  // animazione. Anchor e top restano quindi fissi finché il menu
  // viene riaperto; solo alla riapertura vengono aggiornati.
  // FIX glitch chiusura: il menu vive SOLO in anchor "card" (il trigger
  // ☰ è stato rimosso). menuState tiene anchor+top aggiornati alla card;
  // dropdownOpen è un flag separato che diventa false durante la transizione
  // di chiusura SENZA smontare .menuCard (che causava il "salto" in cima).
  const [menuState, setMenuState] = useState(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  // anchor fisso a "card": il menu non ha mai un anchor "top" perché
  // il trigger hamburger non esiste più.
  const dropdownAnchor = "card";

  // OBIETTIVI "senza capitoli": sezioni importate dal .json che
  // vivono solo nel questionario, agganciate al NOME del corso:
  // { nomeCorso: [ { id, name, cfu, topics: [{id, text, status}] } ] }
  const [objectives, setObjectives] = useState(
    persisted && persisted.objectives && typeof persisted.objectives === "object"
      ? persisted.objectives
      : {}
  );

  // WISHLIST: obiettivi personali (lunga/breve durata) associati
  // opzionalmente a uno o più corsi. Persiste nel .json come il
  // resto (campo "wishlist"). I goal si tengono SEMPRE in memoria:
  // riscattati e "orfani" (corso eliminato → perde il flag di
  // associazione) non si cancellano mai.
  // al primo avvio (nessun file in localStorage) la wishlist parte dal
  // SEED: obiettivi d'esempio, alcuni associati a "Test", per poter
  // provare subito tutte le sue meccaniche. Da li' in avanti vale
  // sempre quello che l'app ha salvato.
  const [wishlist, setWishlist] = useState(
    persisted && Array.isArray(persisted.wishlist)
      ? persisted.wishlist
      : structuredClone(SEED_WISHLIST)
  );

  // premio del sentiero: il long-term del corso attivo (null se
  // il corso non ne ha — il bottone "Ricompensa!" allora mostra
  // il toast "nessuna ricompensa associata")
  const courseGoal = wishlist.find(
    (g) => g.type === "long" && g.courseIds.includes(activeTab)
  ) || null;

  const addGoal = (id, text, type, courseIds) =>
    setWishlist((prev) => [...prev, { id, text, type, courseIds, redeemedLessons: [], redeemedAt: null }]);

  // eliminazione MANUALE di un goal (cestino nella wishlist): i goal
  // non si cancellano mai in automatico — solo con doppia pressione.
  const deleteGoal = (goalId) =>
    setWishlist((prev) => prev.filter((g) => g.id !== goalId));

  // riscatto: long → marca redeemedAt; short → aggiunge la lezione
  // (nodo) appena completata tra quelle non ancora riscattate.
  const redeemGoal = (goalId) =>
    setWishlist((prev) =>
      prev.map((g) => {
        if (g.id !== goalId) return g;
        if (g.type === "long") return { ...g, redeemedAt: new Date().toISOString() };
        const pending = (programs[activeTab] || []).flatMap((c) =>
          c.nodes
            .filter((n) => (levels[n.id] || 0) >= nodeMax(n))
            .map((n) => n.id)
            .filter((id) => !g.redeemedLessons.includes(id))
        );
        if (pending.length === 0) return g;
        return { ...g, redeemedAt: g.redeemedAt || new Date().toISOString(), redeemedLessons: [...g.redeemedLessons, ...pending] };
      })
    );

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

  // toast "capitolo completato"
  const [toast, setToast] = useState(null);

  // numero di ogni bottone ESERCIZIO del corso attivo (1-based, in ordine
  // di sentiero): serve per i default "esercitazione-<n>" (R2) e per
  // ordinare le annotazioni per numero di esercitazione (R4)
  const exIdx = useMemo(() => countExerciseIndex(chapters), [chapters]);

  // R2: il nome mostrato di un nodo: quello salvato, o il default
  // "esercitazione-<numero>" per gli esercizi, "teoria" per la teoria.
  // Usato sia nel sentiero (PathNode) sia nei popup (studio/annotazioni).
  const nodeNameOf = (node) =>
    node.name ||
    (node.nodeKind === "esercizio" ? "esercitazione-" + (exIdx.get(node.id) || 1) : "teoria");

  // R3: il tondo "annotazioni" resta sulla stessa ascissa X per tutti i
  // bottoni: l'offset è nel margine sinistro CSS di .node-notes
  // (compensa la curva del disco), nessun offset qui in JS.

  // popup "Ho completato lo studio": il nodo in attesa di conferma
  const [studyPopup, setStudyPopup] = useState(null); // { ci, node }

  // capitolo gestito dal popup di gestione (tocco su un'etichetta)
  const [manageChapterId, setManageChapterId] = useState(null);

  // popup "nuovo corso" (bottone "Nuovo" accanto alle tab / da Management)
  const [newTabOpen, setNewTabOpen] = useState(false);

  // nome del corso aperto nella card modale di gestione (null = chiusa)
  const [manageCourseName, setManageCourseName] = useState(null);

  // sezione attiva: "home" (sentiero) oppure "impostazioni"
  const [view, setView] = useState("home");

  // popup "dai un nome al capitolo": true finché si battezza il primo capitolo
  const [namingNew, setNamingNew] = useState(false);

  // id del goal il cui premio è aperto nel popup (dal bottone
  // "Ricompensa!" del sentiero; la sezione wishlist lo gestisce in interno)
  const [wishPrize, setWishPrize] = useState(null);

  // partie dal più alto id numerico presente: niente collisioni
  // con nodi/capitoli creati in una sessione precedente o importati
  const nextId = useRef(maxNumericId(programs) + 1);
  const toastTimer = useRef(null);

  // il file .json da salvare: contenuti + livelli + tab attiva.
  // Memoizzato: si ricalcola solo quando cambiano i dati, non a ogni render.
  // Si riscrive nel browser a ogni modifica → niente si perde.
  const persistData = useMemo(
    () => ({
      version: 5,
      savedAt: new Date().toISOString(),
      device: deviceState,
      programs,
      levels,
      notes,
      objectives,
      wishlist,
      activeTab,
    }),
    [programs, levels, notes, objectives, wishlist, activeTab, deviceState]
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
  // ogni step fatto dentro un nodo vale 1/max del percorso: la barra
  // avanza GIA' durante gli step intermedi delle esercitazioni, non
  // solo quando il bottone diventa verde (0% → 1/3 → 2/3 → 100%).
  let doneSteps = 0;
  for (const c of chapters)
    for (const n of c.nodes) {
      const max = nodeMax(n);
      doneSteps += Math.min(levels[n.id] || 0, max) / max;
    }
  const progressPct = totalNodes === 0 ? 0 : Math.round((doneSteps / totalNodes) * 100);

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

  // counter che fa "rimbalzare" la barra alla fine di ogni salto:
  // cambia solo quando un nodo si completa (vedi confirmStudy) e va
  // come key su fill e caramella per riavviare l'animazione bounce.
  const [barBump, setBarBump] = useState(0);

  // R2: rinomina un bottone del percorso (node.name, persistente nel .json)
  const renameNode = (ci, nodeId, name) => {
    const clean = name.trim();
    if (!clean) return;
    setPrograms((prev) => {
      const next = { ...prev };
      const list = [...(next[activeTab] || [])];
      const chapter = list[ci];
      if (!chapter) return prev;
      list[ci] = { ...chapter, nodes: chapter.nodes.map((n) => (n.id === nodeId ? { ...n, name: clean } : n)) };
      next[activeTab] = list;
      return next;
    });
  };

  // R3: salva una nuova nota per l'esercizio (una a capo = una nota)
  const addNote = (nodeId, text) => {
    const clean = text.trim();
    if (!clean) return;
    setNotes((prev) => ({ ...prev, [nodeId]: [...(prev[nodeId] || []), clean] }));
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
    // animazione della barra: alla conferma lo step e' "fatto" → la
    // barra salta di 1/max con velocita' crescente + rimbalzo finale
    const bumped = (nextLevels[node.id] || 0) >= nodeMax(node);
    setLevels(nextLevels);
    if (bumped) setBarBump((b) => b + 1);

    if (!isChapterDone(chapter, levels) && isChapterDone(chapter, nextLevels)) {
      if (chapters.every((c) => isChapterDone(c, nextLevels))) {
        // "regalo in arrivo" si dice SOLO se il premio esiste davvero:
        // un long-term associato a questo corso, ancora da riscattare
        const gift = wishlist.find((g) => g.type === "long" && g.courseIds.includes(activeTab));
        showToast(
          "Percorso completato!",
          gift && !gift.redeemedAt
            ? "Hai finito tutti i capitoli: il tuo premio a lungo termine è sbloccato!"
            : "Hai finito tutti i capitoli. Assegna un premio a questo corso nella Wishlist."
        );
      } else {
        const next = chapters[ci + 1];
        showToast("Capitolo completato!", "Sbloccato: " + (next ? chapterLabel(next) : "il prossimo capitolo"));
      }
    }
  };

  // "Ripristina i bottoni": doppia pressione — azzera SOLO i livelli del
  // percorso (contenuti, note, obiettivi e wishlist restano intatti)
  const resetAll = () => setLevels({});
  const [resetArmed, setResetArmed] = useState(false);
  const pressReset = () => {
    if (!resetArmed) {
      setResetArmed(true);
      setTimeout(() => setResetArmed(false), 3000);
      showToast("Ripristinare il percorso?", "Tocca ancora per azzerare i progressi dei bottoni. I contenuti restano.");
      return;
    }
    setResetArmed(false);
    resetAll();
    showToast("Percorso ripristinato", "I bottoni sono tornati al punto di partenza.");
  };

  // "Verifica proporzioni schermo": riesegue la rilevazione e aggiorna il
  // profilo salvato nel .json. Utile quando lo stesso file viene aperto su
  // un dispositivo diverso, o dopo un cambio di formato ambiguo.
  const verifyScreen = () => {
    const next = detectDevice();
    setDeviceState(next);
    showToast("Proporzioni schermo verificate", "Profilo di layout: " + deviceLabel(next.type) + ".");
  };

  // impostazioni: "Ripristina schede Test" → torna alla versione
  // di default: la tab Test viene sostituita dal programma demo
  // completo (TEST_PROGRAM) con i suoi livelli azzerati, così ogni
  // meccanica dell'app è di nuovo attivabile. Le altre tab non
  // vengono toccate.
  const restoreTest = () => {
    const fresh = structuredClone(TEST_PROGRAM);
    const freshIds = new Set(fresh.flatMap((c) => c.nodes.map((n) => n.id)));
    setPrograms((prev) => ({ ...prev, Test: fresh }));
    setLevels((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !freshIds.has(id))));
    setActiveTab("Test");
    // la wishlist torna al SEED (gli stessi obiettivi d'esempio del
    // primo avvio): id stabili, quindi se il ripristino viene fatto
    // due volte i goal non si duplicano — si rimettono al punto di
    // partenza. I goal già riscattati dell'utente vengono invece
    // SOSTITUITI: qui si ripristina la versione demo, non si fondono.
    setWishlist(structuredClone(SEED_WISHLIST));
    showToast(
      "Schede Test ripristinate",
      "Programma completo di Test di nuovo pronto, con gli obiettivi d'esempio nella Wishlist."
    );
  };

  // impostazioni: "Elimina tutto" → elimina PROPRIAMENTE tutto, compresi
  // i corsi: programs diventa vuoto (nessun corso resta nell'app), si
  // azzerano livelli, note, obiettivi (questionari) e wishlist.
  const clearAll = () => {
    setPrograms({});
    setLevels({});
    setNotes({});
    setObjectives({});
    setWishlist([]);
    setActiveTab(DEFAULT_TAB);
    showToast("Tutto eliminato", "Corsi, livelli, note, obiettivi e wishlist: riparti da zero!");
  };

  // ---------- gestione dei corsi (le tab): crea / rinomina / elimina ----------
  const createTab = (name) => {
    if (!name || programs[name]) return; // vuoto o gia' esistente
    setPrograms((prev) => ({ ...prev, [name]: [] }));
    setActiveTab(name);
    setNewTabOpen(false);
    showToast("Corso creato!", "\u201C" + name + "\u201D è pronto: crea il primo capitolo.");
  };

  // rinomina: l'ordine delle tab segue quello di programs
  const renameTab = (oldName, newName) => {
    if (!newName || oldName === newName || programs[newName]) return;
    setPrograms((prev) =>
      Object.fromEntries(Object.entries(prev).map(([k, v]) => [k === oldName ? newName : k, v]))
    );
    if (activeTab === oldName) setActiveTab(newName);
    // gli obiettivi "senza capitoli" seguono il nome del corso
    setObjectives((prev) => {
      if (!(oldName in prev)) return prev;
      const next = { ...prev, [newName]: prev[oldName] };
      delete next[oldName];
      return next;
    });
    // la wishlist segue il nome del corso nelle associazioni
    setWishlist((prev) =>
      prev.map((g) =>
        g.courseIds.includes(oldName)
          ? { ...g, courseIds: g.courseIds.map((n) => (n === oldName ? newName : n)) }
          : g
      )
    );
    // i livelli restano agganciati agli id dei nodi, non cambiano
  };

  // eliminare un corso toglie anche i livelli dei suoi nodi;
  // se era l'ultimo, l'app parte da un corso vuoto di default
  const deleteTab = (name) => {
    setPrograms((prev) => {
      const rest = Object.fromEntries(Object.entries(prev).filter(([k]) => k !== name));
      return rest;
    });
    const goneIds = new Set((programs[name] || []).flatMap((c) => c.nodes.map((n) => n.id)));
    if (goneIds.size > 0) {
      setLevels((prev) => Object.fromEntries(Object.entries(prev).filter(([id]) => !goneIds.has(id))));
    }
    setObjectives((prev) => {
      if (!(name in prev)) return prev;
      const next = { ...prev };
      delete next[name];
      return next;
    });
    // il corso eliminato toglie il flag di associazione, ma i goal
    // RESTANO in memoria (diventano "orfani": senza corso)
    setWishlist((prev) =>
      prev.map((g) =>
        g.courseIds.includes(name)
          ? { ...g, courseIds: g.courseIds.filter((n) => n !== name) }
          : g
      )
    );
    const remaining = Object.keys(programs).filter((k) => k !== name);
    if (activeTab === name) setActiveTab(remaining[0] || DEFAULT_TAB);
    showToast("Corso eliminato", "\u201C" + name + "\u201D e tutti i suoi contenuti sono stati rimossi.");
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
        setNotes(data.notes && typeof data.notes === "object" ? data.notes : {});
        setObjectives(data.objectives && typeof data.objectives === "object" ? data.objectives : {});
        setWishlist(Array.isArray(data.wishlist) ? data.wishlist : []);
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

  // questionario di autovalutazione: cambia lo stato di un argomento
  // ("todo" blu / "mastered" verde / "review" giallo) in UN GRUPPO del
  // questionario del corso. I gruppi arrivano da buildQuestionnaireGroups
  // (objectives.js): source "chapter" → argomento dentro chapter.topics;
  // source "objectives" → argomento dentro una sezione "senza capitoli".
  // Il riordino delle lezioni vive solo in Gestione corsi (maniglie ⠿).
  const setTopicStatus = (group, topicId, status) => {
    const apply = (topics) => topics.map((t) => (t.id === topicId ? { ...t, status } : t));
    if (group.source === "objectives") {
      setObjectives((prev) => ({
        ...prev,
        [activeTab]: (prev[activeTab] || []).map((sec) =>
          sec.id === group.refId ? { ...sec, topics: apply(sec.topics || []) } : sec
        ),
      }));
      return;
    }
    updateProgram((prev) =>
      prev.map((c) =>
        c.id === group.refId && Array.isArray(c.topics) ? { ...c, topics: apply(c.topics) } : c
      )
    );
  };

  return (
    <div className="app">
      <TopBar xp={XP} streak={STREAK} />
      {/* overlay fuori dal flusso: gruppo RESET a destra.
          Il selettore corsi (menu) è montato SOLO in Home, senza
          trigger ☰ (hideTrigger): si apre dal nome corso nella card
          "Completamento" e si ancora a essa (anchor "card"). */}
      <div className="overlay-bar">
        {view === "home" && (
          <CourseDropdown
            tabs={tabs}
            active={activeTab}
            open={dropdownOpen}
            anchor={dropdownAnchor}
            hideTrigger
            menuStyle={
              menuState && menuState.anchor === "card"
                // il menu è position:fixed e menuState.top è il FONDO
                // della card (coordinate viewport): per farlo apparire
                // appena SOPRA la card, il bottom deve essere
                // viewport - fondo card + margine
                ? { bottom: window.innerHeight - menuState.top + 10 }
                : undefined
            }
            onOpenChange={(next) => {
              // stato CONTROLLATO: la openProp governa tutto.
              // FIX glitch chiusura: quando il menu si chiude NON
              // azzero menuState (anchor+top), altrimenti .menuCard
              // verrebbe smontata dal DOM e il menu "salterebbe" in
              // cima allo schermo (top:112px base) a metà animazione.
              // menuState resta fisso: il bottom inline non cambia.
              // Il flag "aperto" (dropdownOpen) è separato e va
              // aggiornato sempre.
              if (next) {
                // apertura: aggiorno il top dalla card (il genitore
                // passa rect.top via onCourseNameClick, ma questo
                // handler è invocato da CourseDropdown interno che
                // non ha il rect — quindi uso il top corrente)
                setMenuState((cur) => ({
                  anchor: "card",
                  top: cur ? cur.top : 0
                }));
              }
              setDropdownOpen(next);
            }}
            onTabSelect={setActiveTab}
            onAddTab={() => setNewTabOpen(true)}
          />
        )}
        {/* RESET: visibile solo nel corso "Test" (come da richiesta) */}
        {view === "home" && activeTab === "Test" && (
          <div className="path-tools">
            <button type="button" className={"reset" + (resetArmed ? " j-armed" : "")} onClick={pressReset} aria-label="Ripristina i bottoni" title="Ripristina i bottoni alla situazione di partenza">
              {/* freccia di reset: arco con punta, ruota al premere */}
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                <path d="M3 12a9 9 0 1 0 3-6.7" />
                <path d="M3 4v5h5" />
              </svg>
            </button>
          </div>
        )}
      </div>
      {/* notifica + popup; se il file è corrotto al boot lo segnalo */}
      {toast && !studyPopup && !notesNode && !manageChapter && !wishPrize && !namingNew && !newTabOpen && !manageCourseName && (
        <Toast title={toast.title} text={toast.text} />
      )}
      {studyPopup && (
        <CompleteStudyPopup
          nodeKind={studyPopup.node.nodeKind}
          exerciseName={nodeNameOf(studyPopup.node)}
          progress={levels[studyPopup.node.id] || 0}
          max={nodeMax(studyPopup.node)}
          onConfirm={confirmStudy}
          onRename={(name) => renameNode(studyPopup.ci, studyPopup.node.id, name)}
          onClose={() => setStudyPopup(null)}
        />
      )}
      {/* R3: card annotazioni del bottone premuto (pulsante "annotazioni") */}
      {notesNode && (
        <NotePopup
          exerciseName={nodeNameOf(chapters.flatMap((c) => c.nodes).find((x) => x.id === notesNode) || { id: notesNode, nodeKind: "esercizio" })}
          notes={notes[notesNode] || []}
          onSave={(text) => addNote(notesNode, text)}
          onClose={() => setNotesNode(null)}
        />
      )}
      {manageChapter && (
        <ChapterPopup
          chapter={manageChapter}
          chapters={chapters}
          objSections={objectives[activeTab] || []}
          onRename={(name) => renameChapter(manageChapter.id, name)}
          onSetTopicStatus={setTopicStatus}
          onClose={() => setManageChapterId(null)}
        />
      )}
      {wishPrize && wishlist.some((g) => g.id === wishPrize) && (
        <PrizePopup
          goal={wishlist.find((g) => g.id === wishPrize)}
          programs={programs}
          levels={levels}
          onRedeem={() => {
            redeemGoal(wishPrize);
            setWishPrize(null);
          }}
          onClose={() => setWishPrize(null)}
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
          objSections={objectives[manageCourseName] || []}
          onSaveSections={(updater) =>
            setObjectives((prev) => ({
              ...prev,
              [manageCourseName]: updater(prev[manageCourseName] || []),
            }))
          }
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
        {/* RESET: ora vive nell'.overlay-bar sopra il sentiero */}
        {view === "charts" ? (
          <ProgressSection programs={programs} objectives={objectives} notes={notes} />
        ) : view === "management" ? (
          <ManagementSection
            programs={programs}
            levels={levels}
            activeTab={activeTab}
            onAddTab={() => setNewTabOpen(true)}
            onDeleteTab={deleteTab}
            onManageTab={setManageCourseName}
            onOpenTab={(name) => {
              setActiveTab(name);
              setView("home");
            }}
          />
        ) : view === "wishlist" ? (
          <WishlistSection
            goals={wishlist}
            programs={programs}
            levels={levels}
            courseNames={tabs}
            onAddGoal={addGoal}
            onRedeemGoal={redeemGoal}
            onDeleteGoal={deleteGoal}
            onToast={showToast}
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
        {tabs.length === 0 ? (
          /* NESSUN CORSO ("Elimina tutto" oppure l'ultimo corso
             eliminato): la Home non resta vuota — spiega cosa è
             successo e dà una sola azione: creare il primo corso.
             NB: tabs.length, non chapters.length — un corso PUÒ
             esistere senza capitoli, e in quel caso si vuole il
             segnaposto "Dai un nome al capitolo", non lo stato vuoto. */
          <div className="home-empty">
            <span className="home-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" focusable="false">
                <path d="M3 10.5 12 3l9 7.5" />
                <path d="M5 9.5V21h14V9.5" />
                <path d="M10 21v-6h4v6" />
              </svg>
            </span>
            <h2>Qui c'è casa, ma nessun corso</h2>
            <p>
              L'app è azzerata: non restano corsi, capitoli, livelli né note.
              Crea il primo corso e ricomincia da un capitolo alla volta.
            </p>
            <button type="button" className="path-cta j-teal" onClick={() => setNewTabOpen(true)}>
              Crea il tuo primo corso
            </button>
          </div>
        ) : (
        <div className="path-zone">
          <div className="path">
          {/* corso SENZA capitoli: il segnaposto invita a battezzare il
              primo capitolo (prima del sentiero, che qui è vuoto) */}
          {chapters.length === 0 && (
            <NewChapterButton onCreate={() => setNamingNew(true)} />
          )}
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
                    exerciseNum={exIdx.get(node.id) || 1}
                    name={nodeNameOf(node)}
                    onRename={() => setStudyPopup({ ci, node })}
                    onNotes={() => setNotesNode(node.id)}
                    hasNotes={(notes[node.id] || []).length > 0}
                    onPress={() => pressNode(ci, node)}
                  />
                ))}
              </Fragment>
            );
          })}
          {/* almeno un capitolo → pulsante "Ricompensa!"; senza premio
              associato il bottone resta VISIBILMENTE bloccato */}
          {chapters.length > 0 && (
            <GiftButton
              locked={!courseGoal || courseGoal.redeemedAt}
              lockedLabel={courseGoal && courseGoal.redeemedAt ? "Premio riscosso" : "Premio bloccato"}
              lockedTitle={
                courseGoal && courseGoal.redeemedAt
                  ? "Il premio di questo corso è già stato riscattato: rileggilo nella Wishlist."
                  : "Assegna un obiettivo a lungo termine a questo corso nella Wishlist: si sblocca al completamento del percorso."
              }
              onClick={() => {
                if (!courseGoal) {
                  showToast(
                    "Nessuna ricompensa associata",
                    "Questo corso non ha un premio a lungo termine: vai a guardare la sezione Wishlist."
                  );
                } else {
                  setWishPrize(courseGoal.id);
                }
              }}
            />
          )}
          </div>
        </div>
        )}
        </>
        )}
      </main>

      {/* card "Completamento percorso": fascia FISSA tra l'area scorrevole
          e la bottom nav — nessun bottone può apparire nello spazio tra
          i suoi bordi e la nav (l'area scorre solo sopra di essa). */}
      {view === "home" && (
        <StatusCard
          progress={progressPct}
          courseName={chapters.length === 0 ? null : activeTab}
          bump={barBump}
          onCourseNameClick={(rect) => {
            // tap sul nome corso: se il menu è già aperto lo chiudo;
            // altrimenti lo apro ancorato alla card (top = fondo del
            // nome corso in coordinate viewport).
            // FIX glitch chiusura: alla RIAPERTURA aggiorno menuState
            // con il nuovo rect.top, così il bottom inline viene
            // ricalcolato correttamente (il flag dropdownOpen è
            // separato e non smonta .menuCard a metà transizione).
            setMenuState({ anchor: "card", top: rect.top });
            setDropdownOpen((wasOpen) => !wasOpen);
          }}
        />
      )}

      <BottomNav
        active={
          view === "settings" ? "Impostazioni"
          : view === "wishlist" ? "Wishlist"
          : view === "management" ? "Management Progetti"
          : view === "charts" ? "Grafico Progressi"
          : "Home"
        }
        onSelect={(label) => {
          if (label === "Impostazioni") setView("settings");
          else if (label === "Wishlist") setView("wishlist");
          else if (label === "Management Progetti") setView("management");
          else if (label === "Grafico Progressi") setView("charts");
          else if (label === "Home") setView("home");
        }}
      />
    </div>
  );
}
