/* ============================================================
   DEVICE PROFILE — rilevazione del formato dello schermo e
   classificazione del dispositivo per il layout adattivo.

   L'app si installa come scorciatoia nella home screen e deve
   sembrare un'app nativa su quattro formati: smartphone (verticale),
   tablet in verticale, tablet in orizzontale e desktop. Questo modulo
   decide in che formato ci si trova e IL RISULTATO VIENE PERSISTITO
   nei dati (.json) così le sessioni successive caricano subito il
   layout giusto senza rieseguire la rilevazione.

   ------------------------------------------------------------
   STRATEGIA DI ORIENTAMENTO (smartphone) — OPZIONE A
   ------------------------------------------------------------
   Su smartphone si blocca il LAYOUT al verticale, non lo schermo.
   Ruotando in orizzontale la struttura dell'interfaccia resta
   invariata (colonna centrata, stessi componenti, stessa gerarchia)
   e solo il contenuto testuale va a capo naturalmente dentro la
   griglia fissa — come avviene già sulle interfacce iPad.

   Perché l'Opzione A e non l'overlay "ruota il dispositivo" (B):
     • la Screen Orientation API NON consente il lock su iOS Safari
       (target primario dell'app da home screen): su iOS l'unico
       appiglio sarebbe proprio l'overlay, che però blocca l'uso
       dell'app a chi la tiene in orizzontale (es. su un support);
     • bloccare solo il layout è cross-browser e non ruba il
       controllo di sistema all'utente (rispetta le preferenze di
       orientamento e le esigenze di accessibilità);
     • l'app è un sentiero scrollabile: mantenere la colonna
       verticale in orizzontale resta pienamente usabile, solo che
       si scorre un po' di più.

   Conseguenza pratica: la Screen Orientation API qui viene usata
   SOLO per LEGGERE l'orientamento e reagire ai suoi cambi (per
   differenziare tablet-portrait / tablet-landscape e per il messaggio
   in Impostazioni), mai per bloccarlo. Il "lock" è tutto delegato al
   CSS (vedi la sezione orientamento in global.css).
   ============================================================ */

// I quattro profili di layout supportati (valori persistiti nel .json).
export const DEVICE_TYPES = ["smartphone", "tablet-portrait", "tablet-landscape", "desktop"];

// Etichette italiane mostrate in Impostazioni.
export const DEVICE_LABELS = {
  smartphone: "Smartphone",
  "tablet-portrait": "Tablet · verticale",
  "tablet-landscape": "Tablet · orizzontale",
  desktop: "Desktop",
};

export const ORIENTATION_LABELS = {
  portrait: "Verticale",
  landscape: "Orizzontale",
};

/** true se il valore è un profilo dispositivo valido (da file importato o persistito). */
export function isValidDeviceType(value) {
  return DEVICE_TYPES.indexOf(value) !== -1;
}

/** Etichetta leggibile di un profilo (fallback-safe per valori ignoti). */
export function deviceLabel(type) {
  return DEVICE_LABELS[type] || "Sconosciuto";
}

/** Etichetta leggibile di un orientamento. */
export function orientationLabel(orientation) {
  return ORIENTATION_LABELS[orientation] || orientation;
}

/**
 * Orientamento corrente del VIEWPORT, con degradazione elegante:
 *   1. matchMedia("(orientation: landscape)");
 *   2. confronto innerWidth / innerHeight.
 * Restituisce "portrait" o "landscape".
 *
 * Perché il viewport e non screen.orientation.type: l'orientamento che
 * conta per il layout è quello della finestra renderizzata (è a ciò che
 * rispondono regole CSS e container query). Su un telefono/tablet
 * coincide con l'orientamento fisico del dispositivo; su desktop con la
 * forma della finestra — più intuitivo dell'orientamento del monitor,
 * che su un monitor landscape sarebbe sempre "orizzontale" anche con una
 * finestra a ritratto. La Screen Orientation API resta comunque la
 * sorgente dell'evento di cambio usata in App.jsx (screen.orientation
 * .change), con fallback su orientationchange + matchMedia.
 */
export function getOrientation() {
  if (typeof window === "undefined") return "portrait";

  if (typeof window.matchMedia === "function" &&
      window.matchMedia("(orientation: landscape)").matches) {
    return "landscape";
  }
  return window.innerWidth > window.innerHeight ? "landscape" : "portrait";
}

/**
 * Analizza viewport, user-agent e capacità di puntatore e restituisce
 * il profilo dispositivo: { type, detectedAt }.
 *
 * Ordine dei segnali, dal più affidabile al meno:
 *   1. UA mobili dedicati (iPhone/iPod, Android con "Mobile") → smartphone;
 *   2. UA tablet dedicati (iPad, Android senza "Mobile", iPadOS che si
 *      finge Macintosh ma espone touch point) → tablet (+ orientamento);
 *   3. puntatore grossolano (touch primario, senza mouse) → si decide
 *      dalle dimensioni. Usare "coarse" (e non il solo "c'è il touch")
 *      esclude i laptop/desktop touch-screen — che hanno puntatore fine
 *      perché hanno il mouse — dall'essere classificati tablet;
 *   4. nessun puntatore touch primario → desktop. Il resizing della
 *      finestra NON cambia la classe: l'adattamento fluido è affidato
 *      alle container query (vedi global.css), non alla rilevazione.
 *
 * Soglie dimensionali (lato corto del viewport, in pixel CSS):
 *   < 600  → smartphone · 600–1100 → tablet · > 1100 → desktop.
 * I tablet reali (iPad, Android) vengono già intercettati dall'UA, quindi
 * queste valgono solo per dispositivi con UA ambiguo o sconosciuto.
 */
export function detectDevice() {
  if (typeof window === "undefined") {
    return { type: "desktop", detectedAt: new Date().toISOString() };
  }

  const vw = window.innerWidth || 0;
  const vh = window.innerHeight || 0;
  const shortSide = Math.min(vw, vh);
  const orientation = getOrientation();

  const ua = (navigator && navigator.userAgent) || "";
  const maxTouch = (navigator && navigator.maxTouchPoints) || 0;

  const isAndroid = /Android/i.test(ua);
  const isiPhone = /iPhone|iPod/i.test(ua);
  const isiPadUA = /iPad/i.test(ua);
  // iPadOS 13+ Safari si presenta come "Macintosh": lo si riconosce dai
  // touch point (anche con tastiera esterna collegata il touch resta).
  const isIPadOS = /Macintosh/i.test(ua) && maxTouch > 1;
  const isAndroidMobile = isAndroid && /Mobile/i.test(ua);
  const isAndroidTablet = isAndroid && !/Mobile/i.test(ua);

  // Puntatore grossolano = dispositivo touch primario (niente mouse).
  const coarsePointer =
    typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches;

  let type;
  if (isiPhone || isAndroidMobile) {
    type = "smartphone";
  } else if (isiPadUA || isIPadOS || isAndroidTablet) {
    type = orientation === "landscape" ? "tablet-landscape" : "tablet-portrait";
  } else if (coarsePointer) {
    // Touch primario senza UA mobile chiaro (tablet Windows/Android atipici):
    // decidiamo dalle dimensioni del viewport.
    if (shortSide < 600) type = "smartphone";
    else if (shortSide <= 1100) type = orientation === "landscape" ? "tablet-landscape" : "tablet-portrait";
    else type = "desktop";
  } else {
    // Nessun puntatore touch primario: desktop (mouse / trackpad).
    type = "desktop";
  }

  return { type, detectedAt: new Date().toISOString() };
}
