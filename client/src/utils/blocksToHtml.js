const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const alignmentStyle = (alignment = "center") => {
  if (alignment === "left") return "max-width:48%;float:left;margin:0 1.25rem 1rem 0;";
  if (alignment === "right") return "max-width:48%;float:right;margin:0 0 1rem 1.25rem;";
  if (alignment === "full") return "width:100%;margin:1.5rem 0;";
  return "max-width:760px;margin:1.5rem auto;";
};

const imageTransformStyle = (img = {}) => {
  const cropX = Number(img.cropX) || 50;
  const cropY = Number(img.cropY) || 50;
  const zoom = Math.max(Number(img.zoom) || 100, 10);
  const rotate = Number(img.rotate) || 0;
  const displayWidth = Number(img.displayWidth) || 760;
  const aspectRatio = img.aspectRatio && img.aspectRatio !== "auto" ? `aspect-ratio:${escapeHtml(img.aspectRatio)};` : "";
  return `${aspectRatio}max-width:${displayWidth}px;object-fit:cover;object-position:${cropX}% ${cropY}%;transform:scale(${zoom / 100}) rotate(${rotate}deg);transform-origin:center;`;
};

const renderImages = (images = []) =>
  (images || [])
    .filter((img) => img?.url)
    .map((img) => {
      const alt = escapeHtml(img.alt || "");
      const caption = img.caption ? `<figcaption>${escapeHtml(img.caption)}</figcaption>` : "";
      const source = img.sourceUrl ? ` <a href="${escapeHtml(img.sourceUrl)}" rel="nofollow noreferrer">Source</a>` : "";
      const license = img.license ? ` <span>${escapeHtml(img.license)}</span>` : "";
      const credit = img.credit || img.sourceUrl || img.license ? `<small>Credit: ${escapeHtml(img.credit || "Uncredited")}${source}${license}</small>` : "";
      return `<figure style="${alignmentStyle(img.alignment)};overflow:hidden;"><img src="${img.url}" alt="${alt}" style="${imageTransformStyle(img)}" />${caption}${credit}</figure>`;
    })
    .join("");

const normalizeType = (type) => {
  if (!type || type === "text") return "paragraph";
  return type;
};

