/*
 * TOP BAR — logo + wordmark "STUDIO|LINGO" a sinistra,
 * esperienza e streak a destra in due chip argilla di SOLO TESTO
 * (nessun simbolo): "53 XP" e "Streak 3".
 * Il logo è la mascotte polpo-lampadina (SVG in public/icons).
 */
export default function TopBar({ xp, streak }) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="logo">
          <img
            src="/icons/favicon.svg"
            alt="Logo STUDIOLINGO"
            width="46"
            height="46"
            decoding="async"
            onError={(e) => { e.currentTarget.style.display = "none"; }}
          />
        </span>
        <span className="wordmark">
          <span className="box">STUDIO</span>
          <span className="lingo">LINGO</span>
        </span>
      </div>

      <div className="stats">
        <span className="stat xp" title="Esperienza">
          <b>{xp} XP</b>
        </span>
        <span className="stat streak" title="Streak">
          <b>Streak {streak}</b>
        </span>
      </div>
    </header>
  );
}
