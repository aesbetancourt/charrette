import Highlight from "@tiptap/extension-highlight";
import { history, undo } from "@tiptap/pm/history";
import { EditorState, TextSelection } from "@tiptap/pm/state";
import { getSchema } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { describe, expect, it } from "vitest";
import { insertNoteTemplate } from "@/lib/browser/insert-note-template";
import { noteTemplates } from "@/lib/content/note-templates";

const schema = getSchema([StarterKit, Highlight]);
const template = {
  id: "test",
  title: "Test",
  description: "A test.",
  sections: [
    { title: "One", question: "First?" },
    { title: "Two", question: "Second?" },
  ],
};
const added = ["One: First?", "", "Two: Second?", ""];

const paragraph = (text: string) =>
  schema.nodes.paragraph.create(null, text ? schema.text(text) : null);

// The notes, with the cursor at a position.
function notes(blocks: ReturnType<typeof paragraph>[], cursor: number) {
  const doc = schema.nodes.doc.create(null, blocks);
  const selection = TextSelection.create(doc, cursor);
  return EditorState.create({ doc, selection, plugins: [history()] });
}

function insert(state: EditorState, atEnd = false) {
  const { tr } = state;
  insertNoteTemplate(tr, template, atEnd);
  return state.apply(tr);
}

const lines = (state: EditorState) => state.doc.children.map((block) => block.textContent);

describe("insertNoteTemplate", () => {
  it("fills empty notes and puts the cursor on the first answer", () => {
    const state = insert(notes([paragraph("")], 1));
    expect(lines(state)).toEqual(added);
    expect(state.selection.$from.index(0)).toBe(1);
    state.doc.check();
  });

  it("goes after the block with the cursor and does not divide it", () => {
    const state = insert(notes([paragraph("Before"), paragraph("After")], 3));
    expect(lines(state)).toEqual(["Before", ...added, "After"]);
  });

  it("keeps the last answer line of another template", () => {
    const first = insert(notes([paragraph("")], 1));
    expect(lines(insert(first, true))).toEqual([...added, ...added]);
  });

  it("keeps the selected text", () => {
    const start = notes([paragraph("Before"), paragraph("After")], 1);
    const selected = start.apply(start.tr.setSelection(TextSelection.create(start.doc, 1, 7)));
    expect(lines(insert(selected))).toEqual(["Before", ...added, "After"]);
  });

  it("goes after a list and not into it", () => {
    const { bulletList, listItem } = schema.nodes;
    const list = bulletList.create(null, listItem.create(null, paragraph("Item")));
    expect(lines(insert(notes([list, paragraph("After")], 4)))).toEqual([
      "Item",
      ...added,
      "After",
    ]);
  });

  it("goes to the end of the notes when the editor had no focus", () => {
    const start = notes([paragraph("Before"), paragraph("After")], 1);
    expect(lines(insert(start, true))).toEqual(["Before", "After", ...added]);
  });

  it("goes away with one undo", () => {
    const start = notes([paragraph("Before")], 3);
    let state = insert(start);
    undo(state, (tr) => (state = state.apply(tr)));
    expect(state.doc.eq(start.doc)).toBe(true);
  });
});

describe("noteTemplates", () => {
  it("stays short enough for one screen of a phone", () => {
    const maxSections = 5;
    const maxLine = 42;
    for (const { sections } of noteTemplates) {
      expect(sections.length).toBeLessThanOrEqual(maxSections);
      for (const { title, question } of sections) {
        expect(`${title}: ${question}`.length).toBeLessThanOrEqual(maxLine);
      }
    }
  });

  it("has different IDs and at least one section in each template", () => {
    expect(new Set(noteTemplates.map(({ id }) => id)).size).toBe(noteTemplates.length);
    expect(noteTemplates.every(({ sections }) => sections.length > 0)).toBe(true);
  });
});
