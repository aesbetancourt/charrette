import { renderToStaticMarkup } from "react-dom/server";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import Diagram from "@/components/Diagram";
import StyleLessonBody from "@/components/StyleLessonBody";
import { blockGroups, blocksIn, blocksIntro } from "@/lib/content/blocks";
import { glossary, glossaryCategories } from "@/lib/content/glossary";
import {
  characteristics,
  characteristicsIntro,
  kataSteps,
  styleLessons,
  stylesIntro,
} from "@/lib/content/kata-method";
import { lessonMeta } from "@/lib/content/lesson-meta";
import { getLesson, headingId } from "@/lib/content/lesson-reader";
import type { Lesson } from "@/lib/content/lessons";
import { parseWalkthrough } from "@/lib/content/walkthrough";
import { bookHref } from "@/lib/epub/book";

// Render the chapters of the book as XHTML markup. The book has no scripts, so each part that
// the app draws in the browser has a static form here: a walkthrough shows its full diagram and
// all its steps.

type Chapters = ReadonlySet<string>;

const ENGRAVING_SOURCE =
  "https://commons.wikimedia.org/wiki/File:Charrette,_%C3%89cole_nationale_sup%C3%A9rieure_des_beaux-arts,_by_Alexis_Lemaistre.png";
const CC_BY_SA = "https://creativecommons.org/licenses/by-sa/4.0/";
const OPEN_FONT_LICENSE = "https://openfontlicense.org";

const ratingColumns = [
  { key: "simplicity", label: "Simplicity" },
  { key: "scalability", label: "Scalability" },
  { key: "faultTolerance", label: "Fault tolerance" },
  { key: "cost", label: "Cost" },
] as const;

function plainText(children: React.ReactNode): string {
  if (typeof children === "string") return children;
  if (Array.isArray(children)) return children.map(plainText).join("");
  return "";
}

function paragraphs(text: string): string[] {
  return text.split(/\n\s*\n/);
}

// A link that leaves the book becomes plain text.
function BookLink({
  href,
  chapters,
  children,
}: {
  href: string;
  chapters: Chapters;
  children: React.ReactNode;
}) {
  const target = bookHref(href, chapters);
  if (!target) return <>{children}</>;
  return <a href={target}>{children}</a>;
}

