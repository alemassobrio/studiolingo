import { useCallback, useEffect, useRef, useState } from "react";
import styles from "./CourseDropdown.module.css";

/**
 * Props del trigger "Scegli Corso" (dropdown orizzontale riutilizzabile).
 * Il componente e' completamente scollegato dai dati dei corsi:
 * riceve solo i nomi delle tab e un callback di selezione (SOLID: SRP).
 */
export interface CourseDropdownProps {
  /** Nomi dei corsi da mostrare come tab orizzontali nell'overlay. */
  tabs: string[];
  /** Corso attualmente attivo (viene evidenziato nel menu). */
  active?: string;
  /** Callback emessa quando l'utente sceglie una tab. */
  onTabSelect?: (tabName: string) => void;
  /** Callback del tasto "Nuovo": aggiunge un corso (come la sezione tab). */
  onAddTab?: () => void;
  /** Etichetta del trigger (default: "Scegli Corso"). */
  label?: string;
}

/**
 * Trigger dropdown "Scegli Corso" ancorato a sinistra del contenitore.
 * All'apertura rivela una CARD ORIZZONTALE (una riga, come la sezione
 * tab delle materie) con TUTTE le funzioni di quella sezione: ogni tab
 * corso selezionabile + il tasto "Nuovo" per aggiungere un corso.
 * L'overlay e' assoluto sopra il contenuto scorrevole (non influisce
 * sul flusso del documento), con transizione di 250ms. Si chiude con
 * click fuori, Escape o nuova scelta.
 *
 * Accessibilita': aria-haspopup/aria-expanded sul trigger, role="menu"
 * con role="menuitem" sulle voci, navigazione con Tab/Enter/Space,
 * Escape per chiudere, frecce per aprire.
 */
export default function CourseDropdown({
  tabs,
  active,
  onTabSelect,
  onAddTab,
  label = "Scegli Corso",
}: CourseDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);

  /* Chiusura: click fuori + tasto Escape.
     Guard SSR: nessun accesso diretto a document senza verifica. */
  useEffect(() => {
    if (typeof document === "undefined") return;

    const onPointerDown = (event: MouseEvent) => {
      const root = rootRef.current;
      if (root && !root.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  /** Scelta di una tab: chiude il menu e notifica il genitore. */
  const handleSelect = useCallback(
    (tabName: string) => {
      setOpen(false);
      onTabSelect?.(tabName);
    },
    [onTabSelect]
  );

  /** Tasto "Nuovo": chiude il menu e apre il popup nuovo corso. */
  const handleAdd = useCallback(() => {
    setOpen(false);
    onAddTab?.();
  }, [onAddTab]);

  const isEmpty = tabs.length === 0;

  return (
    <div className={styles.wrap} ref={rootRef}>
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span>{label}</span>
        <svg
          className={styles.chevron + (open ? " " + styles.chevronOpen : "")}
          viewBox="0 0 24 24"
          width="14"
          height="14"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Card orizzontale delle funzioni corso: position absolute,
          sopra il contenuto, invisibile e non intercettabile quando
          chiusa. Stessa riga di pill della sezione tab + "Nuovo". */}
      <div
        className={styles.menu + (open ? " " + styles.menuOpen : "")}
        role="menu"
        aria-label="Scegli corso"
      >
        {isEmpty && <span className={styles.emptyMsg}>Nessun corso</span>}
        {tabs.map((tabName) => {
          const isActive = tabName === active;
          return (
            <button
              key={tabName}
              type="button"
              role="menuitem"
              tabIndex={open ? 0 : -1}
              className={styles.tabItem + (isActive ? " " + styles.tabActive : "")}
              aria-current={isActive ? "true" : undefined}
              onClick={() => handleSelect(tabName)}
            >
              {tabName}
            </button>
          );
        })}
        {onAddTab && (
          <button
            type="button"
            role="menuitem"
            tabIndex={open ? 0 : -1}
            className={styles.tabAdd}
            aria-label="Aggiungi corso"
            title="Aggiungi un nuovo corso"
            onClick={handleAdd}
          >
            Nuovo
          </button>
        )}
      </div>
    </div>
  );
}
