import { useRef, useState } from "react";
import TopBar from "./components/TopBar";
import SubjectTabs from "./components/SubjectTabs";
import ChapterLabel from "./components/ChapterLabel";
import PathNode from "./components/PathNode";
import AddNodeButton from "./components/AddNodeButton";
import StatusCard from "./components/StatusCard";
import { IconReset } from "./components/icons";
import BottomNav from "./components/BottomNav";

/* ============================================================
   STUDIOLINGO — schermata Home

   I valori qui sotto riprendono fedelmente il disegno a mano.

   STRUTTURA MODULARE: il sentiero è uno stato React con id stabili.
   Ogni bottone di percorso ha un colore a step (livello = tap fatti):
     • esercizio: rosso → arancio → giallo → verde (3 tap)
     • teoria:    blu → verde (1 tap)
   Il tasto "+" in coda aggiunge un nuovo nodo esercizio già pronto;
   il RESET azzera i livelli di tutti i nodi, anche quelli aggiunti.
   ============================================================ */

// tab in alto: le "materie" (gli equivalenti dei corsi di Duolingo)
const TABS = ["Matematica", "Inglese", "Render"];
const ACTIVE_TAB = "Matematica";

// statistiche dell'header (come disegnate: 53XP e streak 3)
const XP = 53;
const STREAK = 3;

// il sentiero del corso: capitoli + nodi teoria/esercizio.
// Ogni nodo ha un id stabile: i progressi sono agganciati all'id, non
// alla posizione, così aggiungere nodi non sposta mai il progresso.
const INITIAL_PATH = [
  { id: "cap2", kind: "chapter", label: "Cap. 2 · Derivate", side: "left" },
  { id: "n1", kind: "node", nodeKind: "teoria", icon: "book", side: "left" },
  { id: "n2", kind: "node", nodeKind: "esercizio", icon: "practice", side: "right", pill: "Switch!" },
  { id: "cap3", kind: "chapter", label: "Cap. 3 · Integrali", side: "right" },
  { id: "n3", kind: "node", nodeKind: "teoria", icon: "book", side: "left" },
  { id: "n4", kind: "node", nodeKind: "esercizio", icon: "practice", side: "right" },
];

// progresso della card "Completamento percorso" (%) — come nel disegno
const PROGRESS = 38;

export default function App() {
  // il sentiero è dinamico: "Aggiungi nodo" accoda nuovi nodi esercizio
  const [path, setPath] = useState(INITIAL_PATH);

  // livelli colore dei bottoni: { idNodo: tapFatti }
  // (esercizio arriva a 3 → verde, teoria a 1 → verde)
  const [levels, setLevels] = useState({});
  const nextId = useRef(1);

  const pressNode = (item) => {
    const max = item.nodeKind === "esercizio" ? 3 : 1;
    setLevels((prev) => ({ ...prev, [item.id]: Math.min((prev[item.id] || 0) + 1, max) }));
  };

  const resetAll = () => setLevels({});

  // nodo nuovo e modulare: basta descriverlo, la logica colore c'è già
  const addExerciseNode = () => {
    const id = "new-" + nextId.current++;
    setPath((prev) => [
      ...prev,
      { id, kind: "node", nodeKind: "esercizio", icon: "practice", counter: "0/3", side: prev.length % 2 === 0 ? "left" : "right" },
    ]);
  };

  return (
    <div className="app">
      <TopBar xp={XP} streak={STREAK} />
      <SubjectTabs tabs={TABS} active={ACTIVE_TAB} />

      <main className="main">
        <div className="path-zone">
          {/* RESET in overlay sulla sezione dei bottoni */}
          <button type="button" className="reset overlay" onClick={resetAll} title="Ripristina i bottoni alla situazione di partenza">
            <IconReset />
            <span className="reset-label">Reset</span>
          </button>

          <div className="path">
          {path.map((item) =>
            item.kind === "chapter" ? (
              <ChapterLabel key={item.id} label={item.label} side={item.side} />
            ) : item.kind === "node" ? (
              <PathNode
                key={item.id}
                {...item}
                progress={levels[item.id] || 0}
                max={item.nodeKind === "esercizio" ? 3 : 1}
                onPress={() => pressNode(item)}
              />
            ) : null
          )}
          <AddNodeButton onAdd={addExerciseNode} />
          </div>
        </div>

        <StatusCard progress={PROGRESS} />
      </main>

      <BottomNav />
    </div>
  );
}
