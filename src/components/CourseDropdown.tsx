/*
 * MODIFICA 1: il trigger non mostra piu' l'etichetta testuale
 * "Scegli Corso" ma un'icona hamburger SVG inline (3 linee).
 * MODIFICA 2 (vedi App.jsx): il componente e' montato solo nella
 * schermata Home. L'icona hamburger si trasforma in una X in
 * apertura (linee esterne ruotano di +/-45deg e convergono al
 * centro, la centrale sfuma) con timing 250ms ease-in-out, coerente
 * con le transizioni esistenti. Dropdown, handler e accessibilita'
 * invariati (aria-haspopup/aria-expanded, Escape, click-outside).
 */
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
  /** Stato controllato del menu (lifted in App): true aperto, false chiuso.
   *  Se assente il componente gestisce lo stato da solo (usa interna). */
  open?: boolean;
  /** Da dove "apre" il menu: "top" (dal pulsante hamburger, scende
   *  dall'alto) oppure "card" (dal nome corso nella card
   *  "Completamento": il menu si ancora alla card e si apre DAL
   *  BASSO, salendo verso l'alto). Default "top". */
  anchor?: "top" | "card";
  /** Posizionamento custom del menu (solo con anchor="card"): il
   *  genitore misura il nome corso e passa es. { bottom: N } perche'
   *  il menu appaia appena sopra la card. Ha priorita' su --menu-top. */
  menuStyle?: React.CSSProperties;
  /** Callback di apertura/chiusura (solo con stato controllato). */
  onOpenChange?: (open: boolean) => void;
  /** Callback emessa quando l'utente sceglie una tab. */
  onTabSelect?: (tabName: string) => void;
  /** Callback del tasto "Nuovo": aggiunge un corso (come la sezione tab). */
  onAddTab?: () => void;
}

/**
 * Trigger dropdown a icona HAMBURGER ancorato a sinistra del
 * contenitore (etichetta testuale rimossa, aria-label="Menu").
 * In apertura l'icona diventa una X (simbolo di chiusura) e rivela
 * una CARD ORIZZONTALE (una riga, come la sezione
 * tab delle materie) con TUTTE le funzioni di quella sezione: ogni tab
 * corso selezionabile + il tasto "Nuovo" per aggiungere un corso.
 * L'overlay e' assoluto sopra il contenuto scorrevole (non influisce
 * sul flusso del documento), con transizione di 250ms. Si chiude con
 * click fuori, Escape o nuova scelta.
 * Stato CONTROLLED opzionale (open/onOpenChange): il genitore (App)
 * puo' aprire lo stesso menu dal nome corso della card "Completamento"
 * (anchor="card") — il menu allora si ancora alla card e scende verso
 * il basso (variabile CSS --menu-top).
 *
 * Accessibilita': aria-label="Menu" + aria-haspopup/aria-expanded sul
 * trigger, role="menu"
 * con role="menuitem" sulle voci, navigazione con Tab/Enter/Space,
 * Escape per chiudere, frecce per aprire.
 */
export default function CourseDropdown({
  tabs,
  active,
  open: openProp,
  anchor = "top",
  menuStyle,
  onOpenChange,
  onTabSelect,
  onAddTab,
}: CourseDropdownProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  // stato controllato se il genitore passa la prop, altrimenti interno
  const open = openProp !== undefined ? openProp : internalOpen;
  const setOpen = useCallback(
    (updater: boolean | ((wasOpen: boolean) => boolean)) => {
      const next = typeof updater === "function" ? updater(open) : updater;
      if (openProp !== undefined) onOpenChange?.(next);
      else setInternalOpen(next);
    },
    [open, openProp, onOpenChange]
  );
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
        aria-label="Menu"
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
        {/* Icona hamburger -> X in apertura: le due linee esterne
            ruotano e convergono al centro, la centrale sfuma.
            Timing 250ms ease-in-out come il resto dell'app. */}
        <svg
          className={styles.hamburger + (open ? " " + styles.hamburgerOpen : "")}
          viewBox="0 0 24 24"
          width="18"
          height="18"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          focusable="false"
        >
          <line className={styles.lineTop} x1="4" y1="6" x2="20" y2="6" />
          <line className={styles.lineMid} x1="4" y1="12" x2="20" y2="12" />
          <line className={styles.lineBot} x1="4" y1="18" x2="20" y2="18" />
        </svg>
      </button>

      {/* Card orizzontale delle funzioni corso: position absolute,
          sopra il contenuto, invisibile e non intercettabile quando
          chiusa. Stessa riga di pill della sezione tab + "Nuovo". */}
      <div
        className={
          styles.menu +
          (open ? " " + styles.menuOpen : "") +
          (anchor === "card" ? " " + styles.menuCard : "")
        }
        role="menu"
        aria-label="Scegli corso"
        style={anchor === "card" && menuStyle ? menuStyle : undefined}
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
