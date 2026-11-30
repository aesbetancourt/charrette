"use client";

import { ChevronDown, LayoutTemplate } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { type NoteTemplate, noteTemplates } from "@/lib/content/note-templates";

type Props = {
  onSelect: (template: NoteTemplate) => void;
  // The part that gets the focus when the menu closes. Null gives it back to the button.
  getFinalFocus: () => HTMLElement | null;
};

/**
 * The menu of the notepad that adds a template to the notes.
 * @returns The Templates button and its list of templates.
 */
export default function NoteTemplateMenu({ onSelect, getFinalFocus }: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-8 items-center gap-1.5 rounded-base border border-transparent px-2 text-sm hover:border-border data-popup-open:border-border [&_svg]:size-4">
        <LayoutTemplate /> Templates <ChevronDown />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-72 max-w-[calc(100vw-1rem)]"
        finalFocus={() => getFinalFocus() ?? true}
      >
        {noteTemplates.map((template) => (
          <DropdownMenuItem key={template.id} onClick={() => onSelect(template)}>
            <span className="flex flex-col">
              <span className="font-medium">{template.title}</span>
              <span className="text-xs opacity-80">{template.description}</span>
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
