import { cn } from "@/lib/utils";
import type { Bi } from "@/lib/i18n";

/** Telugu label first, small English under it. */
export function BiLabel({ label, className, align = "left" }: { label: Bi; className?: string; align?: "left" | "center" }) {
  return (
    <span className={cn("flex flex-col leading-tight", align === "center" && "items-center text-center", className)}>
      <span lang="te" className="font-bold">
        {label.te}
      </span>
      <span lang="en" className="font-latin text-[0.7em] font-medium opacity-80">
        {label.en}
      </span>
    </span>
  );
}
