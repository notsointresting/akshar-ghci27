"use client";

import { useEffect, useState } from "react";
import { ArrowRight, BookOpen, BookOpenText, ClipboardCheck, Layers, ListChecks, PlusCircle, Printer, Search, Users } from "lucide-react";
import { ReadLink } from "@/components/read-link";
import { ShareStory } from "@/components/share-story";
import { BiLabel } from "@/components/bi";
import { Art, ART, Btn, Card, Chip, LinkBtn, PageHead, Screen, SectionHead, themeArt } from "@/components/ui";
import demo from "../../data/demo/comparisons.json";
import { T } from "@/lib/i18n";
import { listApproved, loadDemoStories } from "@/lib/offline/store";
import type { SavedStory } from "@/lib/offline/db";
import { CHILDREN, getGroup, GROUPS, THEMES } from "@/lib/sample/data";
import { learnedLetters } from "@/lib/screens/group";
import { filterStories, storyGroup, storyTheme } from "@/lib/screens/library";

/** Teacher dashboard: create, choose a group, or open an approved story. */
export default function Today() {
  const [stories, setStories] = useState<SavedStory[]>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("all");

  useEffect(() => {
    let live = true;
    listApproved().then((s) => { if (live) setStories(s); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, []);

  async function loadDemo() {
    setBusy(true);
    setFailed(false);
    try {
      await loadDemoStories();
      setStories(await listApproved());
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const visible = filterStories(stories ?? [], group, query);

  return (
    <Screen>
      <PageHead te={T.today.te} en={T.today.en} />

      <section className="grid min-h-52 items-center gap-4 overflow-hidden rounded-3xl border border-line bg-accent-wash p-5 sm:grid-cols-[1fr_190px] sm:p-7">
        <div className="flex min-w-0 flex-col items-start gap-3">
          <BiLabel label={T.todaysLesson} className="text-2xl text-primary-dark sm:text-3xl" />
          <BiLabel label={T.lessonHow} className="max-w-md" />
          <LinkBtn href="/lesson" className="min-h-14 w-full justify-between sm:w-auto">
            <span className="flex items-center gap-2"><BookOpenText size={23} aria-hidden /><BiLabel label={T.todaysLesson} /></span>
            <ArrowRight size={20} aria-hidden />
          </LinkBtn>
          <LinkBtn href="/make" variant="secondary" className="w-full justify-between sm:w-auto">
            <span className="flex items-center gap-2"><PlusCircle size={21} aria-hidden /><BiLabel label={T.make} /></span>
          </LinkBtn>
        </div>
        <Art src={ART.mascot} className="mx-auto hidden size-44 rounded-2xl object-contain sm:block" />
      </section>

      {demo.items.length > 0 && (
        <LinkBtn href="/compare" variant="secondary" className="w-full justify-between">
          <span className="font-latin">Compare: plain AI story vs checked story</span>
          <ArrowRight size={19} aria-hidden />
        </LinkBtn>
      )}

      <section className="flex flex-col gap-3">
        <SectionHead te={T.groups.te} en={T.groups.en} />
        <ul className="grid gap-3 sm:grid-cols-2">
          {GROUPS.map((g) => (
            <li key={g.id}>
              <Card className="flex flex-col gap-3.5">
                <div className="flex items-start gap-3">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-chip text-primary-dark"><Users size={24} aria-hidden /></span>
                  <div className="min-w-0 flex-1">
                    <BiLabel label={g} className="text-lg" />
                    <p className="mt-1 font-latin text-xs text-muted">
                      {CHILDREN.filter((c) => c.groupId === g.id).length} children · {learnedLetters(g).length} learned letters &amp; signs
                    </p>
                  </div>
                </div>
                <LinkBtn href={`/group/${g.id}`} variant="secondary" className="w-full justify-between">
                  <BiLabel label={T.learnedLetters} /><ArrowRight size={19} aria-hidden />
                </LinkBtn>
              </Card>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3">
        <SectionHead te={T.yourStories.te} en={`${T.yourStories.en}${stories ? ` · ${stories.length}` : ""}`} />
        {!!stories?.length && (
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-line bg-surface px-3">
              <Search size={20} className="shrink-0 text-muted" aria-hidden />
              <span className="sr-only"><BiLabel label={T.searchStories} /></span>
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={T.searchStories.te + " · " + T.searchStories.en} className="min-h-12 w-full min-w-0 bg-transparent text-sm" />
            </label>
            <select aria-label={T.allGroups.en} value={group} onChange={(e) => setGroup(e.target.value)} className="min-h-12 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-primary-dark">
              <option value="all">{T.allGroups.te} · {T.allGroups.en}</option>
              {GROUPS.map((g) => <option key={g.id} value={g.id}>{g.te} · {g.en}</option>)}
            </select>
          </div>
        )}

        {failed && <div role="alert" className="rounded-xl border border-mark-notyet/40 bg-surface p-3 text-mark-notyet"><BiLabel label={T.marksUnavailable} /></div>}
        {stories === undefined && !failed ? (
          <div role="status" className="grid gap-3 sm:grid-cols-2" aria-label="Loading stories">
            <div className="h-32 animate-pulse rounded-2xl bg-chip" /><div className="h-32 animate-pulse rounded-2xl bg-chip" />
          </div>
        ) : stories?.length === 0 ? (
          <Card className="flex flex-col items-center gap-3 py-8 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-chip text-primary"><BookOpen size={28} aria-hidden /></span>
            <BiLabel label={T.noStories} align="center" className="text-lg" />
            <Btn variant="secondary" disabled={busy} aria-busy={busy} onClick={loadDemo}><BiLabel label={T.loadDemo} /></Btn>
          </Card>
        ) : stories && visible.length === 0 ? (
          <Card><BiLabel label={T.noMatches} className="text-muted" /></Card>
        ) : (
          <ul className="grid gap-3 xl:grid-cols-2">
            {visible.map((s) => <li key={s.id}><StoryCard story={s} /></li>)}
          </ul>
        )}
      </section>
    </Screen>
  );
}

function StoryCard({ story: s }: { story: SavedStory }) {
  const group = storyGroup(s);
  const theme = THEMES.find((t) => t.id === storyTheme(s));
  const actions = [
    { route: "warmup", label: T.warmUp, Icon: Layers },
    { route: "check", label: T.readingCheck, Icon: ClipboardCheck },
    { route: "questions", label: T.questions, Icon: ListChecks },
    { route: "print", label: T.print, Icon: Printer },
  ];
  return (
    <Card className="flex h-full flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="h-22 w-19 shrink-0 overflow-hidden rounded-xl border border-line bg-warm">
          <Art src={themeArt(theme?.id)} className="size-full" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 lang="te" className="wrap-anywhere text-xl font-bold">{s.title}</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Chip>{getGroup(group).en}</Chip>
            <Chip>{s.sentences.length} sentences</Chip>
            {theme && <Chip className="bg-warm text-warm-ink">{theme.en}</Chip>}
          </div>
        </div>
      </div>
      <ReadLink id={s.id} groupId={group} />
      <div className="grid grid-cols-2 gap-2 border-t border-line/70 pt-3">
        {actions.map(({ route, label, Icon }) => (
          <LinkBtn key={route} href={`/${route}/${s.id}`} variant="secondary" className="min-h-14 justify-start px-2.5 text-sm">
            <Icon size={19} className="shrink-0" aria-hidden /><BiLabel label={label} />
          </LinkBtn>
        ))}
      </div>
      <ShareStory id={s.id} className="min-h-14 text-sm" />
    </Card>
  );
}
