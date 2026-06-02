export const NAV_PREVIEW_SESSION_KEY = "cms.preview.navigation";
export const HOME_PREVIEW_SESSION_KEY = "cms.preview.home";

const idOf = (value) => value?._id || value || "";

const findById = (items = [], id) => items.find((item) => idOf(item) === idOf(id)) || id || null;

const sortByOrder = (items = []) =>
  [...items].sort((a, b) => Number(a.order || 0) - Number(b.order || 0));

const normalizeNavItem = (item = {}, refs = {}) => ({
  ...item,
  category: item.category ? findById(refs.categories, item.category) : null,
  subCategory: item.subCategory ? findById(refs.subCategories, item.subCategory) : null,
  tag: item.tag ? findById(refs.tags, item.tag) : null,
  visible: item.visible !== false,
  children: sortByOrder(item.children || []).map((child) => normalizeNavItem(child, refs)),
});

export const normalizeNavigationPreviewConfig = (config = {}, refs = {}) => ({
  ...config,
  name: config.name || "Header Navigation",
  location: config.location || "header",
  status: config.status || "draft",
  isActive: Boolean(config.isActive),
  settings: config.settings || {},
  items: sortByOrder(config.items || []).map((item) => normalizeNavItem(item, refs)),
});

const normalizeManualItem = (item = {}, refs = {}) => {
  const source = item.refType === "News" ? refs.news : refs.reports;
  return {
    ...item,
    refId: findById(source, item.refId),
  };
};

const normalizeHomeSection = (section = {}, refs = {}) => ({
  ...section,
  category: section.category ? findById(refs.categories, section.category) : null,
  subCategory: section.subCategory ? findById(refs.subCategories, section.subCategory) : null,
  tag: section.tag ? findById(refs.tags, section.tag) : null,
  isActive: section.isActive !== false,
  items: sortByOrder(section.items || []).map((item) => normalizeManualItem(item, refs)),
});

export const normalizeHomePreviewConfig = (config = {}, refs = {}) => ({
  ...config,
  name: config.name || "Homepage",
  status: config.status || "draft",
  theme: config.theme || "magazine",
  seo: config.seo || {},
  globalSettings: config.globalSettings || {},
  sections: sortByOrder(config.sections || []).map((section) => normalizeHomeSection(section, refs)),
});

export const snapshotPreviewPayload = (payload) => JSON.stringify(payload);

export const writePreviewSession = (key, payload) => {
  sessionStorage.setItem(
    key,
    JSON.stringify({
      ...payload,
      savedAt: new Date().toISOString(),
    })
  );
};

export const readPreviewSession = (key, id) => {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (id && parsed.id && parsed.id !== id) return null;
    return parsed;
  } catch {
    return null;
  }
};

const labelOf = (item = {}) => item.label || item.title || item.key || item._id || "Untitled";

const itemKey = (item = {}, index = 0) =>
  item._id || item.key || item.url || item.pageKey || item.label || `item-${index}`;

const summarizeCollectionChanges = (liveItems = [], draftItems = [], typeLabel = "item") => {
  const liveMap = new Map(liveItems.map((item, index) => [itemKey(item, index), { ...item, index }]));
  const draftMap = new Map(draftItems.map((item, index) => [itemKey(item, index), { ...item, index }]));
  const changes = [];

  for (const [key, item] of draftMap.entries()) {
    const live = liveMap.get(key);
    if (!live) {
      changes.push({ tone: "added", text: `Added ${typeLabel}: ${labelOf(item)}` });
      continue;
    }

    if (labelOf(live) !== labelOf(item)) {
      changes.push({ tone: "changed", text: `Renamed ${typeLabel}: ${labelOf(live)} to ${labelOf(item)}` });
    }
    if (Number(live.order || live.index || 0) !== Number(item.order || item.index || 0)) {
      changes.push({ tone: "changed", text: `Changed order for ${labelOf(item)}` });
    }
    if (live.visible !== item.visible || live.isActive !== item.isActive) {
      changes.push({ tone: "changed", text: `Changed visibility for ${labelOf(item)}` });
    }
    if (live.type !== item.type || live.sectionType !== item.sectionType || live.layout !== item.layout) {
      changes.push({ tone: "changed", text: `Changed type/layout for ${labelOf(item)}` });
    }
  }

  for (const [key, item] of liveMap.entries()) {
    if (!draftMap.has(key)) {
      changes.push({ tone: "removed", text: `Removed ${typeLabel}: ${labelOf(item)}` });
    }
  }

  return changes;
};

export const summarizeNavigationChanges = (liveConfig, draftConfig) =>
  summarizeCollectionChanges(liveConfig?.items || [], draftConfig?.items || [], "nav item");

export const summarizeHomeChanges = (liveConfig, draftConfig) =>
  summarizeCollectionChanges(liveConfig?.sections || [], draftConfig?.sections || [], "section");

export const previewDeviceModes = {
  desktop: { label: "Desktop", widthClass: "max-w-full" },
  tablet: { label: "Tablet", widthClass: "max-w-3xl" },
  mobile: { label: "Mobile", widthClass: "max-w-sm" },
};
