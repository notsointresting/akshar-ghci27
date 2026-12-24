import { T } from "../i18n";
import { localDb } from "../offline/db";
import { layout, storyBlocks } from "./layout";
import { imagePdf, type PdfPage } from "./pdf";

// A4 at 150 dpi.
const WIDTH = 1240;
const HEIGHT = 1754;
const MARGIN = 96;
const font = (size: number) => `700 ${size}px "Noto Sans Telugu Variable", sans-serif`;

/** Reads only the approved-story table, so a draft can never be shared. */
export async function storyPdf(id: string): Promise<File> {
  const story = await localDb().stories.get(id);
  if (!story) throw new Error("not_approved");

  const blocks = storyBlocks(story, T.questions.te);
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d")!;
  await document.fonts.load(font(56), blocks.map((b) => b.text).join(" "));

  const measure = (text: string, size: number) => {
    ctx.font = font(size);
    return ctx.measureText(text).width;
  };
  const pages: PdfPage[] = [];
  for (const lines of layout(blocks, measure, WIDTH - 2 * MARGIN, HEIGHT - 2 * MARGIN - 40)) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = "#00201e";
    ctx.textBaseline = "top";
    for (const line of lines) {
      ctx.font = font(line.size);
      ctx.fillText(line.text, MARGIN, MARGIN + line.y + line.size * 0.3);
    }
    ctx.fillStyle = "#3e4947";
    ctx.font = font(28);
    ctx.fillText("అక్షర · Akshar", MARGIN, HEIGHT - MARGIN);
    const data = atob(canvas.toDataURL("image/jpeg", 0.85).split(",")[1]);
    pages.push({ jpeg: Uint8Array.from(data, (c) => c.charCodeAt(0)), width: WIDTH, height: HEIGHT });
  }
  // A fixed file name: nothing about the teacher, class or group leaves the phone.
  return new File([imagePdf(pages)], "akshar-story.pdf", { type: "application/pdf" });
}

/** Opens the phone's share sheet (WhatsApp is listed there). Devices that can't share files download the PDF. */
export async function shareStory(id: string): Promise<"shared" | "saved"> {
  const file = await storyPdf(id);
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "shared";
    } catch (error) {
      // The teacher closed the share sheet.
      if ((error as Error).name === "AbortError") return "shared";
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return "saved";
}
