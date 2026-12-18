/* Il contenuto grezzo dei due file argomenti del progetto,
   importato come stringa (Vite ?raw) e passato al parser degli
   obiettivi per costruire i capitoli dei corsi Analisi e Chimica
   del seed. Se i file mancassero, il parser butta un errore: qui
   i moduli statici fallirebbero in build — per questo restano
   nella cartella del progetto. */

import analisiRaw from "../AnalisiII.json?raw";
import chimicaRaw from "../chimica.json?raw";

export const ANALISI_RAW = [
  "Trasformata di Laplace. (1cfu).",
  "Richiami sui vettori. Cenni di topologia di R^n, Funzioni di più variabili, campi vettoriali, Limiti e continuità, Derivate parziali e direzionali, matrice Jacobiana, Differenziabilità, gradiente e piano tangente al grafico, Derivate seconde, matrice Hessiana, Polinomio di Taylor, Punti critici, massimi e minimi liberi. (2cfu).",
  "Integrali doppi, integrali tripli, baricentri, Lunghezza di una curva e area di una superficie cartesiana, Integrali curvilinei, integrali di superficie (solo superfici cartesiane), circuitazione e flusso di un campo vettoriale, Campi conservativi, Teoremi di Green, teorema della divergenza (Gauss), teorema del rotore (Stokes). (3cfu).",
  "Definizioni e criteri di convergenza per le serie numeriche, Serie di potenze, Serie di Fourier. (2cfu).",
];
export const CHIMICA_RAW = [
  "Costituzione del nucleo, struttura dell'atomo di idrogeno e modelli atomici di Bohr e quantistico-ondulatorio, Numeri quantici, principio di esclusione e regola di Hund, Forma spaziale degli orbitali s,p,d (cfu).",
  "Configurazione elettronica degli elementi e periodicità nelle loro proprietà chimiche e fisiche, Raggio atomico, energia di ionizzazione ed affinità elettronica, Suddivisione in metalli, nonmetalli e semimetalli, Generalità sui gruppi principali della tavola periodica e su alcuni metalli di transizione (cfu).",
  "Il legame ionico, covalente, metallico, Legame semplice, doppio e triplo, Geometria molecolare, teoria dell'ibridazione e della risonanza, Cenni sulla teoria degli orbitali molecolari (cfu).",
  "Interazioni di van der Waals e legame a idrogeno (cfu).",
  "Massa atomica e molecolare, mole, numero di Avogadro (definizioni ed unità di misura), Reazioni acido-base e formazione di sali, Stato di ossidazione e bilanciamento di reazioni redox, Relazioni ponderali in una reazione, reagente limitante, Reazioni di combustione (cfu).",
  "Leggi dei gas ideali e equazione di stato dei gas ideali, Distribuzione statistica delle energie (Boltzmann), Equazione di stato dei gas reali (cfu).",
  "Tensione di vapore di liquidi puri, Soluzioni e modi di esprimere la loro concentrazione, Dissociazione elettrolitica e grado di ionizzazione, Proprietà colligative di soluzioni elettrolitiche e non, Definizione di acido e base secondo Arrhenius, Brönsted e Lewis, Prodotto ionico dell'acqua, pH, pOH e idrolisi dei sali (cfu).",
  "Cella elementare e struttura dei più semplici solidi cristallini, Reticoli cristallini, Classificazione dei solidi (cfu).",
  "Liquefazione dei gas, Diagramma di stato di sostanze pure (acqua e anidride carbonica) (cfu).",
  "Velocità e ordine di reazione, Equazione di Arrhenius, Energia di attivazione, Catalisi e catalizzatori (cfu).",
  "Legge di azione di massa, Equilibri chimici omogenei ed eterogenei, Principio di le Chatelier ed influenza della temperatura sull'equilibrio (cfu).",
  "Primo, secondo e terzo Principio della termodinamica, Entalpia di reazione e legge di Hess, Energia libera ed entropia in una reazione, Criterio di spontaneità (cfu).",
  "Potenziale normale ed effettivo di un elettrodo, Celle elettrochimiche ed equazione di Nernst, Forza elettromotrice di una pila, Reattività di metalli con acidi ossidanti e non, Elettrolisi e leggi di Faraday (cfu).",
  "Nomenclatura e proprietà dei principali composti organici, I gruppi funzionali più comuni e le loro principali reazioni, Isomeria strutturale (cfu).",
];
