import { IconPlus } from "./icons";

/*
 * PULSANTE "NUOVO CAPITOLO" — il segnaposto di una tab vuota:
 * una scatolina tratteggiata "Dai un nome al capitolo" che, al tocco,
 * apre il popup per battezzare e creare il primo capitolo del percorso.
 * Scompare appena esiste almeno un capitolo.
 */
export default function NewChapterButton({ onCreate }) {
  return (
    <button type="button" className="chapter new" onClick={onCreate} title="Crea il primo capitolo">
      <IconPlus />
      <span>Dai un nome al capitolo</span>
    </button>
  );
}
