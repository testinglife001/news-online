import { lazy, Suspense, useMemo, useState } from "react";
import { DndContext, closestCenter } from "@dnd-kit/core";
import { arrayMove, SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import SortableItem, { SortableDragHandle } from "./SortableItem";
import BanglaField from "./BanglaField";
import CommentThread from "./CommentThread";
import SuggestionThread from "./SuggestionThread";
import InlineImages from "../media/InlineImages";
import MultiImageUploader from "../media/MultiImageUploader";
import { normalizeBlock } from "../../utils/reportEditorSchema";
import { blocksToHtml } from "../../utils/blocksToHtml";

const JoditEditor = lazy(() => import("jodit-react"));

const textBlockTypes = ["paragraph", "quote", "heading", "callout", "factBox", "relatedStory"];
const mediaBlockTypes = ["image", "video", "audio"];
const structuredBlockTypes = ["code", "table", "embed", "checklist"];

const blockTypeOptions = [
  { type: "paragraph", label: "Paragraph", help: "Main story text" },
  { type: "heading", label: "Heading", help: "Section heading" },
  { type: "quote", label: "Quote", help: "Pull quote" },
  { type: "callout", label: "Callout", help: "Highlighted context" },
  { type: "factBox", label: "Fact Box", help: "Key facts" },
  { type: "relatedStory", label: "Related Story", help: "Internal link note" },
  { type: "image", label: "Image", help: "Single media URL" },
  { type: "gallery", label: "Gallery", help: "Multiple images" },
  { type: "video", label: "Video", help: "Embed URL" },
  { type: "audio", label: "Audio", help: "Audio URL" },
  { type: "code", label: "Code", help: "Syntax-highlighted code" },
  { type: "table", label: "Table", help: "Editable data grid" },
  { type: "embed", label: "Embed", help: "YouTube, social, oEmbed URL" },
  { type: "checklist", label: "Checklist", help: "Task list / progress" },
  { type: "divider", label: "Divider", help: "Visual separator" },
];

const blockGroups = [
  { label: "Text", types: ["paragraph", "heading", "quote", "callout", "factBox", "relatedStory"] },
  { label: "Media", types: ["image", "gallery", "video", "audio", "embed"] },
  { label: "Data", types: ["table", "code", "checklist", "divider"] },
];

const blockTemplates = [
  {
    id: "source-note",
    label: "Reporter Source Note",
    help: "Structured note for attribution and verification.",
    blocks: [
      { type: "callout", content: "<p><strong>Source note:</strong> Confirmed by [source] on [date]. Add supporting context here.</p>" },
    ],
  },
  {
    id: "explainer",
    label: "Explainer Section",
    help: "Heading, summary paragraph, and key facts.",
    blocks: [
      { type: "heading", content: "What this means" },
      { type: "paragraph", content: "<p>Explain the practical impact for readers in clear language.</p>" },
      { type: "factBox", content: "<ul><li>Key point one</li><li>Key point two</li><li>What happens next</li></ul>" },
    ],
  },
  {
    id: "quote-context",
    label: "Quote With Context",
    help: "Pull quote followed by context paragraph.",
    blocks: [
      { type: "quote", content: "<p>\"Add the strongest verified quote here.\"</p>" },
      { type: "paragraph", content: "<p>Add context, speaker attribution, and why this quote matters.</p>" },
    ],
  },
  {
    id: "review-checklist",
    label: "Editorial Checklist",
    help: "Task checklist for verification before publishing.",
    blocks: [
      {
        type: "checklist",
        content: JSON.stringify({
          items: [
            { text: "Verify names, dates, and locations", checked: false },
            { text: "Confirm source attribution", checked: false },
            { text: "Review legal/sensitive claims", checked: false },
          ],
        }),
      },
    ],
  },
  {
    id: "newsletter-cta",
    label: "Newsletter CTA",
    help: "Reusable engagement callout.",
    blocks: [
      { type: "callout", content: "<p><strong>Get the latest updates:</strong> Follow this story through our daily briefing.</p>" },
    ],
  },
];

const joditConfig = {
  height: 220,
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
    "font", "fontsize", "brush", "paragraph", "lineHeight", "|",
    "image", "link", "table", "hr", "source", "undo", "redo", "fullsize",
  ],
};

