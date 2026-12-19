import { describe, expect, it } from "vitest";
import { glossary } from "@/lib/content/glossary";
import { getLesson, readArticle } from "@/lib/content/lesson-reader";
import { lessonSections } from "@/lib/content/lessons";
import { GLOSSARY_CHAPTER } from "@/lib/epub/book";
import { glossaryMarkup, lessonMarkup } from "@/lib/epub/chapters";

const chapters = new Set([
  ...lessonSections.flatMap((section) => section.pages.map((page) => page.slug)),
  GLOSSARY_CHAPTER,
]);

async function render(slug: string): Promise<string> {
  const page = getLesson(slug);
  if (!page) throw new Error(`No lesson ${slug}`);
  return lessonMarkup(page, await readArticle(slug), "Section", chapters);
}

describe("lessonMarkup", () => {
  it("shows a walkthrough as its full diagram and all its steps", async () => {
    const markup = await render("caching");
    expect(markup).toContain('<section class="walkthrough"><h3>Walkthrough: ');
    expect(markup).toContain('role="img"');
    expect(markup).toContain("<strong>Key idea: </strong>");
    expect(markup).not.toContain("language-walkthrough");
  });

  it("keeps links inside the book and makes other app links plain text", async () => {
    const markup = await render("caching");
    expect(markup).toMatch(/<a href="[a-z0-9-]+\.xhtml(#[^"]*)?">/);
    expect(markup).not.toMatch(/<a href="\//);
  });

  it("gives h2 and h3 headings the anchor IDs of the app", async () => {
    const markup = await render("product-thinking");
    expect(markup).toContain('<h3 id="example-lunch-rush">');
  });

  it("draws the custom pages from their data", async () => {
    expect(await render("method")).toContain("<h3>Select the driving characteristics</h3>");
    expect(await render("characteristics")).toContain("<td>Availability</td>");
    expect(await render("styles")).toContain('<a href="layered.xhtml">');
    expect(await render("layered")).toContain('role="img"');
  });

  it("renders each lesson of the book", async () => {
    const pages = lessonSections.flatMap((section) => section.pages);
    for (const page of pages) {
      expect(await render(page.slug)).toContain(`<h1>`);
    }
  });
});

describe("glossaryMarkup", () => {
  it("gives each term its ID as an anchor", () => {
    const markup = glossaryMarkup(chapters);
    for (const entry of glossary) expect(markup).toContain(`id="${entry.id}"`);
  });
});
