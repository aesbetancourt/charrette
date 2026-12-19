import { strToU8, zipSync } from "fflate";

// Make an EPUB 3 book from chapters that are already XHTML markup. This file has no React and no
// file access, so the tests can check each part. scripts/export-epub.mts renders the chapters.

/** One chapter of the book. The id is also the file name, so a link to it is `<id>.xhtml`. */
export type BookChapter = { id: string; title: string; markup: string };

/** A part of the book, with its chapters in reading order. */
export type BookSection = { title: string; chapters: BookChapter[] };

/**
 * The book: its title, its parts, the style sheet of the pages, the style sheet of the diagram
 * images, the font files, the cover image, and the time it was made.
 */
export type Book = {
  title: string;
  sections: BookSection[];
  css: string;
  diagramCss: string;
  fonts: BookFont[];
  // A JPEG file, 2:3, at least 1400 pixels wide.
  cover: Uint8Array;
  modified: Date;
};

/** A TrueType font file. The path is from the folder of the pages, as the style sheet uses it. */
type BookFont = { path: string; data: Uint8Array };

/** A chapter that is ready to write: its page markup, and the diagram images of the page. */
export type BookPage = BookChapter & { images: BookImage[] };

/** A diagram as an SVG file. The path is from the folder of the pages. */
type BookImage = { path: string; svg: string };

/** The ID of the glossary chapter. A lesson link to "/glossary" goes to it. */
export const GLOSSARY_CHAPTER = "glossary";

// The same ID at each export, so a reading app can know that a new file is the same book.
const BOOK_ID = "urn:uuid:5f0c6a52-8d1e-4b6f-9a51-3c2e7d4b9f10";
const GLOSSARY_PATH = "/glossary";
const LESSON_PATH = /^\/learn\/([a-z0-9-]+)$/;
const EXTERNAL = /^(https?:|mailto:)/;

/**
 * Find the address of an app link in the book.
 * A link to a lesson or the glossary goes to its chapter. A link to a page that is not in the
 * book, such as a kata, has no address.
 * @param href The address of the link in the lesson text.
 * @param chapters The IDs of the chapters in the book.
 * @returns The address in the book, or undefined when the link must become plain text.
 * @example
 * bookHref("/learn/caching#eviction", new Set(["caching"])); // "caching.xhtml#eviction"
 */
export function bookHref(href: string, chapters: ReadonlySet<string>): string | undefined {
  if (EXTERNAL.test(href) || href.startsWith("#")) return href;
  const [path, anchor] = href.split("#");
  const chapter = chapterOf(path);
  if (!chapter || !chapters.has(chapter)) return undefined;
  if (anchor) return `${chapter}.xhtml#${anchor}`;
  return `${chapter}.xhtml`;
}

function chapterOf(path: string): string | undefined {
  if (path === GLOSSARY_PATH) return GLOSSARY_CHAPTER;
  return path.match(LESSON_PATH)?.[1];
}

const SVG_WITHOUT_NAMESPACE = /<svg(?![^>]*\bxmlns=)/g;
const SVG_NAMESPACE = '<svg xmlns="http://www.w3.org/2000/svg"';
// The diagram component marks its SVG with role="img". The small icons of the legend do not have
// it, and a diagram has no SVG inside it.
const DIAGRAM_SVG = /<svg[^>]*\brole="img"[^>]*>[\s\S]*?<\/svg>/g;
const VIEW_BOX = /viewBox="0 0 ([\d.]+) ([\d.]+)"/;
// The card color of the app. A reading app can show an image full screen on black, so the
// image has its own light background.
const DIAGRAM_BACKGROUND = "#f7f2e6";

/**
 * Put the SVG namespace on each inline SVG. In XHTML, an SVG without it does not show.
 * @param markup The XHTML markup.
 * @returns The markup with the namespace on each SVG element.
 * @example
 * addSvgNamespace("<svg viewBox=\"0 0 1 1\"></svg>");
 */
export function addSvgNamespace(markup: string): string {
  return markup.replace(SVG_WITHOUT_NAMESPACE, SVG_NAMESPACE);
}

/**
 * Make a diagram SVG into a file of its own. The file has its own styles and background,
 * because the style sheet of the page does not apply to an image. It also has a size, from its
 * view box.
 * @param svg The SVG markup of the diagram.
 * @param css The styles of the diagram classes.
 * @returns The SVG file.
 * @example
 * diagramFile('<svg viewBox="0 0 300 200" role="img"></svg>', ".fill-primary { fill: red; }");
 */
export function diagramFile(svg: string, css: string): string {
  const size = svg.match(VIEW_BOX);
  const dimensions = size ? ` width="${size[1]}" height="${size[2]}"` : "";
  const opening = svg.indexOf(">") + 1;
  const start = addSvgNamespace(svg.slice(0, opening - 1)) + dimensions + ">";
  return `<?xml version="1.0" encoding="UTF-8"?>
${start}<style>${css}</style><rect width="100%" height="100%" fill="${DIAGRAM_BACKGROUND}"/>${svg.slice(opening)}
`;
}

/**
 * Prepare a chapter to write. Each diagram moves to an SVG file, and the page shows it as an
 * image. A reader can then open the image full screen and zoom, which a small screen needs.
 * @param chapter The chapter.
 * @param diagramCss The styles of the diagram classes.
 * @returns The page markup with images, and the image files.
 * @example
 * const page = toPage(chapter, diagramCss);
 */
