import { BookOpen, Loader2 } from "lucide-react";
import { LinkBtn } from "./ui";
import { BiLabel } from "./bi";
import { T } from "@/lib/i18n";

export function StoryMissing() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 p-8 text-center">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-accent-wash text-primary"><BookOpen size={30} aria-hidden /></span>
      <p lang="te" className="text-xl font-bold">
        ఈ కథ ఈ ఫోన్‌లో లేదు
      </p>
      <p className="font-latin text-sm text-muted">This story is not saved on this device.</p>
      <LinkBtn href="/">
        <BiLabel label={T.today} align="center" />
      </LinkBtn>
    </div>
  );
}

export function Loading() {
  return (
    <div role="status" className="mx-auto flex min-h-36 items-center justify-center gap-3 p-8 text-muted">
      <Loader2 size={25} aria-hidden className="animate-spin text-primary motion-reduce:animate-none" />
      <BiLabel label={T.loading} />
    </div>
  );
}
