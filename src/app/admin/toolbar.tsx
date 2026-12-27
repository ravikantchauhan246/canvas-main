import type { Editor } from "@tiptap/react";
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code,
  SquareCode,
  Link2,
  ImagePlus,
  Table2,
  Undo2,
  Redo2,
  type LucideIcon,
} from "lucide-react";

const languages = [
  "apex",
  "javascript",
  "typescript",
  "jsx",
  "tsx",
  "html",
  "css",
  "java",
  "json",
  "sql",
  "python",
  "ruby",
  "php",
  "bash",
  "xml",
  "yaml",
  "go",
  "rust",
  "cpp",
];

export default function Toolbar({
  editor: e,
  link,
  image,
}: {
  editor: Editor;
  link: () => void;
  image: () => void;
}) {
  const command = (Icon: LucideIcon, name: string, apply: () => void, active?: boolean) => (
    <button
      type="button"
      className="ico"
      title={name}
      aria-label={name}
      key={name}
      onMouseDown={(ev) => ev.preventDefault()}
      onClick={apply}
      aria-pressed={active}
    >
      <Icon />
    </button>
  );
  const chain = () => e.chain().focus();
  return (
    <div className="studio-toolbar">
      <div role="group" aria-label="Formatting">
        {command(Undo2, "Undo", () => chain().undo().run())}
        {command(Redo2, "Redo", () => chain().redo().run())}
        <i />
        {command(
          Heading2,
          "Heading 2",
          () => chain().toggleHeading({ level: 2 }).run(),
          e.isActive("heading", { level: 2 }),
        )}
        {command(
          Heading3,
          "Heading 3",
          () => chain().toggleHeading({ level: 3 }).run(),
          e.isActive("heading", { level: 3 }),
        )}
        {command(Bold, "Bold", () => chain().toggleBold().run(), e.isActive("bold"))}
        {command(Italic, "Italic", () => chain().toggleItalic().run(), e.isActive("italic"))}
        {command(Link2, "Link", link, e.isActive("link"))}
        <i />
        {command(
          List,
          "Bullet list",
          () => chain().toggleBulletList().run(),
          e.isActive("bulletList"),
        )}
        {command(
          ListOrdered,
          "Numbered list",
          () => chain().toggleOrderedList().run(),
          e.isActive("orderedList"),
        )}
        {command(
          Quote,
          "Blockquote",
          () => chain().toggleBlockquote().run(),
          e.isActive("blockquote"),
        )}
        {command(Code, "Inline code", () => chain().toggleCode().run(), e.isActive("code"))}
        {command(
          SquareCode,
          "Code block",
          () => chain().toggleCodeBlock().run(),
          e.isActive("codeBlock"),
        )}
        {command(
          Table2,
          "Insert table",
          () => chain().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
          e.isActive("table"),
        )}
        {command(ImagePlus, "Insert image", image)}
      </div>
      {e.isActive("codeBlock") && (
        <div>
          Language{" "}
          <select
            aria-label="Code language"
            value={e.getAttributes("codeBlock").language ?? ""}
            onChange={(ev) =>
              chain().updateAttributes("codeBlock", { language: ev.target.value || null }).run()
            }
          >
            <option value="">Auto</option>
            <option value="plaintext">Plain text</option>
            {languages.map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </div>
      )}
      {e.isActive("table") && (
        <div>
          <button onClick={() => chain().addRowAfter().run()}>+ Row</button>
          <button onClick={() => chain().addColumnAfter().run()}>+ Column</button>
          <button onClick={() => chain().deleteRow().run()}>− Row</button>
          <button onClick={() => chain().deleteColumn().run()}>− Column</button>
          <button onClick={() => chain().deleteTable().run()}>Remove table</button>
        </div>
      )}
    </div>
  );
}