// A walkthrough plays its steps in the app. The book shows the full diagram, then each step.
function BookWalkthrough({ source }: { source: string }) {
  const result = parseWalkthrough(source);
  if (!result.ok) throw new Error(result.error);
  const { title, diagram, steps } = result.walkthrough;
  return (
    <section className="walkthrough">
      <h3>Walkthrough: {title}</h3>
      <Diagram spec={diagram} />
      <ol>
        {steps.map((step) => (
          <li key={step.title}>
            <h4>{step.title}</h4>
            {paragraphs(step.text).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            {step.key && (
              <p className="key">
                <strong>Key idea: </strong>
                {step.key}
              </p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}

function markdownParts(chapters: Chapters): Components {
  return {
    h2: ({ children }) => <h2 id={headingId(plainText(children))}>{children}</h2>,
    // A lesson can link to a third-level heading too.
    h3: ({ children }) => <h3 id={headingId(plainText(children))}>{children}</h3>,
    a: ({ href = "", children }) => (
      <BookLink href={href} chapters={chapters}>
        {children}
      </BookLink>
    ),
    // A diagram or a walkthrough is data in a code block. It is not code, so it has no <pre>.
    pre: ({ node, children }) => {
      const first = node?.children[0];
      const className = first?.type === "element" ? String(first.properties.className) : "";
      if (/language-(diagram|walkthrough)/.test(className)) return <>{children}</>;
      return <pre>{children}</pre>;
    },
    code: ({ className, children }) => {
      if (className === "language-walkthrough")
        return <BookWalkthrough source={plainText(children)} />;
      if (className === "language-diagram")
        return <Diagram spec={JSON.parse(plainText(children))} />;
      return <code>{children}</code>;
    },
  };
}

function BookMarkdown({ markdown, chapters }: { markdown: string; chapters: Chapters }) {
  return (
    <Markdown remarkPlugins={[remarkGfm]} components={markdownParts(chapters)}>
      {markdown}
    </Markdown>
  );
}

function Method() {
  return (
    <ol>
      {kataSteps.map((step) => (
        <li key={step.title}>
          <h3>{step.title}</h3>
          <p>{step.body}</p>
        </li>
      ))}
    </ol>
  );
}

function Characteristics() {
  return (
    <>
      <p>{characteristicsIntro}</p>
      <table>
        <thead>
          <tr>
            <th>Characteristic</th>
            <th>Meaning</th>
            <th>Signal in a kata</th>
          </tr>
        </thead>
        <tbody>
          {characteristics.map((item) => (
            <tr key={item.name}>
              <td>{item.name}</td>
              <td>{item.meaning}</td>
              <td>{item.signal}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Styles({ chapters }: { chapters: Chapters }) {
  return (
    <>
      <p>{stylesIntro}</p>
      <table>
        <thead>
          <tr>
            <th>Style</th>
            {ratingColumns.map((column) => (
              <th key={column.key}>{column.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {styleLessons.map((lesson) => (
            <tr key={lesson.id}>
              <td>
                <BookLink href={`/learn/${lesson.id}`} chapters={chapters}>
                  {lesson.name}
                </BookLink>
                <br />
                {lesson.idea}
              </td>
              {ratingColumns.map((column) => (
                <td key={column.key}>{lesson.ratings[column.key]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function Blocks({ chapters }: { chapters: Chapters }) {
  return (
    <>
      <p>{blocksIntro}</p>
      {blockGroups.map((group) => (
        <section key={group.id}>
          <h2 id={group.id}>{group.title}</h2>
          <p className="summary">{group.summary}</p>
          {blocksIn(group.id).map((block) => (
            <div key={block.id} id={block.id} className="block">
              <h3>{block.name}</h3>
              <p>{block.does}</p>
              <dl>
                <dt>It costs you</dt>
                <dd>{block.cost}</dd>
                <dt>Use it when</dt>
                <dd>{block.useWhen}</dd>
                <dt>Answer this in your trade-offs</dt>
                <dd>{block.question}</dd>
              </dl>
              <p>
                <BookLink href={`/learn/${block.learn}`} chapters={chapters}>
                  Read the lesson
                </BookLink>
              </p>
            </div>
          ))}
        </section>
      ))}
    </>
  );
}

// The part of a custom page that a component draws in the app. An article has none.
function CustomBody({ page, chapters }: { page: Lesson; chapters: Chapters }) {
  if (page.kind === "method") return <Method />;
  if (page.kind === "characteristics") return <Characteristics />;
  if (page.kind === "styles") return <Styles chapters={chapters} />;
  if (page.kind === "blocks") return <Blocks chapters={chapters} />;
  const style = styleLessons.find((item) => item.id === page.slug);
  if (page.kind === "style" && style) return <StyleLessonBody lesson={style} />;
  return null;
}

function Objectives({ slug }: { slug: string }) {
  const meta = lessonMeta[slug];
  if (!meta) return null;
  return (
    <aside className="objectives">
      <p>
        <strong>You will learn to</strong>
      </p>
      <ul>
        {meta.objectives.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </aside>
  );
}

function SeeAlso({ page, chapters }: { page: Lesson; chapters: Chapters }) {
  const related = (page.related ?? []).map(getLesson).filter((item) => item !== undefined);
  if (related.length === 0) return null;
  return (
    <section>
      <h2>See also</h2>
      <ul>
        {related.map((item) => (
          <li key={item.slug}>
            <BookLink href={`/learn/${item.slug}`} chapters={chapters}>
              {item.title}
            </BookLink>
            : {item.summary}
          </li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Render one lesson as the markup of a book chapter.
 * @param page The lesson.
 * @param markdown The Markdown text of the lesson, if it has a Markdown file.
 * @param section The title of the section that the lesson is in.
 * @param chapters The IDs of the chapters in the book, to keep only the links inside the book.
 * @returns The XHTML markup of the chapter body.
 * @throws When a walkthrough block in the Markdown is not valid.
 * @example
 * lessonMarkup(page, await readArticle(page.slug), "Data", chapters);
 */
export function lessonMarkup(
  page: Lesson,
  markdown: string | undefined,
  section: string,
  chapters: Chapters,
): string {
  return renderToStaticMarkup(
    <>
      <header>
        <p className="section">{section}</p>
        <h1>{page.title}</h1>
        <p className="summary">{page.summary}</p>
      </header>
      <Objectives slug={page.slug} />
      <CustomBody page={page} chapters={chapters} />
      {markdown && <BookMarkdown markdown={markdown} chapters={chapters} />}
      <SeeAlso page={page} chapters={chapters} />
    </>,
  );
}

/**
 * Render the glossary as the markup of a book chapter, with its terms in categories.
 * Each term has its ID as an anchor, so a lesson link to a term goes to it.
 * @param chapters The IDs of the chapters in the book, to keep only the links inside the book.
 * @returns The XHTML markup of the chapter body.
 * @example
 * glossaryMarkup(chapters);
 */
export function glossaryMarkup(chapters: Chapters): string {
  return renderToStaticMarkup(
    <>
      <h1>Glossary</h1>
      {glossaryCategories.map((category) => (
        <section key={category}>
          <h2>{category}</h2>
          {glossary
            .filter((entry) => entry.category === category)
            .map((entry) => (
              <div key={entry.id} id={entry.id} className="term">
                <h3>{entry.term}</h3>
                <p>{entry.definition}</p>
                <p className="example">
                  <em>Example: </em>
                  {entry.example}
                </p>
                {entry.learn && (
                  <p>
                    <BookLink href={`/learn/${entry.learn}`} chapters={chapters}>
                      Read the lesson
                    </BookLink>
                  </p>
                )}
              </div>
            ))}
        </section>
      ))}
    </>,
  );
}

/**
 * Render the credits of the book: the cover engraving and the font, with their licenses.
 * @returns The XHTML markup of the chapter body.
 * @example
 * creditsMarkup();
 */
export function creditsMarkup(): string {
  return renderToStaticMarkup(
    <>
      <h1>Credits</h1>
      <p>
        The cover engraving is by Alexis Lemaistre, 1889, from{" "}
        <em>L&apos;École des Beaux-Arts dessinée et racontée par un élève</em>. It comes from{" "}
        <a href={ENGRAVING_SOURCE}>Wikimedia Commons</a>, under <a href={CC_BY_SA}>CC BY-SA 4.0</a>.
        The cover is under the same license.
      </p>
      <p>
        The text font is Literata, by the Literata Project Authors, under the{" "}
        <a href={OPEN_FONT_LICENSE}>SIL Open Font License 1.1</a>.
      </p>
      <p>
        The lessons explain ideas from the books and articles that each lesson names, in their own
        words.
      </p>
    </>,
  );
}
