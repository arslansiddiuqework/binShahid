import { useEffect } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useTranslation } from "react-i18next";
import { Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Quote, Redo2, Undo2 } from "lucide-react";
import { cn } from "~/lib/cn";

/**
 * TipTap rich text editor for CMS fields (T1.01). Only produces tags the API keeps
 * (p, h2, h3, lists, bold/italic, links, quotes); the API sanitises again on save.
 */
export function RichTextEditor({ id, value, onChange, label }: { id: string; value: string; onChange: (html: string) => void; label: string }) {
  const { t } = useTranslation();
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        link: { openOnClick: false, protocols: ["mailto", "tel"], HTMLAttributes: { rel: "noopener noreferrer", target: null } },
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        id,
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
        class:
          "min-h-48 px-4 py-3 text-sm leading-relaxed focus:outline-none [&_h2]:mt-3 [&_h2]:text-lg [&_h2]:font-bold [&_h3]:mt-2 [&_h3]:font-bold [&_p]:my-2 [&_ul]:list-disc [&_ul]:ps-5 [&_ol]:list-decimal [&_ol]:ps-5 [&_a]:text-saffron-700 [&_a]:underline [&_blockquote]:border-s-4 [&_blockquote]:border-saffron-300 [&_blockquote]:ps-3",
      },
    },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML()),
  });

  // Load new content when the edited document changes (not on every keystroke).
  useEffect(() => {
    if (editor && value !== editor.getHTML() && !editor.isFocused) editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            bullet: e.isActive("bulletList"),
            ordered: e.isActive("orderedList"),
            quote: e.isActive("blockquote"),
            link: e.isActive("link"),
          }
        : null,
  });

  if (!editor) return null;
  const chain = () => editor.chain().focus();
  const setLink = () => {
    const previous = (editor.getAttributes("link").href as string | undefined) ?? "https://";
    const href = window.prompt(t("content.linkPrompt"), previous);
    if (href === null) return;
    if (href.trim() === "") chain().extendMarkRange("link").unsetLink().run();
    else chain().extendMarkRange("link").setLink({ href: href.trim() }).run();
  };

  const tools = [
    { key: "bold", icon: Bold, active: state?.bold, run: () => chain().toggleBold().run() },
    { key: "italic", icon: Italic, active: state?.italic, run: () => chain().toggleItalic().run() },
    { key: "h2", icon: Heading2, active: state?.h2, run: () => chain().toggleHeading({ level: 2 }).run() },
    { key: "h3", icon: Heading3, active: state?.h3, run: () => chain().toggleHeading({ level: 3 }).run() },
    { key: "bullet", icon: List, active: state?.bullet, run: () => chain().toggleBulletList().run() },
    { key: "ordered", icon: ListOrdered, active: state?.ordered, run: () => chain().toggleOrderedList().run() },
    { key: "quote", icon: Quote, active: state?.quote, run: () => chain().toggleBlockquote().run() },
    { key: "link", icon: Link2, active: state?.link, run: setLink },
    { key: "undo", icon: Undo2, active: false, run: () => chain().undo().run() },
    { key: "redo", icon: Redo2, active: false, run: () => chain().redo().run() },
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-input bg-card focus-within:border-ring focus-within:ring-4 focus-within:ring-saffron-200/60">
      <div role="toolbar" aria-label={t("content.toolbar")} className="flex flex-wrap gap-1 border-b border-border bg-muted/40 p-1.5">
        {tools.map(({ key, icon: Icon, active, run }) => (
          <button
            key={key}
            type="button"
            onClick={run}
            aria-label={t(`content.tools.${key}`)}
            aria-pressed={key === "undo" || key === "redo" ? undefined : Boolean(active)}
            className={cn("flex size-8 items-center justify-center rounded-lg text-foreground transition hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring", active && "bg-ink-900 text-white hover:bg-ink-800")}
          >
            <Icon className="size-4" aria-hidden="true" />
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
