/* ============================================================
   ZOOM GUARD — blocco dei gesti di zoom per un'esperienza immersiva.

   Il meta viewport (user-scalable=no, maximum-scale=1) in index.html
   blocca lo zoom su Chrome/Android, ma iOS Safari lo ignora di
   proposito per accessibilità. Questo modulo aggiunge i livelli di
   rafforzamento richiesti per una compatibilità più ampia:

     • eventi WebKit gesturestart / gesturechange / gestureend
       → pinch su Safari iOS (eventi non standard, innocui altrove);
     • touchmove con più dita → pinch su tutti i browser;
     • Ctrl/⌘ + rotella del mouse e Ctrl/⌘ + / − / 0 → zoom da
       mouse e tastiera su desktop.

   Il double-tap-zoom è già neutralizzato dal CSS (touch-action:
   manipulation), quindi qui NON intercettiamo il touchend: un
   preventDefault su touchend può rompere il click dei bottoni su
   alcuni browser. initZoomGuard() restituisce la funzione di pulizia
   da passare al cleanup di useEffect.
   ============================================================ */

export function initZoomGuard() {
  if (typeof window === "undefined") return () => {};

  // Pinch su Safari iOS: gli eventi gesture* sono specifici WebKit.
  // preventDefault() qui ferma il pinch-zoom della pagina.
  const blockGesture = (event) => {
    event.preventDefault();
  };
  window.addEventListener("gesturestart", blockGesture, { passive: false });
  window.addEventListener("gesturechange", blockGesture, { passive: false });
  window.addEventListener("gestureend", blockGesture, { passive: false });

  // Pinch su tutti i browser: blocchiamo il multi-touch ma lasciamo
  // libere le dita singole, così lo scroll verticale continua a
  // funzionare normalmente (preventDefault solo con >1 dito).
  const blockMultiTouch = (event) => {
    if (event.touches && event.touches.length > 1) event.preventDefault();
  };
  window.addEventListener("touchmove", blockMultiTouch, { passive: false });

  // Zoom da rotella del mouse (Ctrl/⌘ + scroll) su desktop.
  const blockCtrlWheel = (event) => {
    if (event.ctrlKey) event.preventDefault();
  };
  window.addEventListener("wheel", blockCtrlWheel, { passive: false });

  // Zoom da tastiera (Ctrl/⌘ + / − / 0). Limitato a questi tasti così
  // da non toccare le scorciatoie normali (Ctrl+A, Ctrl+C, …).
  const ZOOM_KEYS = ["+", "-", "=", "0"];
  const blockCtrlKeys = (event) => {
    if ((event.ctrlKey || event.metaKey) && ZOOM_KEYS.indexOf(event.key) !== -1) {
      event.preventDefault();
    }
  };
  window.addEventListener("keydown", blockCtrlKeys);

  // Cleanup: registra la rimozione di ogni listener aggiunto.
  return () => {
    window.removeEventListener("gesturestart", blockGesture);
    window.removeEventListener("gesturechange", blockGesture);
    window.removeEventListener("gestureend", blockGesture);
    window.removeEventListener("touchmove", blockMultiTouch);
    window.removeEventListener("wheel", blockCtrlWheel);
    window.removeEventListener("keydown", blockCtrlKeys);
  };
}
