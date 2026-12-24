import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ButtonHTMLAttributes, ComponentProps } from "react";
import { cn } from "@/lib/utils";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-base font-semibold transition-[color,background-color,border-color,box-shadow,transform] duration-150 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100";
const variants = {
  primary: "border border-primary-dark bg-primary text-white hover:bg-primary-dark",
  secondary: "border border-line bg-surface text-primary-dark hover:bg-background",
  ghost: "text-primary-dark hover:bg-background",
  danger: "border border-mark-notyet bg-surface text-mark-notyet hover:bg-red-50",
};
type Variant = keyof typeof variants;

export function Btn({ variant = "primary", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type="button" className={cn(base, variants[variant], className)} {...p} />;
}

export function LinkBtn({ variant = "primary", className, ...p }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cn(base, variants[variant], className)} {...p} />;
}

export function Card({ className, ...p }: ComponentProps<"section">) {
  return <section className={cn("rounded-2xl border border-line bg-surface p-4", className)} {...p} />;
}

export function Screen({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pb-28 pt-6 sm:px-6 lg:pb-10 lg:pt-8", className)}>{children}</div>;
}

/** Section title: Telugu heading with the English name on the right, as in the UI pack. */
export function SectionHead({ te, en, className }: { te: string; en: string; className?: string }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-3", className)}>
      <h2 lang="te" className="text-xl font-semibold leading-7">
        {te}
      </h2>
      <span lang="en" className="font-latin text-xs font-medium text-muted">
        {en}
      </span>
    </div>
  );
}

/** Small grey-green tag, used for child codes and counts. */
export function Chip({ className, ...p }: ComponentProps<"span">) {
  return <span className={cn("rounded-lg bg-chip px-2 py-1 font-latin text-xs font-medium text-chip-ink", className)} {...p} />;
}

/** Page heading from the UI pack: Telugu title with the English name under it, and an optional back link. */
export function PageHead({ te, en, back }: { te: string; en: string; back?: string }) {
  return (
    <div className="flex items-start gap-3">
      {back && (
        <Link
          href={back}
          aria-label="Back"
          className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-primary transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:bg-background active:scale-[0.98]"
        >
          <ArrowLeft size={22} aria-hidden />
        </Link>
      )}
      <div>
        <h1 lang="te" className="text-page-title font-bold">
          {te}
        </h1>
        <p lang="en" className="font-latin text-sm font-medium text-muted">
          {en}
        </p>
      </div>
    </div>
  );
}

/** One letter in a square tile, as in the pack's learned-letters rows. */
export function LetterTile({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      lang="te"
      className={cn(
        "flex size-12 items-center justify-center rounded-lg border border-line bg-surface text-xl font-semibold text-primary-dark",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** The UI pack's watercolour pictures. Small WebP files, precached by the service worker. */
export const ART = {
  calf: "/illustrations/calf-and-sparrow.webp",
  book: "/illustrations/open-book.webp",
  mascot: "/illustrations/reading-sparrow.webp",
  home: "/illustrations/theme-home.webp",
  village: "/illustrations/theme-village.webp",
} as const;

export function themeArt(theme?: string) {
  if (theme === "animals") return ART.calf;
  if (theme === "home") return ART.home;
  if (theme === "village") return ART.village;
  return ART.book;
}

export function Art({ src, className }: { src: string; className?: string }) {
  // Decorative: an empty alt keeps screen readers quiet.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="" aria-hidden decoding="async" className={cn("object-cover", className)} />;
}
