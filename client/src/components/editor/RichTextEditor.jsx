import { lazy, Suspense, useEffect, useMemo, useRef, useState, useCallback } from "react";
import { BanglaTypingEngine } from "../../utils/banglaTyping";

const JoditEditor = lazy(() => import("jodit-react"));

const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const htmlToEditorData = (html = "") => {
  if (!html?.trim()) {
    return {
      blocks: [{ type: "paragraph", data: { text: "" } }],
    };
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");
  const blocks = [];

  doc.body.childNodes.forEach((node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) {
      const text = node.textContent?.trim();
      if (text) blocks.push({ type: "paragraph", data: { text } });
      return;
    }

    const tag = node.tagName.toLowerCase();

    if (tag === "h1" || tag === "h2" || tag === "h3") {
      blocks.push({
        type: "header",
        data: {
          text: node.textContent || "",
          level: Number(tag[1]),
        },
      });
      return;
    }

    if (tag === "ul" || tag === "ol") {
      blocks.push({
        type: "list",
        data: {
          style: tag === "ol" ? "ordered" : "unordered",
          items: Array.from(node.querySelectorAll("li")).map((li) => li.textContent || ""),
        },
      });
      return;
    }

    blocks.push({
      type: "paragraph",
      data: { text: node.innerHTML || node.textContent || "" },
    });
  });

  return {
    blocks: blocks.length ? blocks : [{ type: "paragraph", data: { text: "" } }],
  };
};

const editorDataToHtml = (data) => {
  const blocks = data?.blocks || [];
  return blocks
    .map((block) => {
      const type = block?.type;
      const blockData = block?.data || {};

      if (type === "header") {
        const level = [1, 2, 3].includes(blockData.level) ? blockData.level : 2;
        return `<h${level}>${blockData.text || ""}</h${level}>`;
      }

      if (type === "list") {
        const tag = blockData.style === "ordered" ? "ol" : "ul";
        const items = (blockData.items || [])
          .map((item) => `<li>${escapeHtml(item || "")}</li>`)
          .join("");
        return `<${tag}>${items}</${tag}>`;
      }

      return `<p>${blockData.text || ""}</p>`;
    })
    .join("");
};

function isLetter(ch) {
  return /^[a-zA-Z]$/.test(ch);
}

