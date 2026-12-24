"use client";

import { useState } from "react";
import { BookOpen } from "lucide-react";
import { BiLabel } from "./bi";
import { LinkBtn } from "./ui";
import { T } from "@/lib/i18n";
import { CHILDREN } from "@/lib/sample/data";
import { childCodes } from "@/lib/screens/group";

/** Choose on the teacher screen. A fragment stays off the network and reuses the offline URL. */
export function ReadLink({ id, groupId, warmup }: { id: string; groupId?: string; warmup?: boolean }) {
  const [code, setCode] = useState("");
  return (
    <div className="flex flex-wrap items-center gap-3">
      {groupId && (
        <label className="flex items-center gap-2">
          <BiLabel label={T.child} className="text-sm" />
          <select value={code} onChange={(e) => setCode(e.target.value)}
            className="min-h-12 rounded-xl border border-line bg-surface px-3 font-semibold text-primary-dark">
            <option value="">{T.group.te} · {T.group.en}</option>
            {childCodes(groupId, CHILDREN).map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
      )}
      <LinkBtn href={`/read/${id}${code ? "#" + code : ""}`} className="min-h-16 flex-1 px-3">
        <BookOpen size={20} aria-hidden />
        <BiLabel label={warmup ? T.readStory : T.read} align="center" />
      </LinkBtn>
    </div>
  );
}
