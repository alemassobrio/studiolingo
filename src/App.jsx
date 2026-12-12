import TopBar from "./components/TopBar";
import SubjectTabs from "./components/SubjectTabs";
import ChapterLabel from "./components/ChapterLabel";
import PathNode from "./components/PathNode";
import AddNodeButton from "./components/AddNodeButton";
import StatusCard from "./components/StatusCard";
import BottomNav from "./components/BottomNav";

/* ============================================================
   STUDIOLINGO — schermata Home (SOLO INTERFACCIA)

   I valori qui sotto riprendono fedelmente il disegno a mano:
   sono dati di sola rappresentazione, senza logica né stato.
   La Fase 2 collegherà contenuti veri (piani, progressi, XP…).
   ============================================================ */

// tab in alto: le "materie" (gli equivalenti dei corsi di Duolingo)
const TABS = ["Matematica", "Inglese", "Render"];
const ACTIVE_TAB = "Matematica";

// statistiche dell'header (come disegnate: 53XP e streak 3)
const XP = 53;
const STREAK = 3;

// il sentiero del corso: capitoli + nodi teoria/esercizio
const PATH = [
  { kind: "chapter", label: "Cap. 2 · Derivate", side: "left" },
  { kind: "node", nodeKind: "teoria", icon: "book", counter: "0/1", side: "left" },
  { kind: "node", nodeKind: "esercizio", icon: "hammer", counter: "0/3", side: "right", pill: "Switch!" },
  { kind: "chapter", label: "Cap. 3 · Integrali", side: "right" },
  { kind: "node", nodeKind: "teoria", icon: "book", counter: "0/1", side: "left" },
  { kind: "node", nodeKind: "esercizio", icon: "key", counter: "0/3", side: "right" },
];

// progresso della card "Completamento percorso" (%) — come nel disegno
const PROGRESS = 38;

export default function App() {
  return (
    <div className="app">
      <TopBar xp={XP} streak={STREAK} />
      <SubjectTabs tabs={TABS} active={ACTIVE_TAB} />

      <main className="main">
        <div className="path">
          {PATH.map((item, i) =>
            item.kind === "chapter" ? (
              <ChapterLabel key={i} label={item.label} side={item.side} />
            ) : (
              <PathNode key={i} {...item} />
            )
          )}
          <AddNodeButton />
        </div>

        <StatusCard progress={PROGRESS} />
      </main>

      <BottomNav />
    </div>
  );
}
