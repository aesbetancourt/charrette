// The templates of the notepad. Each one is a way to attack a problem. This file has no server
// code, because the editor uses it in the browser. Keep a template short: it must fit on one
// screen, and each section must fit on one line of a phone.

/** One part of a template: a label, and the short question that the person answers below it. */
export type NoteTemplateSection = { title: string; question: string };

/** A set of labels and questions that the person can add to the notes. */
export type NoteTemplate = {
  id: string;
  title: string;
  // When to use it, for the menu.
  description: string;
  sections: NoteTemplateSection[];
};

/** The templates of the notepad, in the order of the menu. */
export const noteTemplates: NoteTemplate[] = [
  {
    id: "system-design",
    title: "System design",
    description: "A general problem, such as a chat or a news feed.",
    sections: [
      { title: "Scope", question: "What is in, and what is out?" },
      { title: "Numbers", question: "Users, data, and peak?" },
      { title: "Priorities", question: "Which three qualities?" },
      { title: "Flow", question: "Main path, start to end?" },
      { title: "Risks", question: "What fails? What does it cost?" },
    ],
  },
  {
    id: "product-first",
    title: "Product first",
    description: "A vague feature. Define the product before the system.",
    sections: [
      { title: "Problem", question: "Who has it, and why?" },
      { title: "User flow", question: "What do they do and see?" },
      { title: "Assumptions", question: "Which words are vague?" },
      { title: "Failure", question: "What if it is wrong?" },
      { title: "Success", question: "Which number shows it?" },
    ],
  },
  {
    id: "ai-agent",
    title: "AI agent",
    description: "A feature that uses a language model.",
    sections: [
      { title: "Roles", question: "What is model, what is code?" },
      { title: "Limits", question: "Which tools, and what stops it?" },
      { title: "Quality", question: "How do you measure it?" },
      { title: "Cost", question: "Price and time per request?" },
      { title: "Failure", question: "No data, or a rate limit?" },
    ],
  },
  {
    id: "decision-record",
    title: "Decision record",
    description: "One hard choice and its reasons.",
    sections: [
      { title: "Context", question: "Why decide now?" },
      { title: "Options", question: "What did you compare?" },
      { title: "Decision", question: "Which one, and why?" },
      { title: "Cost", question: "What becomes harder?" },
    ],
  },
];