export function toPage(chapter: BookChapter, diagramCss: string): BookPage {
  const images: BookImage[] = [];
  const markup = chapter.markup.replace(DIAGRAM_SVG, (svg) => {
    const path = `images/${chapter.id}-${images.length + 1}.svg`;
    images.push({ path, svg: diagramFile(svg, diagramCss) });
    return `<img src="${path}" alt="Architecture diagram"/>`;
  });
  return { ...chapter, markup: addSvgNamespace(markup), images };
}

/**
 * Make text safe to put in XML.
 * @param text The plain text.
 * @returns The text with the XML special characters as entities.
 * @example
 * escapeXml("Q&A <draft>"); // "Q&amp;A &lt;draft&gt;"
 */
export function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function xhtmlPage(title: string, body: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="en" lang="en">
<head>
<meta charset="UTF-8"/>
<title>${escapeXml(title)}</title>
<link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body>
${body}
</body>
</html>
`;
}

/**
 * Make the contents page. The reading app shows it as the table of contents.
 * @param book The book.
 * @returns The XHTML navigation document.
 * @example
 * navDocument(book);
 */
function navDocument(book: Book): string {
  const sections = book.sections
    .map((section) => {
      const items = section.chapters
        .map((chapter) => `<li><a href="${chapter.id}.xhtml">${escapeXml(chapter.title)}</a></li>`)
        .join("\n");
      const first = section.chapters[0];
      return `<li><a href="${first.id}.xhtml">${escapeXml(section.title)}</a>\n<ol>\n${items}\n</ol></li>`;
    })
    .join("\n");
  const body = `<nav epub:type="toc" id="toc">
<h1>Contents</h1>
<ol>
${sections}
</ol>
</nav>`;
  return xhtmlPage("Contents", body);
}

// The time in the form that EPUB needs: no fractions of a second.
function epubTime(date: Date): string {
  return date.toISOString().replace(/\.\d+Z$/, "Z");
}

function manifestItems(page: BookPage): string[] {
  // A page with an inline SVG, such as a legend icon, must say so.
  const properties = page.markup.includes("<svg") ? ' properties="svg"' : "";
  const images = page.images.map(
    (image, index) =>
      `<item id="${page.id}-image-${index + 1}" href="${image.path}" media-type="image/svg+xml"/>`,
  );
  return [
    `<item id="${page.id}" href="${page.id}.xhtml" media-type="application/xhtml+xml"${properties}/>`,
    ...images,
  ];
}

/**
 * Make the package document: the book data, the list of files, and the reading order.
 * @param book The book.
 * @param pages The chapters of the book, ready to write, in reading order.
 * @returns The OPF document.
 * @example
 * packageDocument(book, pages);
 */
function packageDocument(book: Book, pages: BookPage[]): string {
  const fonts = book.fonts.map(
    (font, index) => `<item id="font-${index + 1}" href="${font.path}" media-type="font/ttf"/>`,
  );
  const items = [...fonts, ...pages.flatMap(manifestItems)].join("\n");
  const spine = pages.map((page) => `<itemref idref="${page.id}"/>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="book-id" xml:lang="en">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="book-id">${BOOK_ID}</dc:identifier>
<dc:title>${escapeXml(book.title)}</dc:title>
<dc:language>en</dc:language>
<meta name="cover" content="cover-image"/>
<meta property="dcterms:modified">${epubTime(book.modified)}</meta>
</metadata>
<manifest>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="style" href="style.css" media-type="text/css"/>
<item id="cover-image" href="cover.jpg" media-type="image/jpeg" properties="cover-image"/>
<item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>
${items}
</manifest>
<spine>
<itemref idref="cover"/>
<itemref idref="nav"/>
${spine}
</spine>
</package>
`;
}

// The first page of the book. The reading app also shows cover.jpg in the library.
const COVER_PAGE = xhtmlPage(
  "Cover",
  '<section epub:type="cover" class="cover"><img src="cover.jpg" alt="Charrette"/></section>',
);

// Apple Books uses its own font unless the book asks for its fonts.
const APPLE_DISPLAY_OPTIONS = `<?xml version="1.0" encoding="UTF-8"?>
<display_options>
<platform name="*">
<option name="specified-fonts">true</option>
</platform>
</display_options>
`;

const CONTAINER = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
<rootfiles>
<rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
</rootfiles>
</container>
`;

/**
 * Make the EPUB file. The first file in the zip must be "mimetype", with no compression.
 * @param book The book.
 * @returns The bytes of the EPUB file.
 * @example
 * await writeFile("Charrette.epub", buildEpub(book));
 */
export function buildEpub(book: Book): Uint8Array {
  const pages = book.sections
    .flatMap((section) => section.chapters)
    .map((chapter) => toPage(chapter, book.diagramCss));
  const files: Record<string, Uint8Array> = {
    "META-INF/container.xml": strToU8(CONTAINER),
    "OEBPS/content.opf": strToU8(packageDocument(book, pages)),
    "OEBPS/nav.xhtml": strToU8(navDocument(book)),
    "META-INF/com.apple.ibooks.display-options.xml": strToU8(APPLE_DISPLAY_OPTIONS),
    "OEBPS/style.css": strToU8(book.css),
    "OEBPS/cover.jpg": book.cover,
    "OEBPS/cover.xhtml": strToU8(COVER_PAGE),
  };
  for (const font of book.fonts) files[`OEBPS/${font.path}`] = font.data;
  for (const page of pages) {
    files[`OEBPS/${page.id}.xhtml`] = strToU8(xhtmlPage(page.title, page.markup));
    for (const image of page.images) files[`OEBPS/${image.path}`] = strToU8(image.svg);
  }
  return zipSync({ mimetype: [strToU8("application/epub+zip"), { level: 0 }], ...files });
}