export default function RichTextEditor({
  value = "",
  onChange,
  placeholder = "Write here...",
  defaultMode = "jodit",
  allowModeSwitch = true,
  onModeChange,
}) {
  const [mode, setMode] = useState(defaultMode === "editorjs" ? "editorjs" : "jodit");
  const [banglaOn, setBanglaOn] = useState(false);
  const holderId = useMemo(() => `editorjs-holder-${crypto.randomUUID()}`, []);
  const editorRef = useRef(null);
  const joditRef = useRef(null);
  const containerRef = useRef(null);
  const engineRef = useRef(null);
  const banglaBufferRef = useRef("");

  const toggleBangla = useCallback(() => {
    if (!banglaOn && !engineRef.current) {
      engineRef.current = new BanglaTypingEngine();
    }
    if (banglaOn) {
      engineRef.current = null;
      banglaBufferRef.current = "";
    }
    setBanglaOn((v) => !v);
  }, [banglaOn]);

  const insertBangla = useCallback(
    (text) => {
      const sel = window.getSelection();
      if (!sel || !sel.rangeCount) {
        document.execCommand("insertText", false, text);
        return;
      }
      document.execCommand("insertText", false, text);
    },
    []
  );

  useEffect(() => {
    if (mode !== "jodit" || !banglaOn) return;

    const container = containerRef.current;
    if (!container) return;

    const handler = (e) => {
      if (!banglaOn) return;

      const key = e.key;
      if (key === "Backspace") {
        if (banglaBufferRef.current) {
          banglaBufferRef.current = banglaBufferRef.current.slice(0, -1);
          e.preventDefault();
        }
        return;
      }

      if (key === " ") {
        e.preventDefault();
        const engine = engineRef.current;
        if (engine) {
          const converted = engine.flush();
          if (converted) document.execCommand("insertText", false, converted + " ");
        } else {
          document.execCommand("insertText", false, " ");
        }
        banglaBufferRef.current = "";
        return;
      }

      if (key === "Enter") {
        if (engineRef.current) engineRef.current.flush();
        banglaBufferRef.current = "";
        return;
      }

      if (isLetter(key)) {
        e.preventDefault();
        const engine = engineRef.current;
        if (!engine) return;
        const result = engine.type(key);
        banglaBufferRef.current = result;

        const sel = window.getSelection();
        if (sel && sel.rangeCount) {
          const range = sel.getRangeAt(0);
          const parent = range.startContainer;
          if (parent.nodeType === Node.TEXT_NODE) {
            const text = parent.textContent || "";
            const pos = range.startOffset;
            const prefix = text.slice(0, pos);
            const suffix = text.slice(range.endOffset);

            const lastSpace = prefix.lastIndexOf(" ");
            const wordStart = lastSpace === -1 ? 0 : lastSpace + 1;

            const beforeWord = prefix.slice(0, wordStart);
            const newText = beforeWord + result + suffix;
            const newCursor = beforeWord.length + result.length;

            parent.textContent = newText;
            const newRange = document.createRange();
            newRange.setStart(parent, newCursor);
            newRange.collapse(true);
            sel.removeAllRanges();
            sel.addRange(newRange);
          } else {
            document.execCommand("insertText", false, result);
          }
        }
      }
    };

    container.addEventListener("keydown", handler, true);
    return () => container.removeEventListener("keydown", handler, true);
  }, [mode, banglaOn]);

  useEffect(() => {
    if (mode !== "editorjs") return undefined;

    let disposed = false;

    const initEditor = async () => {
      const [{ default: EditorJS }, { default: Paragraph }, { default: Header }, { default: List }] =
        await Promise.all([
          import("@editorjs/editorjs"),
          import("@editorjs/paragraph"),
          import("@editorjs/header"),
          import("@editorjs/list"),
        ]);

      if (disposed) return;

      const editor = new EditorJS({
        holder: holderId,
        data: htmlToEditorData(value),
        autofocus: false,
        placeholder,
        tools: {
          paragraph: Paragraph,
          header: Header,
          list: List,
        },
        async onChange(api) {
          const saved = await api.saver.save();
          onChange?.(editorDataToHtml(saved));
        },
      });

      editorRef.current = editor;
    };

    initEditor().catch((error) => {
      console.error("Failed to initialize EditorJS", error);
    });

    return () => {
      disposed = true;
      if (editorRef.current?.destroy) {
        editorRef.current.destroy();
      }
      editorRef.current = null;
    };
  }, [holderId, mode, onChange, placeholder, value]);

  useEffect(() => {
    onModeChange?.(mode);
  }, [mode, onModeChange]);

  const btnStyle = (active) => ({
    border: "1px solid #d1d5db",
    background: active ? "#2563eb" : "#fff",
    color: active ? "#fff" : "#111827",
    borderRadius: 6,
    padding: "4px 10px",
    cursor: "pointer",
    fontSize: 12,
  });

  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "center" }}>
        {allowModeSwitch && (
          <>
            <button type="button" onClick={() => setMode("jodit")} style={btnStyle(mode === "jodit")}>
              Jodit
            </button>
            <button type="button" onClick={() => setMode("editorjs")} style={btnStyle(mode === "editorjs")}>
              EditorJS
            </button>
          </>
        )}
        <button
          type="button"
          onClick={toggleBangla}
          style={{
            ...btnStyle(banglaOn),
            background: banglaOn ? "#10b981" : "#fff",
            borderColor: banglaOn ? "#10b981" : "#d1d5db",
            marginLeft: "auto",
          }}
          title={banglaOn ? "Bangla mode ON - type phonetically" : "Enable Bangla phonetic typing"}
        >
          {banglaOn ? "বাংলা" : "EN"}
        </button>
      </div>

      {mode === "jodit" ? (
        <Suspense fallback={<div style={{ border: "1px solid #d1d5db", borderRadius: 8, padding: 16, minHeight: 260 }}>Loading rich text editor...</div>}>
          <div ref={containerRef} style={{ position: "relative" }}>
            <JoditEditor
              ref={joditRef}
              value={value}
              onBlur={(next) => onChange?.(next)}
              config={{
                placeholder,
                height: 260,
                toolbarSticky: false,
                uploader: {
                  url: `${import.meta.env.VITE_API_URL || "http://localhost:5000"}/api/upload`,
                  format: "json",
                  imagesExtensions: ["jpg", "png", "jpeg", "gif", "svg", "webp"],
                },
                buttons: [
                  "bold", "italic", "underline", "strikethrough", "|",
                  "superscript", "subscript", "|",
                  "ul", "ol", "outdent", "indent", "|",
                  "font", "fontsize", "brush", "paragraph", "|",
                  "table", "hr", "image", "link", "|",
                  "undo", "redo", "eraser", "copyformat", "fullsize"
                ],
              }}
            />
            {banglaOn && (
              <div
                style={{
                  position: "absolute",
                  bottom: 4,
                  right: 8,
                  fontSize: 10,
                  color: "#10b981",
                  fontWeight: 600,
                  pointerEvents: "none",
                }}
              >
                বাংলা মোড • ইংরেজি লিখুন, বাংলা হবে
              </div>
            )}
          </div>
        </Suspense>
      ) : (
        <div
          id={holderId}
          style={{
            border: "1px solid #d1d5db",
            borderRadius: 8,
            padding: 12,
            minHeight: 260,
            background: "#fff",
          }}
        />
      )}
    </div>
  );
}
