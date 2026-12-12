/*
 * ETICHETTA CAPITOLO — la scatolina "CAP. N · ..." del disegno.
 * side: "left" | "right" per alternarla lungo il sentiero (zig-zag).
 */
export default function ChapterLabel({ label, side }) {
  return <div className={"chapter " + side}>{label}</div>;
}
