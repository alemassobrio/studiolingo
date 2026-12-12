# STUDIOLINGO 🐙

Interfaccia (sola visiva) in stile **Duolingo** per gamificare i tuoi piani di studio, lavoro e hobby.

Questa versione contiene **solo l'interfaccia** della schermata Home — il disegno fatto a mano, digitalizzato: nessun contenuto né logica al suo interno (saranno la Fase 2).

## Stack

- **React 19 + Vite 6** — progetto multi-file, pronto da aprire in VSCode
- Stile fortemente ispirato a Duolingo: bordi spessi, ombre "3D" sui bottoni, font Fredoka/Nunito, sentiero a zig-zag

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
    ├── TopBar.jsx        logo 😊, wordmark [STUDIO]LINGO, ★ XP, 🔥 streak
    ├── SubjectTabs.jsx   tab materie (Matematica/Inglese/Render) + ➕
    ├── ChapterLabel.jsx  etichetta capitolo (CAP. …)
    ├── PathNode.jsx      nodo teoria/esercizio con contatore 0/1 · 0/3
    ├── AddNodeButton.jsx bottone ➕ "Aggiungi nodo"
    ├── StatusCard.jsx    "Completamento percorso" + stella + REGALO!
    └── BottomNav.jsx     HOME · WISHLIST · MANAGEMENT PROGETTI · GRAFICO PROGRESSI · IMPOSTAZIONI
```

> Il logo attuale è la faccino sorridente del disegno (SVG). Quando vuoi mettere la mascotte polpo-lampadina, basta aggiungere l'immagine in `public/` e sostituirla in `TopBar.jsx`.
