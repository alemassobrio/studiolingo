/*
 * PULSANTE "NUOVO CAPITOLO" — il segnaposto di una tab vuota:
 * un banner argilla morbido "Dai un nome al capitolo" che, al tocco,
 * apre il popup per battezzare e creare il primo capitolo del percorso.
 * Scompare appena esiste almeno un capitolo. Solo testo, nessun simbolo.
 */
export default function NewChapterButton({ onCreate }) {
  return (
    <button type="button" className="chapter new" onClick={onCreate} title="Crea il primo capitolo">
      <span>Dai un nome al capitolo</span>
    </button>
  );
}
