import { RecordActionButton } from "./record-action-button";
import { useState, type ReactNode } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import { BlockClass, SpanClass } from "./class-extension";
import { ImageWithOptions } from "./image-extension";
import { LinkDialog, readLinkTarget, type LinkTarget } from "./link-dialog";
import { ImageOptions } from "./image-options";
import { TableKit } from "@tiptap/extension-table";
import {
  BetweenHorizontalEnd,
  BetweenVerticalEnd,
  Bold,
  Code,
  Code2,
  CornerDownLeft,
  Eraser,
  ImageIcon,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Quote,
  Redo2,
  SquareCode,
  Strikethrough,
  Table,
  Underline,
  Undo2,
} from "lucide-react";
import { MediaPicker } from "@/features/media/media-picker";
import { cn } from "@/lib/cn";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
}

const headingLevels = [1, 2, 3, 4, 5, 6] as const;

function ToolButton({
  active,
  disabled,
  onClick,
  label,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  label: string;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cn(
        "rounded p-1.5 text-slate-600 enabled:hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50",
        active && "bg-brand-50 text-brand-700",
      )}
    >
      {children}
    </button>
  );
}

/** Puts block-level tags on their own lines so the source view is readable. Display only. */
function prettyHtml(html: string) {
  return html
    .replace(/(<\/(p|h[1-6]|ul|ol|li|blockquote|table|thead|tbody|tfoot|tr|figure|pre)>)/gi, "$1\n")
    .replace(/(<(ul|ol|table|thead|tbody|tfoot|tr)[^>]*>)/gi, "$1\n")
    .replace(/(<\/(td|th)>)/gi, "$1")
    .replace(/\n{2,}/g, "\n")
    .trim();
}

