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
├── App.jsx               composizione delle viste (home/management/charts/impostazioni) e logica di gioco
├── objectives.js         parser/import .json degli obiettivi (sezioni → capitoli/topics, stati todo/review/mastered)
├── deviceProfile.js      rilevazione device (desktop/mobile, orientamento) per adattare il layout
├── zoomGuard.js          guardia sul meta viewport (disattiva lo zoom indesiderato)
├── styles/global.css     design system neumorfico in stile Duolingo
└── components/
    ├── TopBar.jsx             logo 😊, wordmark [STUDIO]LINGO, ★ XP, 🔥 streak
    ├── BottomNav.jsx          HOME · WISHLIST · MANAGEMENT PROGETTI · GRAFICO PROGRESSI · IMPOSTAZIONI (solo icone; funzionano Home, Management e Grafico Progressi)
    ├── CourseDropdown.jsx     selettore corsi (tab orizzontali + "Nuovo"), ancorato alla card "Completamento"; il trigger hamburger ☰ è stato rimosso (prop hideTrigger): si apre solo dal nome corso
    ├── CourseManageModal.jsx  gestione corso: capitoli, topics, drag&drop per riordinare, import .json obiettivi con anteprima
    ├── ManagementSection.jsx  pannello Management Progetti: gestisce i corsi
    ├── ProgressSection.jsx    Grafico Progressi: ciambella per corso (padroneggiati/da rivedere/non affrontati) + dettagli per capitolo
    ├── TopicChecklist.jsx     checklist argomenti con stati blu/giallo/verde (click = ciclo di stato)
    ├── ChapterLabel.jsx       etichetta capitolo (CAP. …) — cliccabile per gestirlo
    ├── ChapterPopup.jsx       popup gestione capitolo: rinomina, topics spuntabili
    ├── ChapterEditPopup.jsx   popup con campo testo per rinominare/battezzare un capitolo
    ├── PathNode.jsx           nodo teoria/esercizio con LED per step
    ├── NotePopup.jsx          nota sticky per corso ("annota le cose importanti!")
    ├── NewTabPopup.jsx        popup per battezzare un nuovo corso (tab)
    ├── NewChapterButton.jsx   segnaposto "Dai un nome al capitolo" (tab vuota)
    ├── Modal.jsx              card modale condivisa (overlay, Escape, click fuori)
    ├── SettingsSection.jsx    pannello Impostazioni: memoria .json (esporta/importa) + manutenzione
    ├── GiftButton.jsx         pulsante REGALO viola (placeholder: "Regali e ricompense — in arrivo")
    ├── CompleteStudyPopup.jsx popup "Ho completato lo studio" (conferma dell'advance)
    ├── Toast.jsx              notifica "Capitolo completato!"
    ├── StatusCard.jsx         "Completamento percorso" + medaglia + razzo 🚀 (barra trascinabile)
    └── nodeColors.js          palette e interpolazione colori a step dei nodi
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
- **Barra in basso a 5 voci** (solo icone, con tooltip): **Home**, **Wishlist** (⚠️ in arrivo: il pulsante non ha ancora una view), **Management Progetti**, **Grafico Progressi** (ciambella per corso: verde padroneggiati / giallo da rivedere / blu non affrontati, + dettaglio per capitolo) e **Impostazioni**.
- **Menu corsi**: il pulsante hamburger in alto a sinistra è stato rimosso; il menu del selettore corsi si apre solo cliccando il nome corso nella card "Completamento" (ancorato alla card).
- **Nota sticky per corso**: il tondo accanto al percorso apre un popup per annotare le cose importanti; la nota si salva per ogni corso.
- **Impostazioni → Manutenzione**: **Ripristina schede Test** (riporta il programma completo di Test, progressi di Test azzerati) ed **Elimina tutto** (svuota tutte le schede e azzera i livelli; chiede una seconda conferma).
- **★ XP e 🔥 streak**: valori di esempio statici in `App.jsx` (53 XP, streak 3), non ancora collegati al progresso reale.
- **Reset** (solo nel corso "Test"): azzera i livelli dei bottoni e richiude i capitoli.

> Il logo è la mascotte polpo-lampadina: `src/assets/studiolingo-logo.png` (PNG trasparente, usato in `TopBar.jsx`). Le icone per schermata Home e favicon in `public/icons/` sono generate dalla stessa immagine.
