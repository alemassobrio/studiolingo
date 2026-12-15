import { countStatuses, chapterTopics, STATUS_COLORS, STATUS_LABELS } from "../objectives";

/*
 * SEZIONE "GRAFICI E PROGRESSI" — pannello della voce omonima della
 * bottom nav. Per OGNI corso mostra un grafico a torta (ciambella
 * SVG, nessuna dipendenza esterna) con gli argomenti tracciati nel
 * questionario di autovalutazione:
 *
 *   verde  → padroneggiati   ("mastered")
 *   giallo → da rivedere     ("review")
 *   blu    → non affrontati  ("todo")
 *
 * Una torta per corso, indipendente dagli altri: dà una visione
 * immediata di quanto si sa effettivamente della materia. I corsi
 * senza argomenti tracciati mostrano un invito a importare il
 * .json degli obiettivi o ad aggiungerli a mano dalla Gestione.
 *
 * Props:
 *   programs:   { nomeCorso: [capitoli con topics?] }
 *   objectives: { nomeCorso: [sezioni "senza capitoli"] } — gli
 *               argomenti dei capitoli non ancora creati contano
 *               nella torta del corso (stessi tre stati)
 */

// angoli → coordinate sul cerchio (0deg = in alto, senso orario)
const polar = (cx, cy, r, angleDeg) => {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};

// fetta di ciambella fra due angoli (path SVG)
function slicePath(cx, cy, rOuter, rInner, a0, a1) {
  const [x0, y0] = polar(cx, cy, rOuter, a0);
  const [x1, y1] = polar(cx, cy, rOuter, a1);
  const [x2, y2] = polar(cx, cy, rInner, a1);
  const [x3, y3] = polar(cx, cy, rInner, a0);
  const large = a1 - a0 > 180 ? 1 : 0;
  return [
    "M", x0, y0,
    "A", rOuter, rOuter, 0, large, 1, x1, y1,
    "L", x2, y2,
    "A", rInner, rInner, 0, large, 0, x3, y3,
    "Z",
  ].join(" ");
}

// grafico a torta di UN corso: le fette in ordine verde, giallo, blu
function TopicPie({ counts, size = 132 }) {
  const total = counts.mastered + counts.review + counts.todo;
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size / 2 - 4;
  const rInner = rOuter * 0.58;

  // fetta per ogni stato presente (salta i valori a zero)
  const slices = [];
  let angle = 0;
  for (const key of ["mastered", "review", "todo"]) {
    const value = counts[key];
    if (value <= 0) continue;
    const sweep = (value / total) * 360;
    slices.push({ key, value, color: STATUS_COLORS[key], a0: angle, a1: angle + sweep });
    angle += sweep;
  }

  const pct = (key) => Math.round((counts[key] / total) * 100);

  return (
    <div className="pie-wrap">
      <svg
        className="pie"
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={
          "Grafico a torta: " +
          counts.mastered + " padroneggiati, " +
          counts.review + " da rivedere, " +
          counts.todo + " non affrontati (totale " + total + ")"
        }
      >
        {slices.length === 1 ? (
          // un solo stato: cerchio pieno (l'arco 360° non si disegna)
          <circle cx={cx} cy={cy} r={(rOuter + rInner) / 2} fill="none" stroke={slices[0].color} strokeWidth={rOuter - rInner} />
        ) : (
          slices.map((s) => (
            <path key={s.key} d={slicePath(cx, cy, rOuter, rInner, s.a0, s.a1 - 0.6)} fill={s.color} stroke="#E0E0E0" strokeWidth="1" />
          ))
        )}
        {/* numero centrale: % di padroneggiati */}
        <text x={cx} y={cy - 4} textAnchor="middle" className="pie-center-num">
          {pct("mastered")}%
        </text>
        <text x={cx} y={cy + 14} textAnchor="middle" className="pie-center-label">
          capito
        </text>
      </svg>
      <ul className="pie-legend">
        {["mastered", "review", "todo"].map((key) => (
          <li key={key}>
            <span className="pie-chip" style={{ background: STATUS_COLORS[key] }} aria-hidden="true" />
            <span className="pie-legend-text">
              <strong>{counts[key]}</strong> {STATUS_LABELS[key].toLowerCase()}
            </span>
            <span className="pie-legend-pct">{total === 0 ? 0 : pct(key)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function ProgressSection({ programs, objectives = {} }) {
  // un corso = i suoi capitoli + le sue sezioni "senza capitoli":
  // entrambi portano topics con lo stesso formato
  const courseNames = Array.from(
    new Set([...Object.keys(programs || {}), ...Object.keys(objectives)])
  );

  return (
    <section className="settings prog" aria-label="Grafici e progressi">
      <header className="mg-hero">
        <div className="mg-hero-text">
          <h2>Grafici e progressi</h2>
          <p>
            Quanto sai ogni materia: gli argomenti del questionario di
            autovalutazione, fetta per fetta.
          </p>
        </div>
      </header>

      {courseNames.length === 0 ? (
        <div className="mg-empty">
          <strong>Nessun corso</strong>
          <p>Crea un corso e tracciane gli argomenti per vedere i grafici.</p>
        </div>
      ) : (
        <ul className="prog-list">
          {courseNames.map((name) => {
            const chapters = [...(programs[name] || []), ...(objectives[name] || [])];
            const counts = countStatuses(chapters);
            const total = counts.mastered + counts.review + counts.todo;
            const topicCount = chapters.reduce((s, c) => s + chapterTopics(c).length, 0);
            return (
              <li key={name} className="prog-card">
                <div className="prog-card-head">
                  <h3>{name}</h3>
                  <small>
                    {total === 0
                      ? "Nessun argomento tracciato"
                      : total + (total === 1 ? " argomento" : " argomenti") + " · " + topicCount + (topicCount === 1 ? " voce" : " voci")}
                  </small>
                </div>
                {total === 0 ? (
                  <p className="cp-empty">
                    Questo corso non ha ancora argomenti: importa il file .json
                    degli obiettivi o aggiungili a mano dalla Gestione corso.
                  </p>
                ) : (
                  <TopicPie counts={counts} />
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="mg-footer">
        <p className="settings-note">
          Verde: argomenti padroneggiati · Giallo: da rivedere · Blu: non ancora affrontati.
          Gli stati si cambiano cliccando le checkbox nei capitoli (Home) o nella Gestione corso.
        </p>
      </div>
    </section>
  );
}