/** Tiptap WYSIWYG. Output is HTML; the API sanitises it again before saving. */
export function RichTextEditor({ value, onChange }: RichTextEditorProps) {
  const [picking, setPicking] = useState(false);
  // "Source" mode: edit the raw HTML in a text box; the visual editor is refreshed when you switch back.
  const [source, setSource] = useState(false);
  const [linkTarget, setLinkTarget] = useState<LinkTarget | null>(null);
  const [sourceHtml, setSourceHtml] = useState("");
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [...headingLevels] },
        link: false, // replaced by the customised Link below
      }),
      // Link with a title (tooltip), and target / rel chosen per link in the link dialog (no forced defaults).
      Link.extend({
        addAttributes() {
          return {
            ...this.parent?.(),
            title: { default: null },
            id: { default: null },
            target: { default: null },
            rel: { default: null },
          };
        },
      }).configure({
        openOnClick: false,
        autolink: false,
        HTMLAttributes: { target: null, rel: null, class: null },
      }),
      ImageWithOptions,
      // Keep class="…" on paragraphs / headings / lists / tables and on <span class="…"> (HTML pasted in source view).
      BlockClass,
      SpanClass,
      // Tables (header row, merged cells and column widths are kept in the saved HTML).
      TableKit.configure({ table: { resizable: false } }),
    ],
    content: value,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        class: "prose-editor min-h-40 px-3 py-2 focus:outline-none",
      },
    },
  });

  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive("bold") ?? false,
      italic: editor?.isActive("italic") ?? false,
      underline: editor?.isActive("underline") ?? false,
      strike: editor?.isActive("strike") ?? false,
      code: editor?.isActive("code") ?? false,
      codeBlock: editor?.isActive("codeBlock") ?? false,
      heading: headingLevels.find((level) => editor?.isActive("heading", { level })),
      bullet: editor?.isActive("bulletList") ?? false,
      ordered: editor?.isActive("orderedList") ?? false,
      quote: editor?.isActive("blockquote") ?? false,
      link: editor?.isActive("link") ?? false,
      inTable: editor?.isActive("table") ?? false,
      canDeleteRow: editor?.can().deleteRow() ?? false,
      canDeleteColumn: editor?.can().deleteColumn() ?? false,
    }),
  });

  if (!editor) return null;
  const run = () => editor.chain().focus();

  const toggleSource = () => {
    if (!source) {
      setSourceHtml(prettyHtml(editor.getHTML()));
      setSource(true);
    } else {
      editor.commands.setContent(sourceHtml, { emitUpdate: true });
      setSource(false);
    }
  };

  const setLink = () => setLinkTarget(readLinkTarget(editor));

  return (
    <div className="rounded-md border border-slate-300 bg-white focus-within:ring-2 focus-within:ring-brand-500/30">
      <div className="sticky top-16 z-[5] rounded-t-md border-b border-slate-200 bg-white shadow-sm">
        <div className="flex gap-0.5 overflow-x-auto p-1 [&>*]:shrink-0 sm:flex-wrap sm:overflow-visible">
          {!source && (
            <>
          <ToolButton
            label="Bold"
            active={state?.bold}
            onClick={() => run().toggleBold().run()}
          >
            <Bold className="h-4 w-4" />
          </ToolButton>
          <ToolButton
            label="Italic"
            active={state?.italic}
            onClick={() => run().toggleItalic().run()}
          >
            <Italic className="h-4 w-4" />
          </ToolButton>
          <ToolButton
            label="Underline"
            active={state?.underline}
            onClick={() => run().toggleUnderline().run()}
          >
            <Underline className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Strikethrough" active={state?.strike} onClick={() => run().toggleStrike().run()}>
            <Strikethrough className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Inline code" active={state?.code} onClick={() => run().toggleCode().run()}>
            <Code className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Clear formatting" onClick={() => run().unsetAllMarks().clearNodes().run()}>
            <Eraser className="h-4 w-4" />
          </ToolButton>
          <select
            aria-label="Text style"
            className="rounded border border-slate-200 bg-white px-2 text-sm text-slate-600"
            value={state?.heading ?? "paragraph"}
            onChange={(event) => {
              const level = headingLevels.find((item) => String(item) === event.target.value);
              if (level) run().setHeading({ level }).run();
              else run().setParagraph().run();
            }}
          >
            <option value="paragraph">Paragraph</option>
            {headingLevels.map((level) => <option key={level} value={level}>Heading {level} (H{level})</option>)}
          </select>
          <ToolButton
            label="Bullet list"
            active={state?.bullet}
            onClick={() => run().toggleBulletList().run()}
          >
            <List className="h-4 w-4" />
          </ToolButton>
          <ToolButton
            label="Numbered list"
            active={state?.ordered}
            onClick={() => run().toggleOrderedList().run()}
          >
            <ListOrdered className="h-4 w-4" />
          </ToolButton>
          <ToolButton
            label="Quote"
            active={state?.quote}
            onClick={() => run().toggleBlockquote().run()}
          >
            <Quote className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Code block" active={state?.codeBlock} onClick={() => run().toggleCodeBlock().run()}>
            <SquareCode className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Insert line break" onClick={() => run().setHardBreak().run()}>
            <CornerDownLeft className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Insert horizontal divider" onClick={() => run().setHorizontalRule().run()}>
            <Minus className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Link" active={state?.link} onClick={setLink}>
            <Link2 className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Insert image" onClick={() => setPicking(true)}>
            <ImageIcon className="h-4 w-4" />
          </ToolButton>
          <ToolButton
            label="Insert table (3 × 3 with header row)"
            onClick={() =>
              run().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
            }
          >
            <Table className="h-4 w-4" />
          </ToolButton>
          {state?.inTable && (
            <>
              <ToolButton label="Toggle table header row" onClick={() => run().toggleHeaderRow().run()}>
                <span className="px-0.5 text-xs font-semibold">Header row</span>
              </ToolButton>
              <ToolButton label="Merge or split selected table cells" onClick={() => run().mergeOrSplit().run()}>
                <span className="px-0.5 text-xs font-semibold">Merge / split</span>
              </ToolButton>
              <ToolButton
                label="Add row below"
                onClick={() => run().addRowAfter().run()}
              >
                <BetweenHorizontalEnd className="h-4 w-4" />
              </ToolButton>
              <ToolButton
                label="Add column right"
                onClick={() => run().addColumnAfter().run()}
              >
                <BetweenVerticalEnd className="h-4 w-4" />
              </ToolButton>
              <RecordActionButton
                action="delete"
                aria-label="Delete table"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => run().deleteTable().run()}
              >
                Delete table
              </RecordActionButton>
            </>
          )}
          <span className="mx-1 w-px bg-slate-200" />
          <ToolButton label="Undo" onClick={() => run().undo().run()}>
            <Undo2 className="h-4 w-4" />
          </ToolButton>
          <ToolButton label="Redo" onClick={() => run().redo().run()}>
            <Redo2 className="h-4 w-4" />
          </ToolButton>
            </>
          )}
          {!source && <span className="mx-1 w-px bg-slate-200" />}
          <ToolButton
            label={source ? "Back to visual editor" : "View / edit HTML source"}
            active={source}
            onClick={toggleSource}
          >
            <Code2 className="h-4 w-4" />
            <span className="sr-only">Source</span>
          </ToolButton>
          {source && (
            <span className="ml-2 self-center text-xs text-slate-500">
              HTML source — switch back to see the result. Tags the editor does not support are removed.
            </span>
          )}
        </div>
        {!source && (
          <div role="group" aria-label="Table deletion" className="flex flex-wrap items-center gap-1 border-t border-slate-100 px-1">
            <ToolButton label="Delete row" disabled={!state?.canDeleteRow} onClick={() => run().deleteRow().run()}>
              <span className="px-0.5 text-xs font-semibold">Delete row</span>
            </ToolButton>
            <ToolButton label="Delete column" disabled={!state?.canDeleteColumn} onClick={() => run().deleteColumn().run()}>
              <span className="px-0.5 text-xs font-semibold">Delete column</span>
            </ToolButton>
          </div>
        )}
        {!source && <ImageOptions editor={editor} />}
      </div>
      {source ? (
        <textarea
          value={sourceHtml}
          onChange={(e) => {
            setSourceHtml(e.target.value);
            onChange(e.target.value);
          }}
          spellCheck={false}
          aria-label="HTML source"
          className="block min-h-72 w-full resize-y rounded-b-md px-3 py-2 font-mono text-xs leading-relaxed focus:outline-none"
        />
      ) : (
        <EditorContent editor={editor} />
      )}
      <LinkDialog editor={editor} target={linkTarget} onClose={() => setLinkTarget(null)} />
      <MediaPicker
        open={picking}
        onClose={() => setPicking(false)}
        onPick={(src, alt) => run().setImage({ src, alt }).run()}
      />
    </div>
  );
}
