"use client";

import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import type { JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Image from "@tiptap/extension-image";
import Typography from "@tiptap/extension-typography";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { Mathematics } from "@tiptap/extension-mathematics";
import { common, createLowlight } from "lowlight";
import "highlight.js/styles/github-dark.css";
import "katex/dist/katex.min.css";

const lowlight = createLowlight(common);

type RichNoteEditorProps = {
  content: JSONContent | string | null;
  disabled?: boolean;
  onChange: (contentJson: JSONContent, contentText: string) => void;
  onReady: (api: RichNoteEditorApi | null) => void;
  onImageUpload: (file: File) => void;
};

export type RichNoteEditorApi = {
  clearContent: () => void;
  getJson: () => JSONContent;
  getText: () => string;
  insertContent: (content: string) => void;
  setContent: (content: JSONContent | string) => void;
  setImage: (src: string) => void;
  toggleBold: () => void;
  toggleBulletList: () => void;
  toggleCodeBlock: () => void;
  toggleHeading: (level: 1 | 2) => void;
  toggleItalic: () => void;
  toggleOrderedList: () => void;
};

export function RichNoteEditor({
  content,
  disabled,
  onChange,
  onImageUpload,
  onReady,
}: RichNoteEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit.configure({ codeBlock: false }),
      Placeholder.configure({ placeholder: "Capture the idea clearly..." }),
      Typography,
      Image.configure({ inline: false, allowBase64: true }),
      CodeBlockLowlight.configure({ lowlight }),
      Mathematics.configure({ katexOptions: { throwOnError: false } }),
    ],
    content: content ?? undefined,
    editorProps: {
      attributes: {
        class: "min-h-[56vh] px-1 py-4 text-base leading-8 text-foreground outline-none",
      },
      handlePaste: (_view, event) => {
        const file = Array.from(event.clipboardData?.files ?? []).find((item) =>
          item.type.startsWith("image/"),
        );
        if (!file) return false;
        event.preventDefault();
        onImageUpload(file);
        return true;
      },
      handleDrop: (_view, event) => {
        const file = Array.from(event.dataTransfer?.files ?? []).find((item) =>
          item.type.startsWith("image/"),
        );
        if (!file) return false;
        event.preventDefault();
        onImageUpload(file);
        return true;
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getJSON(), currentEditor.getText());
    },
  });

  useEffect(() => {
    editor?.setEditable(!disabled);
  }, [disabled, editor]);

  useEffect(() => {
    if (!editor) {
      onReady(null);
      return;
    }

    onReady({
      clearContent: () => editor.commands.clearContent(),
      getJson: () => editor.getJSON(),
      getText: () => editor.getText(),
      insertContent: (value) => editor.chain().focus().insertContent(value).run(),
      setContent: (value) => editor.commands.setContent(value),
      setImage: (src) => editor.chain().focus().setImage({ src }).run(),
      toggleBold: () => editor.chain().focus().toggleBold().run(),
      toggleBulletList: () => editor.chain().focus().toggleBulletList().run(),
      toggleCodeBlock: () => editor.chain().focus().toggleCodeBlock().run(),
      toggleHeading: (level) => editor.chain().focus().toggleHeading({ level }).run(),
      toggleItalic: () => editor.chain().focus().toggleItalic().run(),
      toggleOrderedList: () => editor.chain().focus().toggleOrderedList().run(),
    });

    return () => onReady(null);
  }, [editor, onReady]);

  useEffect(() => {
    if (editor && content) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  return <EditorContent editor={editor} />;
}