const safeJsonParse = (value, fallback) => {
  try {
    if (!value) return fallback;
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const serialize = (value) => JSON.stringify(value);

const defaultTable = () => ({
  rows: [
    [{ text: "Header 1", colspan: 1 }, { text: "Header 2", colspan: 1 }],
    [{ text: "Value 1", colspan: 1 }, { text: "Value 2", colspan: 1 }],
  ],
  borderStyle: "solid",
  borderColor: "#cbd5e1",
  borderWidth: 1,
  colWidths: [220, 220],
  rowHeights: [44, 44],
});

const defaultChecklist = () => ({
  items: [
    { text: "Verify source", checked: false },
    { text: "Review facts", checked: false },
  ],
});

const defaultEmbed = () => ({
  url: "",
  provider: "auto",
  title: "",
});

const defaultCode = () => ({
  language: "javascript",
  code: "",
});

const createBlock = (type = "paragraph") => ({
  id: crypto.randomUUID(),
  type,
  content: "",
  inlineImages: [],
  multiImages: [],
});

const stripHtml = (value = "") => String(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

function BlockPreview({ block }) {
  const html = blocksToHtml([block]);
  const isEmpty = !stripHtml(block.content) && !block.inlineImages?.length && !block.multiImages?.length;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-500">Block Preview</p>
        {isEmpty && <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-bold uppercase text-amber-700">Empty</span>}
      </div>
      {isEmpty ? (
        <p className="text-sm text-slate-500">Add content or media to preview this block.</p>
      ) : (
        <div
          className="prose prose-slate max-w-none prose-img:rounded-xl prose-figure:my-4 prose-blockquote:border-slate-900"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      )}
    </div>
  );
}

function CodeBlockEditor({ value, onChange }) {
  const data = safeJsonParse(value, defaultCode());
  const update = (patch) => onChange(serialize({ ...data, ...patch }));

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <label className="mb-2 block text-xs font-black uppercase tracking-widest text-slate-500">Code Block</label>
      <select
        value={data.language}
        onChange={(e) => update({ language: e.target.value })}
        className="mb-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold"
      >
        <option value="javascript">JavaScript</option>
        <option value="typescript">TypeScript</option>
        <option value="jsx">JSX</option>
        <option value="css">CSS</option>
        <option value="html">HTML</option>
        <option value="json">JSON</option>
        <option value="bash">Bash</option>
      </select>
      <textarea
        value={data.code}
        onChange={(e) => update({ code: e.target.value })}
        placeholder="Paste code here..."
        className="min-h-40 w-full rounded-xl border border-slate-200 bg-slate-950 px-3 py-2 font-mono text-sm text-slate-100 outline-none focus:border-slate-500"
      />
    </div>
  );
}

function ChecklistBlockEditor({ value, onChange }) {
  const data = safeJsonParse(value, defaultChecklist());
  const updateItem = (index, patch) => {
    const items = [...(data.items || [])];
    items[index] = { ...items[index], ...patch };
    onChange(serialize({ ...data, items }));
  };
  const addItem = () => onChange(serialize({ ...data, items: [...(data.items || []), { text: "", checked: false }] }));
  const removeItem = (index) => onChange(serialize({ ...data, items: data.items.filter((_, idx) => idx !== index) }));

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <label className="mb-2 block text-xs font-black uppercase tracking-widest text-slate-500">Task Checklist</label>
      <div className="space-y-2">
        {(data.items || []).map((item, index) => (
          <div key={`check-${index}`} className="flex gap-2">
            <input type="checkbox" checked={!!item.checked} onChange={(e) => updateItem(index, { checked: e.target.checked })} />
            <input
              value={item.text || ""}
              onChange={(e) => updateItem(index, { text: e.target.value })}
              placeholder="Checklist item"
              className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <button type="button" onClick={() => removeItem(index)} className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">Remove</button>
          </div>
        ))}
      </div>
      <button type="button" onClick={addItem} className="mt-3 rounded-xl bg-slate-950 px-3 py-2 text-sm font-bold text-white">+ Add Task</button>
    </div>
  );
}

function EmbedBlockEditor({ value, onChange }) {
  const data = safeJsonParse(value, defaultEmbed());
  const update = (patch) => onChange(serialize({ ...data, ...patch }));
  const youtubeId = (data.url || "").match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/)?.[1] || "";
  const isAudio = /\.(mp3|wav|ogg|m4a)(\?.*)?$/i.test(data.url || "");
  const isVideo = /\.(mp4|webm|ogg)(\?.*)?$/i.test(data.url || "");
  const provider = data.provider === "auto"
    ? (/youtube\.com|youtu\.be/.test(data.url || "")
      ? "youtube"
      : /twitter\.com|x\.com/.test(data.url || "")
        ? "twitter"
        : isAudio
          ? "audio"
          : isVideo
            ? "video"
            : "iframe")
    : data.provider;

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <label className="mb-2 block text-xs font-black uppercase tracking-widest text-slate-500">oEmbed / Social Embed</label>
      <div className="grid gap-2 md:grid-cols-[160px_minmax(0,1fr)]">
        <select value={data.provider} onChange={(e) => update({ provider: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
          <option value="auto">Auto detect</option>
          <option value="youtube">YouTube</option>
          <option value="twitter">Twitter/X</option>
          <option value="audio">Audio</option>
          <option value="video">Video</option>
          <option value="iframe">Generic iframe</option>
        </select>
        <input value={data.url} onChange={(e) => update({ url: e.target.value })} placeholder="Paste embed URL" className="rounded-xl border border-slate-200 px-3 py-2 text-sm" />
      </div>
      <input value={data.title || ""} onChange={(e) => update({ title: e.target.value })} placeholder="Embed title / accessible label" className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
      {data.url && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-3">
          <p className="mb-2 text-xs font-black uppercase tracking-widest text-slate-500">Live Embed Preview</p>
          {provider === "youtube" && (
            <iframe
              src={String(data.url).includes("embed/") ? data.url : `https://www.youtube.com/embed/${youtubeId}`}
              title={data.title || "YouTube preview"}
              className="h-44 w-full rounded-lg border-0"
              allowFullScreen
            />
          )}
          {provider === "audio" && <audio controls src={data.url} className="w-full" />}
          {provider === "video" && <video controls src={data.url} className="h-44 w-full rounded-lg bg-slate-950" />}
          {provider === "twitter" && (
            <a href={data.url} target="_blank" rel="noreferrer" className="text-sm font-semibold text-sky-700 underline">
              Open Tweet Preview
            </a>
          )}
          {provider === "iframe" && (
            <iframe src={data.url} title={data.title || "Embed preview"} className="h-44 w-full rounded-lg border-0" />
          )}
        </div>
      )}
    </div>
  );
}

function TableBlockEditor({ value, onChange }) {
  const data = safeJsonParse(value, defaultTable());
  const rows = (data.rows?.length ? data.rows : defaultTable().rows).map((row) =>
    (row || []).map((cell) =>
      typeof cell === "object" && cell !== null
        ? { text: cell.text || "", colspan: Number(cell.colspan) || 1 }
        : { text: String(cell || ""), colspan: 1 }
    )
  );
  const colCount = rows.reduce((max, row) => Math.max(max, row.reduce((sum, cell) => sum + (cell.colspan || 1), 0)), 0);
  const colWidths = Array.from({ length: colCount }, (_, index) => Number(data.colWidths?.[index] || 220));
  const rowHeights = Array.from({ length: rows.length }, (_, index) => Number(data.rowHeights?.[index] || 44));
  const update = (patch) => onChange(serialize({ ...data, ...patch }));
  const updateCell = (rowIndex, colIndex, patch) => {
    const nextRows = rows.map((row) => row.map((cell) => ({ ...cell })));
    nextRows[rowIndex][colIndex] = { ...nextRows[rowIndex][colIndex], ...patch };
    update({ rows: nextRows });
  };
  const addRow = () =>
    update({
      rows: [...rows, Array.from({ length: colCount || 2 }, () => ({ text: "", colspan: 1 }))],
      colWidths: colWidths.length ? colWidths : [220, 220],
      rowHeights: [...rowHeights, 44],
    });
  const addColumn = () =>
    update({
      rows: rows.map((row) => [...row, { text: "", colspan: 1 }]),
      colWidths: [...colWidths, 220],
    });
  const addColumnAt = (index) =>
    update({
      rows: rows.map((row) => [...row.slice(0, index + 1), { text: "", colspan: 1 }, ...row.slice(index + 1)]),
      colWidths: [...colWidths.slice(0, index + 1), 220, ...colWidths.slice(index + 1)],
    });
  const addRowAt = (index) =>
    update({
      rows: [
        ...rows.slice(0, index + 1),
        Array.from({ length: colCount || 2 }, () => ({ text: "", colspan: 1 })),
        ...rows.slice(index + 1),
      ],
      colWidths: colWidths.length ? colWidths : [220, 220],
      rowHeights: [...rowHeights.slice(0, index + 1), 44, ...rowHeights.slice(index + 1)],
    });
  const removeRow = () => rows.length > 1 && update({ rows: rows.slice(0, -1), rowHeights: rowHeights.slice(0, -1) });
  const removeColumn = () =>
    colCount > 1 &&
    update({
      rows: rows.map((row) => row.slice(0, -1)),
      colWidths: colWidths.slice(0, -1),
    });
  const mergeRight = (rowIndex, colIndex) => {
    const row = rows[rowIndex];
    if (!row[colIndex + 1]) return;
    const nextRows = rows.map((r) => r.map((cell) => ({ ...cell })));
    nextRows[rowIndex][colIndex] = {
      ...nextRows[rowIndex][colIndex],
      text: `${nextRows[rowIndex][colIndex].text} ${nextRows[rowIndex][colIndex + 1].text}`.trim(),
      colspan: (nextRows[rowIndex][colIndex].colspan || 1) + (nextRows[rowIndex][colIndex + 1].colspan || 1),
    };
    nextRows[rowIndex].splice(colIndex + 1, 1);
    update({ rows: nextRows });
  };
  const splitCell = (rowIndex, colIndex) => {
    const row = rows[rowIndex];
    const cell = row[colIndex];
    if ((cell.colspan || 1) <= 1) return;
    const nextRows = rows.map((r) => r.map((c) => ({ ...c })));
    nextRows[rowIndex][colIndex] = { ...cell, colspan: 1 };
    for (let i = 1; i < cell.colspan; i += 1) {
      nextRows[rowIndex].splice(colIndex + i, 0, { text: "", colspan: 1 });
    }
    update({ rows: nextRows });
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label className="block text-xs font-black uppercase tracking-widest text-slate-500">Table Grid</label>
        <div className="flex flex-wrap items-center gap-2">
          <select value={data.borderStyle || "solid"} onChange={(e) => update({ borderStyle: e.target.value })} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm">
            <option value="solid">Solid borders</option>
            <option value="dashed">Dashed borders</option>
            <option value="none">No borders</option>
          </select>
          <input
            type="color"
            value={data.borderColor || "#cbd5e1"}
            onChange={(e) => update({ borderColor: e.target.value })}
            className="h-10 w-12 rounded-xl border border-slate-200 bg-white p-1"
            title="Border color"
          />
          <input
            type="number"
            min="0"
            max="8"
            value={Number(data.borderWidth) || 1}
            onChange={(e) => update({ borderWidth: Number(e.target.value) })}
            className="w-20 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
            title="Border width"
          />
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse">
          <colgroup>
            {colWidths.map((width, index) => (
              <col key={`col-${index}`} style={{ width: `${width}px` }} />
            ))}
          </colgroup>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={`row-${rowIndex}`}>
                {row.map((cell, colIndex) => (
                  <td
                    key={`cell-${rowIndex}-${colIndex}`}
                    className="border p-1"
                    colSpan={cell.colspan || 1}
                    style={{
                      height: `${rowHeights[rowIndex]}px`,
                      borderStyle: data.borderStyle === "none" ? "hidden" : data.borderStyle || "solid",
                      borderColor: data.borderColor || "#cbd5e1",
                      borderWidth: `${Number(data.borderWidth) || 1}px`,
                    }}
                  >
                    <input value={cell.text || ""} onChange={(e) => updateCell(rowIndex, colIndex, { text: e.target.value })} className="w-full min-w-28 rounded-lg border border-slate-100 px-2 py-1 text-sm" />
                    <div className="mt-1 flex flex-wrap gap-1">
                      <button type="button" onClick={() => mergeRight(rowIndex, colIndex)} className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-bold">Merge Right</button>
                      <button type="button" onClick={() => splitCell(rowIndex, colIndex)} className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-bold">Split</button>
                      <button type="button" onClick={() => addColumnAt(colIndex)} className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-bold">+ Col</button>
                      <button type="button" onClick={() => addRowAt(rowIndex)} className="rounded border border-slate-200 px-2 py-0.5 text-[10px] font-bold">+ Row</button>
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {colWidths.map((width, index) => (
          <label key={`width-${index}`} className="text-xs font-semibold text-slate-600">
            Column {index + 1} width
            <input
              type="range"
              min="120"
              max="420"
              value={width}
              onChange={(e) => {
                const next = [...colWidths];
                next[index] = Number(e.target.value);
                update({ colWidths: next });
              }}
              className="w-full"
            />
          </label>
        ))}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {rowHeights.map((height, index) => (
          <label key={`height-${index}`} className="text-xs font-semibold text-slate-600">
            Row {index + 1} height
            <input
              type="range"
              min="32"
              max="180"
              value={height}
              onChange={(e) => {
                const next = [...rowHeights];
                next[index] = Number(e.target.value);
                update({ rowHeights: next });
              }}
              className="w-full"
            />
          </label>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" onClick={addRow} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold">+ Row</button>
        <button type="button" onClick={addColumn} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold">+ Column</button>
        <button type="button" onClick={removeRow} className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">- Row</button>
        <button type="button" onClick={removeColumn} className="rounded-xl border border-rose-200 px-3 py-2 text-xs font-bold text-rose-700">- Column</button>
      </div>
      <p className="mt-2 text-xs text-slate-500">Use Merge/Split per cell plus row, column, and border controls for layout.</p>
    </div>
  );
}

export default function BlockEditor({
  blocks = [],
  setBlocks,
  comments = {},
  addComment,
  resolveComment,
  suggestions = {},
  addSuggestion,
  updateSuggestionStatus,
  activeUsers = {},
  mediaLibraryAssets = [],
  availableAssignees = [],
  onNotify,
  onBlockAiAction,
  aiLoadingBlockId = "",
  onBlockFocus,
  grammarSuggestionsByBlock = {},
  onApplyGrammarSuggestion,
  onDismissGrammarSuggestion,
  enabledAiActions = ["rewrite", "summarize", "grammar", "headline", "bullets"],
}) {
  const [collapsedBlocks, setCollapsedBlocks] = useState({});
  const [previewBlocks, setPreviewBlocks] = useState({});

  const safeBlocks = useMemo(
    () => (Array.isArray(blocks) ? blocks.map((block, index) => normalizeBlock(block, index)) : []),
    [blocks]
  );

  const replaceBlock = (index, patch) => {
    const next = [...safeBlocks];
    next[index] = { ...next[index], ...patch };
    setBlocks(next);
  };

  const removeBlock = (index) => {
    setBlocks(safeBlocks.filter((_, idx) => idx !== index));
  };

  const duplicateBlock = (index) => {
    const source = safeBlocks[index];
    const clone = {
      ...source,
      id: crypto.randomUUID(),
      inlineImages: (source.inlineImages || []).map((img) => ({ ...img, id: crypto.randomUUID() })),
      multiImages: (source.multiImages || []).map((img) => ({ ...img, id: crypto.randomUUID() })),
    };
    setBlocks([...safeBlocks.slice(0, index + 1), clone, ...safeBlocks.slice(index + 1)]);
  };

  const moveBlock = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= safeBlocks.length) return;
    setBlocks(arrayMove(safeBlocks, index, target));
  };

  const addBlock = (type = "paragraph") => {
    setBlocks([...safeBlocks, createBlock(type)]);
  };

  const addTemplate = (template) => {
    const nextBlocks = (template.blocks || []).map((block) => ({
      ...createBlock(block.type),
      content: block.content || "",
      inlineImages: block.inlineImages || [],
      multiImages: block.multiImages || [],
    }));
    setBlocks([...safeBlocks, ...nextBlocks]);
    onNotify?.({
      type: "template-inserted",
      title: "Template inserted",
      message: `${template.label} added to the draft.`,
    });
  };

  const toggleCollapse = (blockId) => {
    setCollapsedBlocks((prev) => ({ ...prev, [blockId]: !prev[blockId] }));
  };

  const togglePreview = (blockId) => {
    setPreviewBlocks((prev) => ({ ...prev, [blockId]: !prev[blockId] }));
  };

  const handleBlockDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    const oldIndex = safeBlocks.findIndex((block) => block.id === active.id);
    const newIndex = safeBlocks.findIndex((block) => block.id === over.id);
    if (oldIndex < 0 || newIndex < 0) return;
    setBlocks(arrayMove(safeBlocks, oldIndex, newIndex));
  };

  const getCommentsByBlock = (blockId, index) => comments?.[blockId] || comments?.[index] || [];
  const getSuggestionsByBlock = (blockId, index) => suggestions?.[blockId] || suggestions?.[index] || [];
  const reviewStats = useMemo(() => {
    const allComments = Object.values(comments || {}).flat();
    const allSuggestions = Object.values(suggestions || {}).flat();
    return {
      openComments: allComments.filter((comment) => !comment?.resolved).length,
      resolvedComments: allComments.filter((comment) => comment?.resolved).length,
      pendingSuggestions: allSuggestions.filter((suggestion) => (suggestion?.status || "pending") === "pending").length,
      acceptedSuggestions: allSuggestions.filter((suggestion) => suggestion?.status === "accepted").length,
      rejectedSuggestions: allSuggestions.filter((suggestion) => suggestion?.status === "rejected").length,
    };
  }, [comments, suggestions]);

  return (
    <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.24em] text-slate-500">Structured Editor</p>
          <h4 className="text-xl font-black text-slate-950">Blocks</h4>
          <p className="mt-1 text-sm text-slate-600">
            Compose the story with reusable blocks. Drag with the handle, preview each block, and attach image metadata.
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600">
          {safeBlocks.length} block(s)
        </div>
      </div>

      <div className="mb-4 grid gap-2 md:grid-cols-5">
        <div className="rounded-2xl border border-amber-100 bg-amber-50 p-3">
          <span className="block text-[10px] font-black uppercase tracking-widest text-amber-700">Open Comments</span>
          <strong className="text-xl text-amber-900">{reviewStats.openComments}</strong>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-3">
          <span className="block text-[10px] font-black uppercase tracking-widest text-emerald-700">Resolved</span>
          <strong className="text-xl text-emerald-900">{reviewStats.resolvedComments}</strong>
        </div>
        <div className="rounded-2xl border border-sky-100 bg-sky-50 p-3">
          <span className="block text-[10px] font-black uppercase tracking-widest text-sky-700">Pending Suggestions</span>
          <strong className="text-xl text-sky-900">{reviewStats.pendingSuggestions}</strong>
        </div>
        <div className="rounded-2xl border border-emerald-100 bg-white p-3">
          <span className="block text-[10px] font-black uppercase tracking-widest text-emerald-700">Accepted</span>
          <strong className="text-xl text-emerald-900">{reviewStats.acceptedSuggestions}</strong>
        </div>
        <div className="rounded-2xl border border-rose-100 bg-white p-3">
          <span className="block text-[10px] font-black uppercase tracking-widest text-rose-700">Rejected</span>
          <strong className="text-xl text-rose-900">{reviewStats.rejectedSuggestions}</strong>
        </div>
      </div>

      <div className="mb-4 grid gap-4 xl:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
        <div className="rounded-2xl border border-slate-200 bg-white p-3">
          <p className="mb-3 text-xs font-black uppercase tracking-[0.2em] text-slate-500">Insert Blocks</p>
          <div className="grid gap-3">
            {blockGroups.map((group) => (
              <div key={group.label} className="rounded-xl border border-slate-100 bg-slate-50 p-2">
                <p className="mb-2 text-[11px] font-black uppercase tracking-widest text-slate-500">{group.label}</p>
                <div className="grid grid-cols-2 gap-1">
                  {group.types.map((type) => {
                    const option = blockTypeOptions.find((item) => item.type === type);
                    if (!option) return null;
                    return (
                      <button
                        key={option.type}
                        type="button"
                        onClick={() => addBlock(option.type)}
                        className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-left text-xs font-bold text-slate-700 hover:border-slate-400"
                      >
                        + {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-3">
          <p className="mb-3 text-xs font-black uppercase tracking-[0.2em] text-slate-500">Block Templates</p>
          <div className="grid gap-2">
            {blockTemplates.map((template) => (
              <button
                key={template.id}
                type="button"
                onClick={() => addTemplate(template)}
                className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-left hover:border-slate-400 hover:bg-white"
              >
                <span className="block text-sm font-black text-slate-950">{template.label}</span>
                <span className="mt-1 block text-xs text-slate-500">{template.help}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <DndContext collisionDetection={closestCenter} onDragEnd={handleBlockDragEnd}>
        <SortableContext items={safeBlocks.map((block) => block.id)} strategy={verticalListSortingStrategy}>
          <div className="flex flex-col gap-4">
            {safeBlocks.map((block, index) => {
              const collapsed = collapsedBlocks[block.id];
              const previewOpen = previewBlocks[block.id];
              const usersInBlock = activeUsers?.[block.id] || [];
              const blockComments = getCommentsByBlock(block.id, index);
              const blockSuggestions = getSuggestionsByBlock(block.id, index);
              const openCommentCount = blockComments.filter((comment) => !comment?.resolved).length;
              const pendingSuggestionCount = blockSuggestions.filter((suggestion) => (suggestion?.status || "pending") === "pending").length;
              const grammarSuggestion = grammarSuggestionsByBlock?.[block.id] || null;
              const blockAiActions = [
                ["rewrite", "Rewrite"],
                ["summarize", "Summarize"],
                ["grammar", "Grammar"],
                ["headline", "Headline"],
                ["bullets", "Bullets"],
              ].filter(([action]) => enabledAiActions.includes(action));

              return (
                <SortableItem key={block.id} id={block.id}>
                  <section
                    className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
                    onFocusCapture={() => onBlockFocus?.(block.id, stripHtml(block.content || "").length)}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-white p-4">
                      <div className="flex min-w-0 items-center gap-3">
                        <SortableDragHandle className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-black text-slate-500 hover:bg-slate-100">
                          Drag
                        </SortableDragHandle>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <strong className="rounded-full bg-slate-950 px-3 py-1 text-xs font-black uppercase tracking-widest text-white">
                              {block.type.toUpperCase()}
                            </strong>
                            <span className="text-xs font-semibold text-slate-500">#{index + 1}</span>
                            {(openCommentCount > 0 || pendingSuggestionCount > 0) && (
                              <span className="rounded-full bg-amber-100 px-2 py-1 text-[10px] font-black uppercase text-amber-700">
                                Review needed
                              </span>
                            )}
                            {usersInBlock.length > 0 && (
                              <span className="rounded-full bg-emerald-100 px-2 py-1 text-[10px] font-black uppercase text-emerald-700">
                                {usersInBlock.length} collaborator{usersInBlock.length > 1 ? "s" : ""} active
                              </span>
                            )}
                          </div>
                          <p className="mt-1 max-w-xl truncate text-sm text-slate-500">
                            {stripHtml(block.content) || "No text content yet"}
                          </p>
                          {usersInBlock.length > 0 && (
                            <div className="mt-1 flex flex-wrap gap-1">
                            {usersInBlock.map((user) => (
                                <span
                                  key={`${block.id}-${user.userId}`}
                                  className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-1 text-[10px] font-bold text-slate-700"
                                >
                                  <span className="h-2 w-2 rounded-full" style={{ background: user.color || "#111827" }} />
                                  {user.name || "User"}
                                  {Number.isFinite(Number(user.cursorPosition)) && (
                                    <span className="text-slate-400">@{Number(user.cursorPosition)}</span>
                                  )}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={block.type}
                          onChange={(e) => replaceBlock(index, { type: e.target.value })}
                          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700 outline-none focus:border-slate-500"
                        >
                          {blockTypeOptions.map((option) => (
                            <option key={option.type} value={option.type}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                        <button type="button" onClick={() => moveBlock(index, -1)} disabled={index === 0} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-40">
                          Up
                        </button>
                        <button type="button" onClick={() => moveBlock(index, 1)} disabled={index === safeBlocks.length - 1} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600 disabled:opacity-40">
                          Down
                        </button>
                        <button type="button" onClick={() => togglePreview(block.id)} className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700">
                          {previewOpen ? "Hide Preview" : "Preview"}
                        </button>
                        <button type="button" onClick={() => duplicateBlock(index)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600">
                          Duplicate
                        </button>
                        <button type="button" onClick={() => toggleCollapse(block.id)} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-600">
                          {collapsed ? "Expand" : "Collapse"}
                        </button>
                        <button type="button" onClick={() => removeBlock(index)} className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                          Remove
                        </button>
                      </div>
                    </div>

                    {!collapsed && (
                      <div className="grid gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_340px]">
                        <div className="space-y-4">
                          <div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-3">
                            <p className="mb-2 text-xs font-black uppercase tracking-widest text-indigo-700">Block AI Actions</p>
                            <div className="flex flex-wrap gap-2">
                              {blockAiActions.map(([action, label]) => (
                                <button
                                  key={`${block.id}-${action}`}
                                  type="button"
                                  onClick={() => onBlockAiAction?.(action, block)}
                                  disabled={!onBlockAiAction || aiLoadingBlockId === `${block.id}:${action}`}
                                  className="rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-bold text-indigo-700 disabled:opacity-50"
                                >
                                  {aiLoadingBlockId === `${block.id}:${action}` ? "Working..." : label}
                                </button>
                              ))}
                            </div>
                            {grammarSuggestion?.suggestions?.length > 0 && (
                              <div className="mt-3 rounded-xl border border-amber-200 bg-white p-3">
                                <p className="mb-1 text-xs font-black uppercase tracking-widest text-amber-700">Grammar Suggestions</p>
                                <ul className="m-0 list-disc pl-4 text-xs text-slate-700">
                                  {grammarSuggestion.suggestions.map((item, suggestionIndex) => (
                                    <li key={`${block.id}-grammar-${suggestionIndex}`}>{item}</li>
                                  ))}
                                </ul>
                                {grammarSuggestion.correctedText && (
                                  <p className="mt-2 text-xs text-slate-600">{grammarSuggestion.correctedText}</p>
                                )}
                                <div className="mt-2 flex flex-wrap gap-2">
                                  <button
                                    type="button"
                                    onClick={() => onApplyGrammarSuggestion?.(block.id)}
                                    className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700"
                                  >
                                    Apply
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onDismissGrammarSuggestion?.(block.id)}
                                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-bold text-slate-700"
                                  >
                                    Dismiss
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>

                          {textBlockTypes.includes(block.type) && (
                            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                              <label className="mb-2 block text-xs font-black uppercase tracking-widest text-slate-500">
                                {block.type === "heading" ? "Heading text" : "Block content"}
                              </label>
                              {block.type === "heading" ? (
                                <BanglaField
                                  as="input"
                                  value={stripHtml(block.content)}
                                  placeholder="Write a section heading"
                                  onChange={(e) => replaceBlock(index, { content: e.target.value })}
                                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-lg font-black text-slate-950 outline-none focus:border-slate-500"
                                />
                              ) : (
                                <Suspense fallback={<div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">Loading rich text tools...</div>}>
                                  <JoditEditor
                                    value={block.content}
                                    onBlur={(value) => replaceBlock(index, { content: value })}
                                    config={joditConfig}
                                  />
                                </Suspense>
                              )}
                            </div>
                          )}

                          {mediaBlockTypes.includes(block.type) && (
                            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                              <label className="mb-2 block text-xs font-black uppercase tracking-widest text-slate-500">
                                {block.type} URL
                              </label>
                              <input
                                placeholder={`Paste ${block.type} URL`}
                                value={block.content}
                                onChange={(e) => replaceBlock(index, { content: e.target.value })}
                                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-slate-500"
                              />
                            </div>
                          )}

                          {structuredBlockTypes.includes(block.type) && (
                            <>
                              {block.type === "code" && <CodeBlockEditor value={block.content} onChange={(content) => replaceBlock(index, { content })} />}
                              {block.type === "table" && <TableBlockEditor value={block.content} onChange={(content) => replaceBlock(index, { content })} />}
                              {block.type === "embed" && <EmbedBlockEditor value={block.content} onChange={(content) => replaceBlock(index, { content })} />}
                              {block.type === "checklist" && <ChecklistBlockEditor value={block.content} onChange={(content) => replaceBlock(index, { content })} />}
                            </>
                          )}

                          {block.type === "divider" && (
                            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm font-semibold text-slate-500">
                              Divider block: no content required.
                            </div>
                          )}

                          {block.type !== "divider" && block.type !== "gallery" && (
                            <InlineImages
                              images={block.inlineImages}
                              setImages={(inlineImages) => replaceBlock(index, { inlineImages })}
                            />
                          )}

                          {(block.type === "gallery" || block.type !== "divider") && (
                            <MultiImageUploader
                              images={block.multiImages}
                              setImages={(multiImages) => replaceBlock(index, { multiImages })}
                              label={block.type === "gallery" ? "Gallery Block Images" : "Attached Gallery Images"}
                            />
                          )}

                          {!!mediaLibraryAssets.length && block.type !== "divider" && (
                            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                              <p className="mb-2 text-xs font-black uppercase tracking-widest text-slate-500">Media Library Quick Insert</p>
                              <div className="grid gap-2 sm:grid-cols-2">
                                {mediaLibraryAssets.slice(0, 6).map((asset) => (
                                  <div key={`${block.id}-${asset._id}`} className="rounded-xl border border-slate-200 bg-white p-2">
                                    <img src={asset.url} alt={asset.alt || ""} className="h-20 w-full rounded-lg object-cover" />
                                    <p className="mt-1 truncate text-xs font-semibold text-slate-700">{asset.alt || asset.caption || "Untitled image"}</p>
                                    <div className="mt-2 flex flex-wrap gap-1">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          replaceBlock(index, {
                                            inlineImages: [...(block.inlineImages || []), { ...asset, id: crypto.randomUUID(), role: "inline" }],
                                          })
                                        }
                                        className="rounded border border-slate-200 px-2 py-1 text-[10px] font-bold"
                                      >
                                        Inline
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          replaceBlock(index, {
                                            multiImages: [...(block.multiImages || []), { ...asset, id: crypto.randomUUID(), role: "gallery" }],
                                          })
                                        }
                                        className="rounded border border-slate-200 px-2 py-1 text-[10px] font-bold"
                                      >
                                        Gallery
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          <CommentThread
                            comments={blockComments}
                            onAdd={(comment) => addComment?.(block.id, comment)}
                            onResolve={(commentIndex, resolved) => resolveComment?.(block.id, commentIndex, resolved)}
                            availableAssignees={availableAssignees}
                            onNotify={onNotify}
                          />

                          <SuggestionThread
                            suggestions={blockSuggestions}
                            onAdd={(suggestion) => addSuggestion?.(block.id, suggestion)}
                            onUpdateStatus={(suggestionIndex, status) => updateSuggestionStatus?.(block.id, suggestionIndex, status)}
                            availableAssignees={availableAssignees}
                            onNotify={onNotify}
                          />
                        </div>

                        <div className="space-y-4">
                          <BlockPreview block={block} />
                          {previewOpen && (
                            <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-800">
                              This preview uses the same block-to-HTML renderer used by the report preview.
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {usersInBlock.map((user) => (
                      <div
                        key={user.userId}
                        title={user.name}
                        className="absolute right-4 top-4 h-3 w-3 rounded-full ring-2 ring-white"
                        style={{ background: user.color || "#111827" }}
                      />
                    ))}
                  </section>
                </SortableItem>
              );
            })}
          </div>
        </SortableContext>
      </DndContext>

      {!safeBlocks.length && (
        <div className="mt-4 rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="text-sm font-semibold text-slate-600">No blocks yet. Add a paragraph, heading, image, or fact box to start.</p>
        </div>
      )}
    </div>
  );
}
