import { Check, X } from "lucide-react";
import { Card, PageHead, Screen } from "@/components/ui";
import data from "../../../data/demo/comparisons.json";
import { compare, percent, type Comparison, type SavedOutput, type Scored } from "@/lib/screens/compare";
import { PRESETS } from "@/lib/engine";
import { cn } from "@/lib/utils";

export const metadata = { title: "Plain AI vs Akshar" };

const SERIES = [
  { key: "plain", name: "Plain AI story", bar: "bg-stone-500" },
  { key: "checked", name: "Akshar checked story", bar: "bg-primary" },
] as const;

function Bars({ plain, checked }: { plain: { readable: number; total: number }; checked: { readable: number; total: number } }) {
  const values = { plain, checked };
  return (
    <dl className="font-latin flex flex-col gap-2 text-sm">
      {SERIES.map(({ key, name, bar }) => (
        <div key={key} title={`${values[key].readable} of ${values[key].total} words`}>
          <dt className="flex justify-between gap-2">
            <span>{name}</span>
            <span className="font-bold tabular-nums">
              {percent(values[key])}% · {values[key].readable}/{values[key].total}
            </span>
          </dt>
          <dd className="h-3 bg-line/50">
            <div className={cn("h-full rounded-r", bar)} style={{ width: `${percent(values[key])}%` }} />
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Story({ name, output, scored, note }: { name: string; output: SavedOutput; scored: Scored; note?: string }) {
  const all = scored.readable === scored.total;
  return (
    <Card className="flex flex-col gap-3">
      <h3 className="font-latin flex items-center gap-2 font-semibold">
        {all ? <Check aria-hidden className="text-mark-right" size={20} /> : <X aria-hidden className="text-mark-notyet" size={20} />}
        {name}
      </h3>
      {scored.lines.map((words, i) => (
        <p key={i} lang="te" className={cn("flex flex-wrap gap-x-2 leading-loose", i === 0 ? "text-2xl font-bold" : "text-xl")}>
          {words.map((w, j) =>
            w.ok ? (
              <span key={j}>{w.word}</span>
            ) : (
              <span key={j} className="rounded bg-red-50 px-1 text-mark-notyet underline decoration-wavy underline-offset-8">
                {w.word}
                <span lang="en" className="sr-only"> (not yet readable)</span>
              </span>
            ),
          )}
        </p>
      ))}
      <p lang="en" className="font-latin mt-auto text-xs text-muted">
        Saved output · {output.model} · {output.date}
        {note}
      </p>
    </Card>
  );
}

/** Judge demo. Built only from saved model outputs, so it works offline and needs no keys. */
export default function ComparePage() {
  const { rows, plain } = compare(data.items as Comparison[]);
  return (
    <Screen>
      <PageHead te="పోలిక" en="Plain AI story vs Akshar checked story" back="/" />
      {rows.length === 0 ? (
        <Card>
          <p className="font-latin">No saved comparisons yet.</p>
        </Card>
      ) : (
        <>
          <Card className="flex flex-col gap-3">
            <h2 className="font-latin text-lg font-semibold">
              In {rows.length} plain AI stories, {plain.total - plain.readable} of {plain.total} words use letters the child has not been taught
            </h2>
            <p lang="en" className="font-latin text-sm">
              Akshar fixes or turns down any story with such a word, so its stories below have none. That is how the checker works,
              not a learning result: we have not yet measured how children read them.
            </p>
            <p lang="en" className="font-latin text-xs text-muted">
              The bars show words a child can read, counted by the Akshar checker against the letters taught by that lesson. Wavy underline marks a word the child cannot read yet.
            </p>
          </Card>
          {rows.map(({ item, plain, checked }) => (
            <section key={item.id} className="flex flex-col gap-3">
              <h2 className="font-latin text-lg font-semibold">
                {PRESETS[item.orderId].name}, step {item.step} · {item.theme}
              </h2>
              <Bars plain={plain} checked={checked} />
              <div className="grid gap-3 md:grid-cols-2">
                <Story name={SERIES[0].name} output={item.plain} scored={plain} />
                <Story name={SERIES[1].name} output={item.checked} scored={checked} note={` · accepted after ${item.checked.rounds} model round(s)${item.checked.swapped ? ` and ${item.checked.swapped} word(s) swapped from the word list` : ""}`} />
              </div>
            </section>
          ))}
        </>
      )}
    </Screen>
  );
}
