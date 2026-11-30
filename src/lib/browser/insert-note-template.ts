import type { Node, Schema } from "@tiptap/pm/model";
import { TextSelection, type Transaction } from "@tiptap/pm/state";
import type { NoteTemplate, NoteTemplateSection } from "@/lib/content/note-templates";

// A section in the editor: one line with the label and the question, and an empty line for the
// answer.
function sectionNodes(schema: Schema, { title, question }: NoteTemplateSection): Node[] {
  const { paragraph } = schema.nodes;
  const label = schema.text(`${title}:`, [schema.marks.bold.create()]);
  const prompt = schema.text(question, [schema.marks.italic.create()]);
  return [paragraph.create(null, [label, schema.text(" "), prompt]), paragraph.create()];
}

// The end of the block with the cursor. A template goes between two blocks, so it cannot divide
// a sentence or go into a list.
function endOfBlock({ doc, selection }: Transaction, atEnd: boolean): number {
  if (atEnd) return doc.content.size;
  const { $to } = selection;
  return $to.depth === 0 ? $to.pos : $to.after(1);
}

/**
 * Add a template to the notes, and put the cursor on the line of its first answer. The template
 * goes after the block with the cursor, and it replaces no text.
 * @param tr The transaction of the editor. The function changes it.
 * @param template The template to add.
 * @param atEnd True to add the template at the end of the notes, not at the cursor.
 * @example
 * editor.commands.command(({ tr }) => {
 *   insertNoteTemplate(tr, template, false);
 *   return true;
 * });
 */
export function insertNoteTemplate(tr: Transaction, template: NoteTemplate, atEnd: boolean): void {
  const { schema } = tr.doc.type;
  const nodes = template.sections.flatMap((section) => sectionNodes(schema, section));
  const end = endOfBlock(tr, atEnd);
  // An empty line in other notes stays, because it can be the answer line of another template.
  const isEmpty = tr.doc.childCount === 1 && tr.doc.firstChild?.content.size === 0;
  const start = isEmpty ? 0 : end;
  tr.replaceWith(start, end, nodes);

  const firstAnswer = start + nodes[0].nodeSize + 1;
  tr.setSelection(TextSelection.create(tr.doc, firstAnswer)).scrollIntoView();
}
