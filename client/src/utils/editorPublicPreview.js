const PREVIEW_PREFIX = "editorPublicPreview";

export const getEditorPublicPreviewKey = (type = "report") => `${PREVIEW_PREFIX}:${type}`;

export const writeEditorPublicPreview = ({ type = "report", article = {} }) => {
  const payload = {
    type,
    article,
    savedAt: new Date().toISOString(),
  };

  localStorage.setItem(getEditorPublicPreviewKey(type), JSON.stringify(payload));
  return payload;
};

export const readEditorPublicPreview = (type = "report") => {
  try {
    const raw = localStorage.getItem(getEditorPublicPreviewKey(type));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.article ? parsed : null;
  } catch {
    return null;
  }
};

export const clearEditorPublicPreview = (type = "report") => {
  localStorage.removeItem(getEditorPublicPreviewKey(type));
};
