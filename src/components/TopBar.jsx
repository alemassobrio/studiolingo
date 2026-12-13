import { IconStar, IconFlame } from "./icons";

/*
 * TOP BAR — logo + wordmark "STUDIO|LINGO" a sinistra,
 * esperienza (★ XP) e streak (fiamma) a destra.
 * Il logo è la mascotte polpo-lampadina (SVG in public/icons).
 */
export default function TopBar({ xp, streak }) {
  return (
    <header className="topbar">
      <div className="brand">
        <span className="logo">
          <img src="/icons/favicon.svg" alt="Logo STUDIOLINGO" width="58" height="58" decoding="async" />
        </span>
        <span className="wordmark">
          <span className="box">STUDIO</span>
          <span className="lingo">LINGO</span>
        </span>
      </div>

      <div className="stats">
        <span className="stat xp" title="Esperienza">
          <IconStar />
          <b>{xp} XP</b>
        </span>
        <span className="stat streak" title="Streak">
          <IconFlame />
          <b>{streak}</b>
        </span>
      </div>
    </header>
  );
}
