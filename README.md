# STUDIOLINGO 🐙

Interfaccia (sola visiva) in stile **Duolingo** per gamificare i tuoi piani di studio, lavoro e hobby.

La schermata Home è il disegno fatto a mano, digitalizzato — ora con la **logica di progresso**: i capitoli si sbloccano in ordine e ogni nodo (teoria o esercizio) si completa a tap.

## Memoria dei contenuti (file .json)

Tutto ciò che crei nell'app — capitoli, nodi, livelli dei bottoni e tab attiva — viene salvato automaticamente nel browser (localStorage, chiave `STUDIOLINGO_DATA_v1`) e ripristinato all'apertura.

In **Impostazioni** (voce della barra in basso) trovi i tre comandi del file JSON:
- **Salva ora** — riscrive subito i dati nel browser;
- **Esporta .json** — scarica `studiolingo.json` sul tuo dispositivo;
- **Importa .json** — ricarica un file esportato (i contenuti attuali vengono sostituiti; i file non validi vengono rifiutati con un avviso).

Il file ha questa forma (versionata, per migrazioni future):

```json
{
  "version": 2,
  "savedAt": "2026-12-12T10:00:00.000Z",
  "activeTab": "Inglese",
  "programs": { "Test": [ …capitoli/nodi… ], "Inglese": [], "Render": [] },
  "levels": { "t-n1": 1, "t-n2": 3 }
}
```

## Stack

- **React 19 + Vite 6** — progetto multi-file, pronto da aprire in VSCode
- Stile fortemente ispirato a Duolingo: bordi spessi, ombre "3D" sui bottoni, font Fredoka/Nunito, sentiero a onda sinusoidale

## Avvio in locale

Serve Node.js 20+ ([nodejs.org](https://nodejs.org)).

```bash
npm install
npm run dev        # → http://localhost:5173
```

## Build & deploy su Cloudflare Pages

```bash
npm run build      # genera la cartella dist/
```

**Via Git (consigliata):** carica il repo su GitHub → Cloudflare Dashboard → *Workers & Pages* → *Create* → *Pages* → conecta il repo → Build command `npm run build`, Build output directory `dist`.

**Diretta (senza Git):**

```bash
npx wrangler login
npx wrangler pages deploy dist --project-name studiolingo
```

## Struttura del progetto

```
src/
├── main.jsx              bootstrap React
├── App.jsx               composizione della Home (+ dati solo-display dal disegno)
├── styles/global.css     design system in stile Duolingo
└── components/
    ├── icons.jsx         icone SVG inline (disegnate a tratto, stile doodle)
    ├── nodeColors.js     palette e interpolazione colori a step dei nodi
    ├── TopBar.jsx        logo 😊, wordmark [STUDIO]LINGO, ★ XP, 🔥 streak
    ├── SubjectTabs.jsx   tab materie (Test/Inglese/Render) + ➕ — cliccabili, ognuna col suo programma
    ├── NewTabPopup.jsx   popup per battezzare un nuovo corso (tab)
    ├── ChapterLabel.jsx  etichetta capitolo (CAP. …) — cliccabile per gestirlo
    ├── ChapterPopup.jsx  popup gestione capitolo: rinomina, riordina lezioni, ➕ nodi
    ├── ChapterEditPopup.jsx popup con campo testo per rinominare/battezzare un capitolo
    ├── PathNode.jsx      nodo teoria/esercizio con contatore 0/1 · 0/3
    ├── AddNodeButton.jsx bottone ➕ "Aggiungi nodo" (apre il popup)
    ├── ShowToggle.jsx    toggle accanto a RESET: attiva la modalità modifica
    ├── SettingsSection.jsx pannello Impostazioni: memoria .json (esporta/importa)
    ├── ManagementSection.jsx pannello Management Progetti: gestisce i corsi
    ├── NewChapterButton.jsx segnaposto "Dai un nome al capitolo" (tab vuota)
    ├── GiftButton.jsx    pulsante REGALO viola (al posto del ➕ quando è nascosto)
    ├── AddNodePopup.jsx  popup: scegli tipo blocco → teoria/esercizio/capitolo + numero di step
    ├── CompleteStudyPopup.jsx popup "Ho completato lo studio" (conferma dell'advance)
    ├── Toast.jsx         notifica "Capitolo completato!"
    ├── StatusCard.jsx    "Completamento percorso" + medaglia + razzo 🚀 + REGALO!
    └── BottomNav.jsx     HOME · WISHLIST · MANAGEMENT PROGETTI · GRAFICO PROGRESSI · IMPOSTAZIONI (Home, Management e Impostazioni funzionanti)
```

## Meccaniche attive

- **Aggiungi** → apre un popup: scegli **Teoria** (📖 blu, 1 tap → verde), **Esercitazione** (🔨 rosso, 3 tap → verde) o **Aggiungi capitolo** (🚩 un nuovo capitolo in fondo al percorso). Tutto entra in fondo al sentiero.
- **Capitoli a sblocco progressivo**: si gioca solo il primo capitolo; gli altri sono bloccati (🔒 grigio) finché non completi tutti i nodi del capitolo corrente.
- **Notifica**: quando completi un capitolo arriva un toast "Capitolo completato! 🎉" e si sblocca il successivo (alla fine: "Percorso completato! 🏆").
- **Rinomina capitolo**: toccando l'etichetta di un capitolo si apre un popup con il nome attuale (già selezionato) — salva con "Salva" o Invio, il numero "Cap. N" non cambia.
- **Tab materie funzionanti**: **Test** (default all'apertura) nasce con un **programma completo** per provare subito le meccaniche; **Inglese** e **Render** partono **vuote**, ognuna col proprio percorso indipendente (i progressi non si contaminano fra tab).
- **Tab vuota**: compare il segnaposto tratteggiato **"Dai un nome al capitolo"**: al tocco si battezza e si crea il primo capitolo. Scompare appena esiste almeno un capitolo.
- **Toggle = modalità modifica**: accesa compare solo il tasto ➕ **"Aggiungi"**; spenta compare il pulsante **REGALO** viola 🎁 (da quando c'è almeno un capitolo).
- **Barra "Completamento percorso" dinamica**: la % è quella reale dei nodi verdi del percorso attivo; un razzo 🚀 (puntato in avanti) viaggia lungo la barra (con un piccolo salto a ogni progresso) fino al regalo finale. La barra è un overlay **sticky in basso**, sempre visibile mentre scorri; lo stesso vale per RESET e toggle (sticky in alto).
- **Impostazioni → Manutenzione**: **Ripristina schede Test** (riporta il programma completo di Test, progressi di Test azzerati) ed **Elimina tutto** (svuota tutte le schede e azzera i livelli; chiede una seconda conferma).
- **Reset**: azzera i livelli dei bottoni e richiude i capitoli.

> Il logo è la mascotte polpo-lampadina: `src/assets/studiolingo-logo.png` (PNG trasparente, usato in `TopBar.jsx`). Le icone per schermata Home e favicon in `public/icons/` sono generate dalla stessa immagine.
