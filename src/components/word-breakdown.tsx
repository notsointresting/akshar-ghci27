import { BiLabel } from "@/components/bi";
import { T } from "@/lib/i18n";
import { wordLetters } from "@/lib/screens/read";

/** A shared akshara and component view for the flashcards and the reader. */
export function WordBreakdown({ word }: { word?: string }) {
  const tiles = word ? wordLetters(word) : [];
  return (
    <section aria-live="polite" className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <BiLabel label={T.letters} className="text-sm text-muted" />
      {word && tiles.length ? (
        <>
          <p lang="te" className="text-2xl font-semibold text-primary-dark">{word}</p>
          <ul lang="te" aria-label={T.letters.te + " · " + T.letters.en} className="flex flex-wrap items-center gap-3">
            {tiles.map(({ text, letters }, i) => (
              <li key={i} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden className="text-lg text-muted">+</span>}
                <span className="flex min-h-16 min-w-16 max-w-full flex-col items-center justify-center rounded-xl border border-primary bg-accent-wash px-3 py-2">
                  <span className="wrap-anywhere text-3xl font-semibold text-primary-dark md:text-4xl">{text}</span>
                  {letters.length > 1 && <span className="border-t border-line pt-1 text-lg font-bold">{letters.join(" + ")}</span>}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <BiLabel label={T.tapWord} className="text-sm text-muted" />
      )}
    </section>
  );
}