const safeJsonParse = (value, fallback) => {
  try {
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

const youtubeEmbedUrl = (url = "") => {
  const match = String(url).match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([^&?/]+)/);
  return match ? `https://www.youtube.com/embed/${escapeHtml(match[1])}` : "";
};

const renderCode = (content) => {
  const data = safeJsonParse(content, { language: "text", code: content || "" });
  const highlighted = escapeHtml(data.code || "")
    .replace(/\b(const|let|var|function|return|if|else|for|while|import|from|export|async|await|class|new|try|catch|throw)\b/g, "<span class=\"code-keyword\">$1</span>")
    .replace(/(&quot;.*?&quot;|&#39;.*?&#39;|`.*?`)/g, "<span class=\"code-string\">$1</span>")
    .replace(/\b(\d+(?:\.\d+)?)\b/g, "<span class=\"code-number\">$1</span>");
  return `<pre class="story-code-block" data-language="${escapeHtml(data.language || "text")}"><code class="language-${escapeHtml(data.language || "text")}">${highlighted}</code></pre>`;
};

const renderTable = (content) => {
  const data = safeJsonParse(content, { rows: [], borderStyle: "solid" });
  const rows = Array.isArray(data.rows) ? data.rows : [];
  const colWidths = Array.isArray(data.colWidths) ? data.colWidths : [];
  const rowHeights = Array.isArray(data.rowHeights) ? data.rowHeights : [];
  const borderClass = `story-table-${escapeHtml(data.borderStyle || "solid")}`;
  const borderWidth = Math.max(Number(data.borderWidth) || 1, 0);
  const borderColor = escapeHtml(data.borderColor || "#cbd5e1");
  const colgroup = colWidths.length
    ? `<colgroup>${colWidths.map((width) => `<col style="width:${Number(width) || 220}px" />`).join("")}</colgroup>`
    : "";
  const body = rows
    .map((row, rowIndex) => {
      const cells = (row || [])
        .map((cell) => {
          const normalized =
            typeof cell === "object" && cell !== null
              ? { text: cell.text || "", colspan: Number(cell.colspan) || 1 }
              : { text: String(cell || ""), colspan: 1 };
          const colspanAttr = normalized.colspan > 1 ? ` colspan="${normalized.colspan}"` : "";
          const cellStyle = `border-width:${borderWidth}px;border-color:${borderColor};`;
          return `<td${colspanAttr} style="${cellStyle}">${escapeHtml(normalized.text)}</td>`;
        })
        .join("");
      const rowStyle = rowHeights[rowIndex] ? ` style="height:${Number(rowHeights[rowIndex]) || 44}px"` : "";
      return `<tr${rowStyle}>${cells}</tr>`;
    })
    .join("");
  return `<div class="story-table-wrap"><table class="story-table ${borderClass}">${colgroup}<tbody>${body}</tbody></table></div>`;
};

const renderChecklist = (content) => {
  const data = safeJsonParse(content, { items: [] });
  return `<ul class="story-checklist">${(data.items || [])
    .map((item) => `<li><input type="checkbox" disabled ${item.checked ? "checked" : ""} /> <span>${escapeHtml(item.text || "")}</span></li>`)
    .join("")}</ul>`;
};

const renderEmbed = (content) => {
  const data = safeJsonParse(content, { url: content || "", provider: "auto", title: "Embedded content" });
  const url = data.url || "";
  const provider = data.provider === "auto" && youtubeEmbedUrl(url) ? "youtube" : data.provider;
  if (provider === "youtube") {
    const embedUrl = youtubeEmbedUrl(url) || url;
    return `<div class="story-embed"><iframe src="${escapeHtml(embedUrl)}" title="${escapeHtml(data.title || "YouTube embed")}" allowfullscreen loading="lazy"></iframe></div>`;
  }
  if (provider === "twitter") {
    return `<blockquote class="twitter-tweet"><a href="${escapeHtml(url)}">${escapeHtml(data.title || url)}</a></blockquote>`;
  }
  if (provider === "audio") {
    return `<audio controls src="${escapeHtml(url)}"></audio>`;
  }
  return `<div class="story-embed"><iframe src="${escapeHtml(url)}" title="${escapeHtml(data.title || "Embedded content")}" loading="lazy"></iframe></div>`;
};

export const blocksToHtml = (blocks = []) =>
  (blocks || [])
    .map((block) => {
      const type = normalizeType(block.type);
      const content = block.content || "";
      const inline = renderImages(block.inlineImages);
      const gallery = renderImages(block.multiImages);

      switch (type) {
        case "heading":
          return `<h2>${content}</h2>${inline}${gallery}`;
        case "paragraph":
          return `<p>${content}</p>${inline}${gallery}`;
        case "quote":
          return `<blockquote>${content}</blockquote>${inline}${gallery}`;
        case "callout":
          return `<aside class="story-callout"><strong>Editor note</strong><div>${content}</div></aside>${inline}${gallery}`;
        case "factBox":
          return `<aside class="story-fact-box"><strong>Key facts</strong><div>${content}</div></aside>${inline}${gallery}`;
        case "relatedStory":
          return `<aside class="story-related"><strong>Related story</strong><div>${content}</div></aside>${inline}${gallery}`;
        case "divider":
          return `<hr />${inline}${gallery}`;
        case "gallery":
          return `${gallery || inline}`;
        case "code":
          return `${renderCode(content)}${inline}${gallery}`;
        case "table":
          return `${renderTable(content)}${inline}${gallery}`;
        case "checklist":
          return `${renderChecklist(content)}${inline}${gallery}`;
        case "embed":
          return `${renderEmbed(content)}${inline}${gallery}`;
        case "image":
          return `${content ? `<figure><img src="${content}" alt="" /></figure>` : ""}${inline}${gallery}`;
        case "video":
          return `${content ? `<iframe src="${content}" allowfullscreen></iframe>` : ""}${inline}${gallery}`;
        case "audio":
          return `${content ? `<audio controls src="${content}"></audio>` : ""}${inline}${gallery}`;
        default:
          return `${content}${inline}${gallery}`;
      }
    })
    .join("");
