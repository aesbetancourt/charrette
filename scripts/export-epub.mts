import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { readArticle } from "@/lib/content/lesson-reader";
import { lessonSections } from "@/lib/content/lessons";
import { buildEpub, GLOSSARY_CHAPTER, type BookSection } from "@/lib/epub/book";
import { creditsMarkup, glossaryMarkup, lessonMarkup } from "@/lib/epub/chapters";

// Write all the lessons and the glossary to Charrette.epub, to read on a phone or a tablet.
// Run it with "pnpm export:epub". The app does not need to run.

const OUTPUT = path.join(process.cwd(), "Charrette.epub");

const chapters = new Set([
  ...lessonSections.flatMap((section) => section.pages.map((page) => page.slug)),
  GLOSSARY_CHAPTER,
]);

const sections: BookSection[] = await Promise.all(
  lessonSections.map(async (section) => ({
    title: section.title,
    chapters: await Promise.all(
      section.pages.map(async (page) => ({
        id: page.slug,
        title: page.title,
        markup: lessonMarkup(page, await readArticle(page.slug), section.title, chapters),
      })),
    ),
  })),
);
sections.push({
  title: "Reference",
  chapters: [
    { id: GLOSSARY_CHAPTER, title: "Glossary", markup: glossaryMarkup(chapters) },
    { id: "credits", title: "Credits", markup: creditsMarkup() },
  ],
});

const styles = path.join(process.cwd(), "src/lib/epub");
const css = await readFile(path.join(styles, "book.css"), "utf8");
const diagramCss = await readFile(path.join(styles, "diagram.css"), "utf8");
const cover = await readFile(path.join(styles, "cover.jpg"));
const fontNames = ["Regular", "Bold", "Italic", "BoldItalic"];
const fonts = await Promise.all(
  fontNames.map(async (name) => ({
    path: `fonts/Literata-${name}.ttf`,
    data: await readFile(path.join(styles, "fonts", `Literata-${name}.ttf`)),
  })),
);
await writeFile(
  OUTPUT,
  buildEpub({ title: "Charrette", sections, css, diagramCss, fonts, cover, modified: new Date() }),
);
console.log(`Wrote ${OUTPUT}`);
