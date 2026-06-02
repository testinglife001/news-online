import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import io from "socket.io-client";
import axios from "axios";
import jwtDecode from "jwt-decode";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

import CollaborativeCursor from "../../../components/editor/CollaborativeCursor";
import ImageUploader from "../../../components/media/ImageUploader";
import ImageInsertionModal from "../../../components/media/ImageInsertionModal";
import InlineImages from "../../../components/media/InlineImages";
import MultiImageUploader from "../../../components/media/MultiImageUploader";
import MediaPickerModal from "../../../components/media/MediaPickerModal";
import TagSelector from "../../../components/tags/TagSelector";
import { blocksToHtml } from "../../../utils/blocksToHtml";
import { writeEditorPublicPreview } from "../../../utils/editorPublicPreview";
import {
  buildReportEditorPayload,
  hydrateReportEditorDraftPayload,
  migrateReportEditorData,
  normalizeBlocks,
  validateReportEditorPayload,
  toBlockMap,
  sanitizeSlug,
} from "../../../utils/reportEditorSchema";
import { base_url } from "../../../config/config";
import useFormValidation from "../../../hooks/useFormValidation";
import "./ReportForm.css";

const BlockEditor = lazy(() => import("../../../components/editor/BlockEditor"));
const RichTextEditor = lazy(() => import("../../../components/editor/RichTextEditor"));
import BanglaField from "../../../components/editor/BanglaField";

const presenceToActiveUsersMap = (presence = []) =>
  (presence || []).reduce((acc, user) => {
    if (!user?.blockId) return acc;
    if (!acc[user.blockId]) acc[user.blockId] = [];
    acc[user.blockId].push({
      userId: user.userId,
      name: user.name || "User",
      color: user.color || "#111827",
      cursorPosition: user.cursorPosition || 0,
    });
    return acc;
  }, {});

const getCurrentRole = () => {
  const token = localStorage.getItem("newsToken");
  if (!token) return "guest";
  try {
    return jwtDecode(token)?.role || "guest";
  } catch {
    return "guest";
  }
};

const getSocketBadgeClass = (status) => {
  if (status === "connected") return "health-badge health-badge-green";
  if (status === "connecting") return "health-badge health-badge-yellow";
  if (status === "disabled") return "health-badge health-badge-neutral";
  return "health-badge health-badge-red";
};

const getUploadBadgeClass = (status) => {
  if (status === "reachable") return "health-badge health-badge-green";
  if (status === "checking") return "health-badge health-badge-yellow";
  return "health-badge health-badge-red";
};

const getModeBadgeClass = (mode) => {
  if (mode === "jodit" || mode === "editorjs") return "health-badge health-badge-green";
  return "health-badge health-badge-yellow";
};

const getAutosaveBadgeClass = (status) => {
  if (status === "saved") return "health-badge health-badge-green";
  if (status === "saving" || status === "scheduled" || status === "available") return "health-badge health-badge-yellow";
  if (status === "failed") return "health-badge health-badge-red";
  return "health-badge health-badge-neutral";
};

const AUTOSAVE_DELAY_MS = 2000;
const PUBLISHING_STATUSES = ["approved", "published"];
const PUBLICATION_GATE_STATUSES = ["approved", "published"];
const SEO_READY_SCORE = 60;

const serializeEditorPayload = (payload) =>
  JSON.stringify(payload, (_key, value) => {
    if (value instanceof Date) return value.toISOString();
    return value;
  });

const formatSavedAt = (value) => {
  if (!value) return "Not saved yet";
  return new Date(value).toLocaleString();
};

const stripHtml = (value = "") => String(value).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const makeSlug = sanitizeSlug;

const countOccurrences = (haystack = "", needle = "") => {
  const cleanNeedle = needle.trim().toLowerCase();
  if (!cleanNeedle) return 0;
  const escaped = cleanNeedle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (haystack.toLowerCase().match(new RegExp(escaped, "g")) || []).length;
};

const analyzeSeo = ({ form, payload, heroImage }) => {
  const title = form.seoTitle || form.title || "";
  const description = form.seoDesc || form.summary || "";
  const focusKeyword = form.seoFocusKeyword || "";
  const contentText = stripHtml(`${payload.body || ""} ${form.summary || ""}`);
  const slug = makeSlug(form.slug || form.title);
  const checks = [];
  let score = 0;

  const addCheck = (label, passed, help, points) => {
    if (passed) score += points;
    checks.push({ label, passed, help, points });
  };

  addCheck("SEO title length", title.length >= 45 && title.length <= 65, "Aim for 45-65 characters.", 15);
  addCheck("Meta description length", description.length >= 120 && description.length <= 160, "Aim for 120-160 characters.", 15);
  addCheck("Focus keyword set", Boolean(focusKeyword.trim()), "Add a primary search phrase.", 10);
  addCheck("Keyword in title", !!focusKeyword && title.toLowerCase().includes(focusKeyword.toLowerCase()), "Use the focus keyword in the title.", 10);
  addCheck("Keyword in description", !!focusKeyword && description.toLowerCase().includes(focusKeyword.toLowerCase()), "Use the focus keyword in the meta description.", 10);
  addCheck("Keyword in body", !!focusKeyword && countOccurrences(contentText, focusKeyword) > 0, "Mention the focus keyword naturally in content.", 10);
  addCheck("Readable slug", slug.length >= 8 && slug.length <= 75, "Keep slug descriptive and concise.", 10);
  addCheck("Summary available", Boolean(form.summary?.trim()), "Summary supports previews and snippets.", 10);
  addCheck("Hero image alt text", !heroImage?.url || Boolean(heroImage?.alt?.trim()), "Add alt text for the hero image.", 10);
  addCheck("Schema metadata", Boolean(form.seoSchemaType && (form.seoAuthorName || form.seoPublisherName)), "Set schema type and author/publisher.", 10);

  return {
    score: Math.min(100, score),
    checks,
    slug,
    title,
    description,
    focusKeyword,
    keywordCount: countOccurrences(contentText, focusKeyword),
  };
};

const groupValidationErrors = (errors = {}) =>
  Object.entries(errors).reduce((groups, [field, message]) => {
    const group =
      field === "content"
        ? "Content"
        : field === "status"
          ? "Publishing"
          : field === "quality"
            ? "Quality Gate"
          : field === "heroImage"
            ? "Media"
            : "Required Fields";

    return {
      ...groups,
      [group]: [...(groups[group] || []), { field, message }],
    };
  }, {});

const getFieldSelector = (field) => {
  const selectors = {
    title: ".report-editor input[placeholder='Title']",
    summary: ".report-editor textarea[placeholder='Summary']",
    category: ".report-editor select",
    status: ".report-editor select",
    content: ".block-editor-container",
    media: ".media-asset-card",
  };
  return selectors[field] || ".report-editor";
};

const getReviewStats = (commentsByBlock = {}, suggestionsByBlock = {}) => {
  const comments = Object.values(commentsByBlock || {}).flat();
  const suggestions = Object.values(suggestionsByBlock || {}).flat();
  return {
    totalComments: comments.length,
    openComments: comments.filter((comment) => !comment?.resolved).length,
    resolvedComments: comments.filter((comment) => comment?.resolved).length,
    totalSuggestions: suggestions.length,
    pendingSuggestions: suggestions.filter((suggestion) => (suggestion?.status || "pending") === "pending").length,
    acceptedSuggestions: suggestions.filter((suggestion) => suggestion?.status === "accepted").length,
    rejectedSuggestions: suggestions.filter((suggestion) => suggestion?.status === "rejected").length,
  };
};

const getEmptyBlocks = (blocks = []) =>
  (blocks || []).filter((block) => {
    const content = stripHtml(block.content || "");
    const hasMedia = block.inlineImages?.length || block.multiImages?.length;
    return !["divider", "table", "checklist"].includes(block.type) && !content && !hasMedia;
  });

const getBlockDiffStats = (left = {}, right = {}) => {
  const leftText = stripHtml(left.content || "");
  const rightText = stripHtml(right.content || "");
  const leftWords = leftText ? leftText.split(/\s+/).filter(Boolean).length : 0;
  const rightWords = rightText ? rightText.split(/\s+/).filter(Boolean).length : 0;
  return {
    leftWords,
    rightWords,
    wordDelta: rightWords - leftWords,
    typeChanged: (left.type || "paragraph") !== (right.type || "paragraph"),
  };
};

const getWordDiff = (left = "", right = "") => {
  const leftWords = stripHtml(left).split(/\s+/).filter(Boolean);
  const rightWords = stripHtml(right).split(/\s+/).filter(Boolean);
  const max = Math.max(leftWords.length, rightWords.length);
  const local = [];
  const incoming = [];

  for (let index = 0; index < max; index += 1) {
    const leftWord = leftWords[index] || "";
    const rightWord = rightWords[index] || "";
    if (leftWord === rightWord) {
      if (leftWord) local.push({ word: leftWord, type: "same" });
      if (rightWord) incoming.push({ word: rightWord, type: "same" });
    } else {
      if (leftWord) local.push({ word: leftWord, type: "removed" });
      if (rightWord) incoming.push({ word: rightWord, type: "added" });
    }
  }

  return { local, incoming };
};

function WordDiffText({ parts = [] }) {
  return (
    <p className="m-0 text-xs leading-6 text-slate-700">
      {parts.map((part, index) => (
        <span
          key={`${part.word}-${index}`}
          className={
            part.type === "added"
              ? "rounded bg-emerald-100 px-1 text-emerald-800"
              : part.type === "removed"
                ? "rounded bg-rose-100 px-1 text-rose-800 line-through"
                : ""
          }
        >
          {part.word}{" "}
        </span>
      ))}
    </p>
  );
}

const collectMediaAssets = ({ heroImage, inlineImages, multiImages, blocks }) => {
  const assets = [];
  const pushAsset = (image, role, location) => {
    if (!image?.url) return;
    assets.push({
      ...image,
      role: image.role || role,
      location,
    });
  };

  pushAsset(heroImage, "hero", "Hero image");
  (inlineImages || []).forEach((image, index) => pushAsset(image, image.role || "inline", `Inline image ${index + 1}`));
  (multiImages || []).forEach((image, index) => pushAsset(image, image.role || "gallery", `Gallery image ${index + 1}`));
  (blocks || []).forEach((block, blockIndex) => {
    (block.inlineImages || []).forEach((image, imageIndex) =>
      pushAsset(image, image.role || "inline", `Block ${blockIndex + 1} inline ${imageIndex + 1}`)
    );
    (block.multiImages || []).forEach((image, imageIndex) =>
      pushAsset(image, image.role || "gallery", `Block ${blockIndex + 1} gallery ${imageIndex + 1}`)
    );
  });

  const urlCounts = assets.reduce((acc, image) => {
    acc[image.url] = (acc[image.url] || 0) + 1;
    return acc;
  }, {});
  const duplicates = assets.filter((image) => urlCounts[image.url] > 1);
  const missingAlt = assets.filter((image) => !image.alt?.trim());
  const missingCredit = assets.filter((image) => !image.credit?.trim() && !image.sourceUrl?.trim());
  const missingLicense = assets.filter((image) => !image.license?.trim());
  const socialImage = assets.find((image) => image.role === "social") || assets.find((image) => image.role === "hero") || assets[0] || null;
  const thumbnailImage = assets.find((image) => image.role === "thumbnail") || socialImage;
  const altScore = assets.length ? Math.round(((assets.length - missingAlt.length) / assets.length) * 100) : 100;

  return {
    assets,
    duplicates,
    missingAlt,
    missingCredit,
    missingLicense,
    socialImage,
    thumbnailImage,
    altScore,
  };
};

const applySeoAiResultToForm = (prev, result = {}) => ({
  ...prev,
  seoTitle: result.metaTitle || result.title || prev.seoTitle,
  seoDesc: result.metaDescription || result.description || prev.seoDesc,
  seoFocusKeyword: result.focusKeyword || prev.seoFocusKeyword,
  seoKeywords: Array.isArray(result.keywords) ? result.keywords.join(", ") : prev.seoKeywords,
  seoTargetKeywords:
    Array.isArray(result.searchPhrases) && result.searchPhrases.length
      ? result.searchPhrases.join(", ")
      : Array.isArray(result.search_phrases) && result.search_phrases.length
        ? result.search_phrases.join(", ")
        : prev.seoTargetKeywords,
  seoCanonicalUrl: result.canonicalUrl || result.canonical_url || prev.seoCanonicalUrl,
  seoRobots: result.allowIndexing === false ? "noindex,follow" : prev.seoRobots,
  seoSchemaType: result.schemaType || prev.seoSchemaType,
  seoArticleSection: result.articleSection || result.category || prev.seoArticleSection,
  seoAuthorName: result.authorName || result.author || prev.seoAuthorName,
  seoPublisherName: result.publisherName || result.publisher || prev.seoPublisherName,
  seoPublisherLogo: result.publisherLogo || prev.seoPublisherLogo,
  seoOgTitle: result.ogTitle || prev.seoOgTitle,
  seoOgDescription: result.ogDescription || prev.seoOgDescription,
  seoOgImageAlt: result.ogImageAlt || result.altText || prev.seoOgImageAlt,
  seoTwitterTitle: result.twitterTitle || prev.seoTwitterTitle,
  seoTwitterDescription: result.twitterDescription || prev.seoTwitterDescription,
  seoTwitterImageAlt: result.twitterImageAlt || result.altText || prev.seoTwitterImageAlt,
  seoImageTitle: result.imageTitle || result.title || prev.seoImageTitle,
  seoImageCaption: result.imageCaption || result.caption || prev.seoImageCaption,
  seoImageDescription: result.imageDescription || result.description || prev.seoImageDescription,
  seoImageAlt: result.imageAlt || result.altText || prev.seoImageAlt,
  seoSocialAltText: result.socialAltText || result.altText || prev.seoSocialAltText,
  seoCopyrightOwner: result.copyrightOwner || prev.seoCopyrightOwner,
  seoCopyrightUrl: result.copyrightUrl || prev.seoCopyrightUrl,
  seoLicenseName: result.licenseName || prev.seoLicenseName,
  seoLicenseUrl: result.licenseUrl || prev.seoLicenseUrl,
  seoRightsUsageTerms: result.rightsUsageTerms || prev.seoRightsUsageTerms,
  seoLocationLabel: result.locationLabel || prev.seoLocationLabel,
  seoLanguage: result.language || prev.seoLanguage,
  seoCountry: result.country || prev.seoCountry,
  seoRegion: result.region || prev.seoRegion,
  seoCity: result.city || prev.seoCity,
  seoLatitude: result.latitude ?? prev.seoLatitude,
  seoLongitude: result.longitude ?? prev.seoLongitude,
  seoIncludeInSitemap: result.includeInSitemap ?? prev.seoIncludeInSitemap,
  seoAllowIndexing: result.allowIndexing ?? prev.seoAllowIndexing,
});

const getCurrentUserId = () => {
  const token = localStorage.getItem("newsToken");
  if (!token) return "";
  try {
    return jwtDecode(token)?.id || "";
  } catch {
    return "";
  }
};

const formatProfileOptionLabel = (profile, fallback = "Profile") => {
  if (!profile) return fallback;
  const label = [profile.name, profile.role ? `${profile.role}` : "", profile.email ? `<${profile.email}>` : ""]
    .filter(Boolean)
    .join(" ");
  return label || fallback;
};

export default function ReportForm({
  initialData = {},
  onSubmit,
  categories = [],
  subCategories = [],
  contentType = "report",
}) {
  const migratedInitial = useMemo(() => migrateReportEditorData(initialData), [initialData]);

  const [form, setForm] = useState(migratedInitial.form);
  const { fieldErrors, submitErrors, touched, blur, touchAll, charInfo } = useFormValidation(form);
  const [heroImage, setHeroImage] = useState(migratedInitial.heroImage);
  const [inlineImages, setInlineImages] = useState(migratedInitial.inlineImages);
  const [multiImages, setMultiImages] = useState(migratedInitial.multiImages);
  const [blocks, setBlocks] = useState(migratedInitial.blocks);
  const [richText, setRichText] = useState(migratedInitial.richText);
  const [liveUpdates, setLiveUpdates] = useState(migratedInitial.liveUpdates);
  const [tags, setTags] = useState(migratedInitial.tags);
  const [commentsByBlock, setCommentsByBlock] = useState(migratedInitial.commentsByBlock);
  const [suggestionsByBlock, setSuggestionsByBlock] = useState(migratedInitial.suggestionsByBlock);
  const [activeUsersByBlock, setActiveUsersByBlock] = useState({});
  const [editorMode, setEditorMode] = useState("jodit");
  const [socketHealth, setSocketHealth] = useState(initialData._id ? "connecting" : "disabled");
  const [uploadHealth, setUploadHealth] = useState({ status: "checking", detail: "" });
  const [autosaveStatus, setAutosaveStatus] = useState("idle");
  const [lastAutosavedAt, setLastAutosavedAt] = useState("");
  const [lastManualSavedAt, setLastManualSavedAt] = useState("");
  const [validationErrors, setValidationErrors] = useState({});
  const [workflowNotice, setWorkflowNotice] = useState("");
  const [pendingPublishPayload, setPendingPublishPayload] = useState(null);
  const [previewReviewedAt, setPreviewReviewedAt] = useState("");
  const [previewSnapshot, setPreviewSnapshot] = useState("");
  const [lastStatusChangedAt, setLastStatusChangedAt] = useState("");
  const [mediaLibraryQuery, setMediaLibraryQuery] = useState("");
  const [mediaLibraryAssets, setMediaLibraryAssets] = useState([]);
  const [mediaLibraryLoading, setMediaLibraryLoading] = useState(false);
  const [mediaLibraryError, setMediaLibraryError] = useState("");
  const [versionHistory, setVersionHistory] = useState([]);
  const [versionHistoryLoading, setVersionHistoryLoading] = useState(false);
  const [versionHistoryError, setVersionHistoryError] = useState("");
  const [rollingBackVersionId, setRollingBackVersionId] = useState("");
  const [localDraft, setLocalDraft] = useState(null);
  const [recoveryDismissed, setRecoveryDismissed] = useState(false);
  const [lastSubmittedSnapshot, setLastSubmittedSnapshot] = useState("");
  const [editorNotifications, setEditorNotifications] = useState([]);
  const [collaborationActivity, setCollaborationActivity] = useState([]);
  const [blockConflicts, setBlockConflicts] = useState([]);
  const [versionNote, setVersionNote] = useState("");
  const [qualityGateMode, setQualityGateMode] = useState("strict");
  const [blockAiLoading, setBlockAiLoading] = useState("");
  const [aiCommandPaletteOpen, setAiCommandPaletteOpen] = useState(false);
  const [aiGrammarLive, setAiGrammarLive] = useState(false);
  const [aiGrammarScanning, setAiGrammarScanning] = useState(false);
  const [aiGrammarSuggestionsByBlock, setAiGrammarSuggestionsByBlock] = useState({});
  const [focusedBlockId, setFocusedBlockId] = useState("");
  const [enabledAiActions, setEnabledAiActions] = useState(["rewrite", "summarize", "grammar", "headline", "bullets"]);
  const [aiQuota, setAiQuota] = useState(null);
  const [aiStats, setAiStats] = useState(null);
  const [aiStatsError, setAiStatsError] = useState("");
  const [aiScaffoldBrief, setAiScaffoldBrief] = useState("");
  const [seoAiSuggestion, setSeoAiSuggestion] = useState(null);
  const [seoProfileOptions, setSeoProfileOptions] = useState({
    loading: false,
    error: "",
    authors: [],
    publishers: [],
    defaults: { authorProfileId: "", publisherProfileId: "" },
  });
  const [showSeoAiFields, setShowSeoAiFields] = useState(false);
  const [showSeoAdvancedFields, setShowSeoAdvancedFields] = useState(false);
  const [showSeoIdentityOverrides, setShowSeoIdentityOverrides] = useState(false);
  const [showImageInsertionModal, setShowImageInsertionModal] = useState(false);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [aiPanel, setAiPanel] = useState({
    prompt: "",
    sourceText: "",
    tone: "neutral",
    applyMode: "preview",
    loading: "",
    error: "",
    output: "",
  });
  const [aiHistory, setAiHistory] = useState([]);
  const migrationReportRef = useRef(null);
  const didHydrateDraftRef = useRef(false);
  const didInitializeSnapshotRef = useRef(false);

  const socketRef = useRef(null);
  const blocksRef = useRef(blocks);
  const [currentUser] = useState(() => ({
    id: crypto.randomUUID(),
    name: "Admin",
    color: "#2563eb",
  }));
  const reportId = initialData._id || null;
  const contentLabel = contentType === "news" ? "News" : "Report";
  const currentRole = useMemo(() => getCurrentRole(), []);
  const currentUserId = useMemo(() => getCurrentUserId(), []);
  const autosaveKey = useMemo(
    () => `${contentType}EditorDraft:${reportId || "new"}`,
    [contentType, reportId]
  );
  const selectedAuthorProfile = useMemo(
    () => seoProfileOptions.authors.find((profile) => profile.id === form.seoAuthorProfileId) || null,
    [form.seoAuthorProfileId, seoProfileOptions.authors]
  );
  const selectedPublisherProfile = useMemo(
    () => seoProfileOptions.publishers.find((profile) => profile.id === form.seoPublisherProfileId) || null,
    [form.seoPublisherProfileId, seoProfileOptions.publishers]
  );
  const statusOptions = useMemo(() => {
    const base = ["draft", "approved"];
    return currentRole === "admin"
      ? ["draft", "approved", "published"]
      : base;
  }, [currentRole]);

  useEffect(() => {
    blocksRef.current = blocks;
  }, [blocks]);

  useEffect(() => {
    setForm(migratedInitial.form);
    setHeroImage(migratedInitial.heroImage);
    setInlineImages(migratedInitial.inlineImages);
    setMultiImages(migratedInitial.multiImages);
    setBlocks(migratedInitial.blocks);
    setRichText(migratedInitial.richText);
    setLiveUpdates(migratedInitial.liveUpdates);
    setTags(migratedInitial.tags);
    setCommentsByBlock(migratedInitial.commentsByBlock);
    setSuggestionsByBlock(migratedInitial.suggestionsByBlock);
    didInitializeSnapshotRef.current = false;
    setLastManualSavedAt(initialData.updatedAt || initialData.createdAt || "");
  }, [migratedInitial]);

  useEffect(() => {
    let cancelled = false;

    const loadEditorProfiles = async () => {
      const token = localStorage.getItem("newsToken");
      if (!token) {
        setSeoProfileOptions((prev) => ({
          ...prev,
          loading: false,
          error: "Sign in to load author and publisher profiles.",
        }));
        return;
      }

      setSeoProfileOptions((prev) => ({ ...prev, loading: true, error: "" }));

      try {
        const response = await axios.get(`${base_url}/api/editor/profiles`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (cancelled) return;
        const data = response.data || {};
        setSeoProfileOptions({
          loading: false,
          error: "",
          authors: Array.isArray(data.authors) ? data.authors : [],
          publishers: Array.isArray(data.publishers) ? data.publishers : [],
          defaults: data.defaults || { authorProfileId: "", publisherProfileId: "" },
        });
      } catch (error) {
        if (cancelled) return;
        setSeoProfileOptions((prev) => ({
          ...prev,
          loading: false,
          error:
            error?.response?.data?.message ||
            error?.message ||
            "Failed to load author and publisher profiles.",
        }));
      }
    };

    loadEditorProfiles();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (seoProfileOptions.loading) return;

    const authorId = seoProfileOptions.defaults.authorProfileId || currentUserId;
    const publisherId = seoProfileOptions.defaults.publisherProfileId || seoProfileOptions.publishers[0]?.id || "";
    const authorProfile = seoProfileOptions.authors.find((profile) => profile.id === authorId);
    const publisherProfile = seoProfileOptions.publishers.find((profile) => profile.id === publisherId);

    setForm((prev) => {
      const next = { ...prev };
      let changed = false;

      if (!next.seoAuthorProfileId && authorId) {
        next.seoAuthorProfileId = authorId;
        changed = true;
      }
      if (!next.seoPublisherProfileId && publisherId) {
        next.seoPublisherProfileId = publisherId;
        changed = true;
      }
      if (!next.seoAuthorName && authorProfile?.name) {
        next.seoAuthorName = authorProfile.name;
        changed = true;
      }
      if (!next.seoPublisherName && publisherProfile?.name) {
        next.seoPublisherName = publisherProfile.name;
        changed = true;
      }
      if (!next.seoPublisherLogo && publisherProfile?.logoUrl) {
        next.seoPublisherLogo = publisherProfile.logoUrl;
        changed = true;
      }
      if (!next.seoCopyrightOwner && publisherProfile?.copyrightOwner) {
        next.seoCopyrightOwner = publisherProfile.copyrightOwner;
        changed = true;
      }
      if (!next.seoCopyrightUrl && publisherProfile?.copyrightUrl) {
        next.seoCopyrightUrl = publisherProfile.copyrightUrl;
        changed = true;
      }
      if (!next.seoLicenseName && publisherProfile?.licenseName) {
        next.seoLicenseName = publisherProfile.licenseName;
        changed = true;
      }
      if (!next.seoLicenseUrl && publisherProfile?.licenseUrl) {
        next.seoLicenseUrl = publisherProfile.licenseUrl;
        changed = true;
      }

      return changed ? next : prev;
    });
  }, [
    seoProfileOptions.authors,
    seoProfileOptions.defaults.authorProfileId,
    seoProfileOptions.defaults.publisherProfileId,
    seoProfileOptions.loading,
    seoProfileOptions.publishers,
  ]);

  useEffect(() => {
    if (didHydrateDraftRef.current) return;
    didHydrateDraftRef.current = true;
    try {
      const raw = localStorage.getItem(autosaveKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed?.payload) {
        setLocalDraft(parsed);
        setLastAutosavedAt(parsed.savedAt || "");
        setAutosaveStatus("available");
      }
    } catch {
      localStorage.removeItem(autosaveKey);
    }
  }, [autosaveKey]);

  useEffect(() => {
    if (!import.meta.env.DEV) return;
    const report = migratedInitial.migrationReport;
    if (!report) return;

    const signature = JSON.stringify(report);
    if (migrationReportRef.current === signature) return;
    migrationReportRef.current = signature;

    console.info("[ReportForm Migration]", report);
  }, [migratedInitial]);

  const filteredSub = useMemo(() => {
    if (!form.category) return [];
    return subCategories.filter((item) => {
      const parentId = item?.category?._id || item?.category;
      return parentId === form.category;
    });
  }, [form.category, subCategories]);

  const selectedCategory = useMemo(
    () => categories.find((category) => category._id === form.category),
    [categories, form.category]
  );
  const selectedSubCategory = useMemo(
    () => subCategories.find((subCategory) => subCategory._id === form.subCategory),
    [subCategories, form.subCategory]
  );
  const handleAuthorProfileChange = (profileId) => {
    const profile = seoProfileOptions.authors.find((item) => item.id === profileId);
    setForm((prev) => ({
      ...prev,
      seoAuthorProfileId: profileId,
      seoAuthorName: profile?.name || prev.seoAuthorName || "",
    }));
  };

  const handlePublisherProfileChange = (profileId) => {
    const profile = seoProfileOptions.publishers.find((item) => item.id === profileId);
    setForm((prev) => ({
      ...prev,
      seoPublisherProfileId: profileId,
      seoPublisherName: profile?.name || prev.seoPublisherName || "",
      seoPublisherLogo: profile?.logoUrl || prev.seoPublisherLogo || "",
      seoCopyrightOwner: profile?.copyrightOwner || prev.seoCopyrightOwner || "",
      seoCopyrightUrl: profile?.copyrightUrl || prev.seoCopyrightUrl || "",
      seoLicenseName: profile?.licenseName || prev.seoLicenseName || "",
      seoLicenseUrl: profile?.licenseUrl || prev.seoLicenseUrl || "",
    }));
  };

  const availableAssignees = useMemo(() => {
    const names = new Set();
    names.add(currentUser.name || "Admin");
    Object.values(activeUsersByBlock || {})
      .flat()
      .forEach((user) => {
        if (user?.name) names.add(user.name);
      });
    return Array.from(names);
  }, [activeUsersByBlock, currentUser.name]);

  const pushActivity = (entry) => {
    setCollaborationActivity((prev) => [
      {
        id: crypto.randomUUID(),
        type: entry?.type || "activity",
        title: entry?.title || "Collaboration activity",
        message: entry?.message || "",
        actor: entry?.actor || entry?.user || null,
        blockId: entry?.blockId || "",
        createdAt: entry?.createdAt || new Date().toISOString(),
      },
      ...prev,
    ].slice(0, 40));
  };

  useEffect(() => {
    if (!reportId) return undefined;
    setSocketHealth("connecting");

    const socket = io(import.meta.env.VITE_SOCKET_URL || "http://localhost:5000");
    socketRef.current = socket;
    socket.on("connect", () => {
      setSocketHealth("connected");
      pushActivity({ type: "presence", title: "Connected", message: "Joined report collaboration room.", actor: currentUser });
    });
    socket.on("disconnect", () => {
      setSocketHealth("disconnected");
      pushActivity({ type: "presence", title: "Disconnected", message: "Left report collaboration room.", actor: currentUser });
    });
    socket.on("connect_error", () => setSocketHealth("error"));

    socket.emit("join-report", { reportId, user: currentUser });

    socket.on("blocks-update", (payload) => {
      const incoming = Array.isArray(payload) ? payload : payload?.blocks;
      if (Array.isArray(incoming)) {
        const incomingBlocks = normalizeBlocks(incoming);
        const localBlocks = blocksRef.current || [];
        const localMap = new Map(localBlocks.map((block) => [block.id, block]));
        const changedConflicts = [];
        const sourceUser = payload?.user || { name: "Collaborator" };
        const updatedAt = payload?.updatedAt || new Date().toISOString();

        incomingBlocks.forEach((incomingBlock) => {
          const local = localMap.get(incomingBlock.id);
          if (!local) return;
          if ((local.content || "") !== (incomingBlock.content || "") || (local.type || "") !== (incomingBlock.type || "")) {
            const diff = getWordDiff(local.content || "", incomingBlock.content || "");
            changedConflicts.push({
              blockId: incomingBlock.id,
              local,
              incoming: incomingBlock,
              stats: getBlockDiffStats(local, incomingBlock),
              diff,
              sourceUser,
              updatedAt,
            });
          }
        });

        if (changedConflicts.length) {
          setBlockConflicts((prev) => [
            {
              id: crypto.randomUUID(),
              createdAt: new Date().toISOString(),
              sourceUser,
              items: changedConflicts,
              incomingBlocks,
            },
            ...prev,
          ].slice(0, 4));
          setEditorNotifications((prev) => [
            {
              id: crypto.randomUUID(),
              type: "conflict-detected",
              title: "Version conflict detected",
              message: `${changedConflicts.length} block conflict(s) need review.`,
              createdAt: new Date().toISOString(),
            },
            ...prev,
          ].slice(0, 12));
          pushActivity({
            type: "conflict",
            title: "Block conflict detected",
            message: `${sourceUser?.name || "A collaborator"} changed ${changedConflicts.length} block(s).`,
            actor: sourceUser,
            createdAt: updatedAt,
          });
          return;
        }

        setBlocks(incomingBlocks);
        pushActivity({
          type: "blocks-sync",
          title: "Blocks synced",
          message: `${sourceUser?.name || "A collaborator"} updated the block structure.`,
          actor: sourceUser,
          createdAt: updatedAt,
        });
      }
    });

    socket.on("comments-update", (payload) => {
      const incoming = Array.isArray(payload) ? payload : payload?.comments;
      if (Array.isArray(incoming)) {
        setCommentsByBlock(toBlockMap(incoming, [], "comment"));
        setEditorNotifications((prev) => [
          {
            id: crypto.randomUUID(),
            type: "comment-sync",
            title: "Comments updated",
            message: "Review comments were updated by a collaborator.",
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ].slice(0, 12));
        pushActivity({
          type: "comments",
          title: "Comments synced",
          message: "Review comments changed in another session.",
          createdAt: payload?.updatedAt,
        });
      }
    });

    socket.on("suggestions-update", (payload) => {
      const incoming = Array.isArray(payload) ? payload : payload?.suggestions;
      if (Array.isArray(incoming)) {
        setSuggestionsByBlock(toBlockMap(incoming, [], "suggestion"));
        setEditorNotifications((prev) => [
          {
            id: crypto.randomUUID(),
            type: "suggestion-sync",
            title: "Suggestions updated",
            message: "Editorial suggestions were updated by a collaborator.",
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ].slice(0, 12));
        pushActivity({
          type: "suggestions",
          title: "Suggestions synced",
          message: "Editorial suggestions changed in another session.",
          createdAt: payload?.updatedAt,
        });
      }
    });

    socket.on("presence-update", (presence) => {
      setActiveUsersByBlock(presenceToActiveUsersMap(presence));
      pushActivity({
        type: "presence",
        title: "Presence updated",
        message: `${(presence || []).length} collaborator(s) currently in this draft.`,
      });
    });

    socket.on("review-notification", (payload) => {
      if (!payload?.title) return;
      setEditorNotifications((prev) => [
        {
          id: crypto.randomUUID(),
          type: payload.type || "review",
          title: payload.title,
          message: payload.message || "",
          createdAt: new Date().toISOString(),
        },
        ...prev,
      ].slice(0, 12));
      pushActivity({
        type: payload.type || "review",
        title: payload.title,
        message: payload.message || "",
        actor: payload.user || null,
        createdAt: payload.createdAt,
      });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setSocketHealth("disconnected");
    };
  }, [currentUser, reportId]);

  useEffect(() => {
    if (reportId) return;
    setSocketHealth("disabled");
  }, [reportId]);

  const checkUploadHealth = async () => {
    const endpoint = `${base_url}/api/upload`;
    setUploadHealth({ status: "checking", detail: "Checking..." });
    try {
      const probe = new FormData();
      const res = await axios.post(endpoint, probe, {
        timeout: 6000,
        validateStatus: () => true,
      });

      if (res.status < 500) {
        setUploadHealth({ status: "reachable", detail: `HTTP ${res.status}` });
      } else {
        setUploadHealth({ status: "unreachable", detail: `HTTP ${res.status}` });
      }
    } catch (error) {
      setUploadHealth({
        status: "unreachable",
        detail: error?.code === "ECONNABORTED" ? "Timeout" : "Network error",
      });
    }
  };

  const tokenHeader = () => {
    const token = localStorage.getItem("newsToken");
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  const applyAiOutputToRichText = (text) => {
    if (!text) return;
    setRichText((prev) => `${prev || ""}<p>${escapeHtml(text)}</p>`);
  };

  const applyAiOutputToBlock = (blockId, text, mode = "replace") => {
    if (!text) return;
    const html =
      mode === "bullets"
        ? `<ul>${String(text)
            .split(/\n+/)
            .map((line) => line.replace(/^[-*]\s*/, "").trim())
            .filter(Boolean)
            .map((line) => `<li>${escapeHtml(line)}</li>`)
            .join("")}</ul>`
        : `<p>${escapeHtml(text)}</p>`;
    updateBlocks(
      blocksRef.current.map((block) =>
        block.id === blockId
          ? { ...block, content: mode === "append" ? `${block.content || ""}${html}` : html }
          : block
      )
    );
  };

  const runAiAction = async (action) => {
    setAiPanel((prev) => ({ ...prev, loading: action, error: "", output: "" }));
    try {
      let payload = {};
      if (action === "generate") payload = { prompt: aiPanel.prompt || form.title || "Write a report draft" };
      if (action === "summarize") payload = { text: aiPanel.sourceText || stripHtml(autosavePayload.body || "") };
      if (action === "rewrite") payload = { text: aiPanel.sourceText || stripHtml(autosavePayload.body || ""), tone: aiPanel.tone };
      if (action === "grammar") payload = { text: aiPanel.sourceText || stripHtml(autosavePayload.body || "") };
      if (action === "seo")
        payload = {
          title: form.title,
          headline: form.title,
          summary: form.summary,
          description: form.summary,
          text: stripHtml(autosavePayload.body || ""),
          body: stripHtml(autosavePayload.body || ""),
          category: form.category,
          subcategory: form.subCategory,
          city: form.location,
          language: "en",
          canonicalUrl: form.seoCanonicalUrl,
          author: selectedAuthorProfile?.name || form.seoAuthorName,
          authorProfileId: form.seoAuthorProfileId,
          publisher: selectedPublisherProfile?.name || form.seoPublisherName,
          publisherName: form.seoPublisherName,
          publisherProfileId: form.seoPublisherProfileId,
          authorName: form.seoAuthorName,
          ogTitle: form.seoOgTitle,
          ogDescription: form.seoOgDescription,
          twitterTitle: form.seoTwitterTitle,
          twitterDescription: form.seoTwitterDescription,
        };
      payload.applyMode = aiPanel.applyMode;
      payload.contentType = contentType;
      payload.contentId = reportId || "";

      const res = await axios.post(`${base_url}/api/ai/editor/${action}`, payload, {
        headers: tokenHeader(),
      });
      const result = res.data?.result || {};
      if (res.data?.quota) setAiQuota(res.data.quota);

      const autoApplyToRichText = aiPanel.applyMode === "richText";
      const autoApplyToSummary = aiPanel.applyMode === "summary";
      const autoApplyToSeo = aiPanel.applyMode === "seo";
      if (action === "generate" && result.text) {
        if (autoApplyToRichText) applyAiOutputToRichText(result.text);
        setAiPanel((prev) => ({ ...prev, output: result.text }));
      } else if (action === "summarize" && result.summary) {
        if (autoApplyToSummary || aiPanel.applyMode === "preview") {
          setForm((prev) => ({ ...prev, summary: result.summary }));
        }
        setAiPanel((prev) => ({ ...prev, output: result.summary }));
      } else if (action === "rewrite" && result.rewritten) {
        if (autoApplyToRichText) applyAiOutputToRichText(result.rewritten);
        setAiPanel((prev) => ({ ...prev, output: result.rewritten }));
      } else if (action === "grammar" && result.correctedText) {
        setAiPanel((prev) => ({
          ...prev,
          sourceText: result.correctedText,
          output: `${result.correctedText}\n${(result.suggestions || []).join(" | ")}`,
        }));
      } else if (action === "seo") {
        setSeoAiSuggestion(result);
        if (autoApplyToSeo) {
          setForm((prev) => applySeoAiResultToForm(prev, result));
        }
        setAiPanel((prev) => ({
          ...prev,
          output: `SEO suggested: ${result.metaTitle || result.title || "-"} | ${result.metaDescription || result.description || "-"} | ${result.focusKeyword || "-"}`,
        }));
      } else {
        setAiPanel((prev) => ({ ...prev, output: JSON.stringify(result) }));
      }
      pushNotification({
        type: "ai-action",
        title: "AI action completed",
        message: `${action} finished and output is ready.`,
      });
    } catch (error) {
      setAiPanel((prev) => ({
        ...prev,
        error: error.response?.data?.message || `AI ${action} failed.`,
      }));
    } finally {
      setAiPanel((prev) => ({ ...prev, loading: "" }));
    }
  };

  const runBlockAiAction = async (action, block) => {
    if (!block?.id) return;
    const loadingKey = `${block.id}:${action}`;
    setBlockAiLoading(loadingKey);
    try {
      const sourceText = stripHtml(block.content || "");
      const actionMap = {
        rewrite: {
          endpoint: "rewrite",
          payload: { text: sourceText, tone: aiPanel.tone || "neutral" },
          resultKey: "rewritten",
        },
        summarize: {
          endpoint: "summarize",
          payload: { text: sourceText },
          resultKey: "summary",
        },
        grammar: {
          endpoint: "grammar",
          payload: { text: sourceText },
          resultKey: "correctedText",
        },
        headline: {
          endpoint: "generate",
          payload: { prompt: `Write one concise news section heading for this block:\n${sourceText}` },
          resultKey: "text",
        },
        bullets: {
          endpoint: "generate",
          payload: { prompt: `Convert this text into 3-5 concise bullet points:\n${sourceText}` },
          resultKey: "text",
          mode: "bullets",
        },
      };
      const config = actionMap[action];
      if (!config) return;
      const res = await axios.post(
        `${base_url}/api/ai/editor/${config.endpoint}`,
        {
          ...config.payload,
          applyMode: `block:${action}`,
          contentType,
          contentId: reportId || "",
          blockId: block.id,
        },
        { headers: tokenHeader() }
      );
      const result = res.data?.result || {};
      if (res.data?.quota) setAiQuota(res.data.quota);
      const output = result[config.resultKey] || result.text || result.summary || result.correctedText || "";
      if (output) {
        if (action === "grammar") {
          setAiGrammarSuggestionsByBlock((prev) => ({
            ...prev,
            [block.id]: {
              correctedText: result.correctedText || output,
              suggestions: result.suggestions || ["Grammar correction available."],
              createdAt: new Date().toISOString(),
              source: "manual",
            },
          }));
        } else {
          applyAiOutputToBlock(block.id, output, config.mode || "replace");
        }
        pushNotification({
          type: "block-ai-action",
          title: "Block AI applied",
          message: `${action} updated block ${block.id.slice(0, 8)}.`,
        });
      }
    } catch (error) {
      pushNotification({
        type: "block-ai-error",
        title: "Block AI failed",
        message: error.response?.data?.message || `${action} failed for this block.`,
      });
    } finally {
      setBlockAiLoading("");
    }
  };

  const runAiCommand = async (action) => {
    if (!enabledAiActions.includes(action) && !["generate", "seo", "scaffold"].includes(action)) {
      setAiPanel((prev) => ({ ...prev, error: `${action} is disabled in AI controls.` }));
      return;
    }
    setAiCommandPaletteOpen(false);
    if (action === "scaffold") {
      await generateArticleScaffold();
      return;
    }
    await runAiAction(action);
  };

  const generateArticleScaffold = async () => {
    const brief = (aiScaffoldBrief || aiPanel.prompt || form.title || "").trim();
    if (!brief) {
      setAiPanel((prev) => ({ ...prev, error: "Brief is required for article scaffolding." }));
      return;
    }
    setAiPanel((prev) => ({ ...prev, loading: "scaffold", error: "", output: "" }));
    try {
      const res = await axios.post(
        `${base_url}/api/ai/editor/generate`,
        {
          prompt: `Create a newsroom article scaffold from this brief. Include a headline, short summary, five section headings, and key facts:\n${brief}`,
          applyMode: "scaffold",
          contentType,
          contentId: reportId || "",
        },
        { headers: tokenHeader() }
      );
      if (res.data?.quota) setAiQuota(res.data.quota);
      const text = res.data?.result?.text || "";
      const clean = stripHtml(text);
      const sentences = clean.split(/(?<=[.!?])\s+/).filter(Boolean);
      const nextTitle = form.title || sentences[0]?.slice(0, 90) || "Untitled story";
      const nextSummary = form.summary || sentences.slice(0, 2).join(" ").slice(0, 260);
      const scaffoldBlocks = [
        { id: crypto.randomUUID(), type: "heading", content: "Lead" },
        { id: crypto.randomUUID(), type: "paragraph", content: `<p>${escapeHtml(sentences[0] || brief)}</p>` },
        { id: crypto.randomUUID(), type: "factBox", content: `<ul>${sentences.slice(1, 4).map((item) => `<li>${escapeHtml(item)}</li>`).join("") || `<li>${escapeHtml(brief)}</li>`}</ul>` },
        { id: crypto.randomUUID(), type: "heading", content: "Background" },
        { id: crypto.randomUUID(), type: "paragraph", content: "<p>Add verified background, source attribution, and timeline context.</p>" },
        { id: crypto.randomUUID(), type: "heading", content: "What happens next" },
        { id: crypto.randomUUID(), type: "checklist", content: JSON.stringify({ items: [
          { text: "Verify source claims", checked: false },
          { text: "Add quote attribution", checked: false },
          { text: "Review SEO fields", checked: false },
        ] }) },
      ];
      setForm((prev) => ({
        ...prev,
        title: nextTitle,
        summary: nextSummary,
        seoTitle: prev.seoTitle || nextTitle,
        seoDesc: prev.seoDesc || nextSummary,
      }));
      updateBlocks([...blocksRef.current, ...scaffoldBlocks]);
      setAiPanel((prev) => ({ ...prev, output: clean || "Article scaffold created." }));
      pushNotification({
        type: "ai-scaffold",
        title: "Article scaffold generated",
        message: "AI created starter blocks from the brief.",
      });
      fetchAiHistory();
    } catch (error) {
      setAiPanel((prev) => ({
        ...prev,
        error: error.response?.data?.message || "AI scaffold failed.",
      }));
    } finally {
      setAiPanel((prev) => ({ ...prev, loading: "" }));
    }
  };

  const scanFocusedBlockGrammar = async () => {
    const block = blocksRef.current.find((item) => item.id === focusedBlockId);
    if (!block || !stripHtml(block.content || "")) return;
    setAiGrammarScanning(true);
    try {
      const res = await axios.post(
        `${base_url}/api/ai/editor/grammar`,
        {
          text: stripHtml(block.content || ""),
          applyMode: "live-grammar",
          contentType,
          contentId: reportId || "",
          blockId: block.id,
        },
        { headers: tokenHeader() }
      );
      if (res.data?.quota) setAiQuota(res.data.quota);
      const result = res.data?.result || {};
      if ((result.suggestions || []).length || result.correctedText) {
        setAiGrammarSuggestionsByBlock((prev) => ({
          ...prev,
          [block.id]: {
            correctedText: result.correctedText || "",
            suggestions: result.suggestions || [],
            createdAt: new Date().toISOString(),
            source: "live",
          },
        }));
      }
    } catch (error) {
      pushActivity({
        type: "ai-grammar",
        title: "Live grammar check failed",
        message: error.response?.data?.message || "Grammar hook failed.",
      });
    } finally {
      setAiGrammarScanning(false);
      fetchAiHistory();
    }
  };

  const applyGrammarSuggestion = (blockId) => {
    const suggestion = aiGrammarSuggestionsByBlock[blockId];
    if (!suggestion?.correctedText) return;
    applyAiOutputToBlock(blockId, suggestion.correctedText, "replace");
    setAiGrammarSuggestionsByBlock((prev) => {
      const next = { ...prev };
      delete next[blockId];
      return next;
    });
  };

  const dismissGrammarSuggestion = (blockId) => {
    setAiGrammarSuggestionsByBlock((prev) => {
      const next = { ...prev };
      delete next[blockId];
      return next;
    });
  };

  const fetchAiHistory = async () => {
    try {
      const res = await axios.get(`${base_url}/api/ai/editor/history`, {
        headers: tokenHeader(),
        params: { contentType, contentId: reportId || "" },
      });
      setAiHistory(Array.isArray(res.data) ? res.data : []);
    } catch {
      setAiHistory([]);
    }
  };

  const fetchAiStats = async () => {
    if (currentRole !== "admin") return;
    setAiStatsError("");
    try {
      const res = await axios.get(`${base_url}/api/ai/editor/stats`, {
        headers: tokenHeader(),
      });
      setAiStats(res.data || null);
    } catch (error) {
      setAiStatsError(error.response?.data?.message || "Failed to load AI stats.");
    }
  };

  useEffect(() => {
    fetchAiHistory();
  }, [contentType, reportId]);

  useEffect(() => {
    fetchAiStats();
  }, [currentRole]);

  useEffect(() => {
    checkUploadHealth();
  }, []);

  const fetchMediaLibrary = async (query = "") => {
    const token = localStorage.getItem("newsToken");
    if (!token) return;
    setMediaLibraryLoading(true);
    setMediaLibraryError("");
    try {
      const res = await axios.get(`${base_url}/api/media-assets`, {
        params: query ? { q: query } : {},
        headers: { Authorization: `Bearer ${token}` },
      });
      setMediaLibraryAssets(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      setMediaLibraryError(error.response?.data?.message || "Failed to load media library.");
    } finally {
      setMediaLibraryLoading(false);
    }
  };

  useEffect(() => {
    fetchMediaLibrary();
  }, []);

  const fetchVersionHistory = async () => {
    if (!reportId) return;
    const token = localStorage.getItem("newsToken");
    if (!token) return;
    setVersionHistoryLoading(true);
    setVersionHistoryError("");
    try {
      const endpoint = contentType === "news" ? `${base_url}/api/news/${reportId}/versions` : `${base_url}/api/reports/${reportId}/versions`;
      const res = await axios.get(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setVersionHistory(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      setVersionHistoryError(error.response?.data?.message || "Failed to load version history.");
    } finally {
      setVersionHistoryLoading(false);
    }
  };

  useEffect(() => {
    fetchVersionHistory();
  }, [reportId, contentType]);

  const emitWhenConnected = (event, payload) => {
    if (!socketRef.current || !reportId) return;
    socketRef.current.emit(event, { reportId, ...payload });
  };

  const pushNotification = (entry) => {
    const item = {
      id: crypto.randomUUID(),
      type: entry?.type || "info",
      title: entry?.title || "Update",
      message: entry?.message || "",
      createdAt: new Date().toISOString(),
    };
    setEditorNotifications((prev) => [item, ...prev].slice(0, 12));
    pushActivity(item);
    emitWhenConnected("review-notification", item);
  };

  const updateBlocks = (nextBlocks) => {
    const normalized = normalizeBlocks(nextBlocks || []);
    setBlocks(normalized);
    emitWhenConnected("blocks-update", { blocks: normalized, user: currentUser });
  };

  const insertImageIntoBlocks = (image, role = "inline") => {
    if (!image?.url) return;
    const blockType = role === "gallery" ? "gallery" : "image";
    const blockImage = {
      ...image,
      id: crypto.randomUUID(),
      role,
    };
    const nextBlocks = [...blocksRef.current];
    const currentIndex = focusedBlockId
      ? nextBlocks.findIndex((block) => block.id === focusedBlockId)
      : -1;
    const insertionIndex = currentIndex >= 0 ? currentIndex + 1 : nextBlocks.length;
    nextBlocks.splice(insertionIndex, 0, {
      id: crypto.randomUUID(),
      type: blockType,
      content: image.url,
      inlineImages: role === "inline" ? [blockImage] : [],
      multiImages: role === "gallery" ? [blockImage] : [],
    });
    updateBlocks(nextBlocks);
    setWorkflowNotice(`Inserted ${role === "gallery" ? "gallery" : "image"} into the story editor.`);
  };

  const addComment = (blockId, comment) => {
    const text = (typeof comment === "string" ? comment : comment?.text || "").trim();
    if (!text) return;

    const newComment = {
      id: crypto.randomUUID(),
      blockId,
      author: currentUser,
      text,
      assignee: typeof comment === "object" ? comment?.assignee || "" : "",
      resolved: false,
      createdAt: new Date().toISOString(),
    };

    setCommentsByBlock((prev) => ({
      ...prev,
      [blockId]: [...(prev[blockId] || []), newComment],
    }));
    emitWhenConnected("comment-add", { comment: newComment });
    pushActivity({
      type: "comment",
      title: "Comment added",
      message: newComment.assignee ? `Assigned to ${newComment.assignee}.` : "Added an open review comment.",
      actor: currentUser,
      blockId,
    });
    if (newComment.assignee) {
      pushNotification({
        type: "comment-assigned",
        title: "Comment assigned",
        message: `Assigned a comment to ${newComment.assignee}.`,
      });
    }
  };

  const resolveComment = (blockId, commentIndex, resolved) => {
    setCommentsByBlock((prev) => {
      const entries = [...(prev[blockId] || [])];
      if (!entries[commentIndex]) return prev;
      entries[commentIndex] = {
        ...entries[commentIndex],
        resolved,
        resolvedBy: resolved ? currentUser : null,
        resolvedAt: resolved ? new Date().toISOString() : null,
      };
      const next = { ...prev, [blockId]: entries };
      emitWhenConnected("comments-update", { comments: Object.values(next).flat() });
      pushActivity({
        type: "comment",
        title: resolved ? "Comment resolved" : "Comment reopened",
        message: `Block ${blockId.slice(0, 8)} comment updated.`,
        actor: currentUser,
        blockId,
      });
      return next;
    });
  };

  const addSuggestion = (blockId, suggestion) => {
    const suggestedText = (
      typeof suggestion === "string" ? suggestion : suggestion?.suggestedText || ""
    ).trim();
    if (!suggestedText) return;

    const newSuggestion = {
      id: crypto.randomUUID(),
      blockId,
      author: currentUser,
      originalText: "",
      suggestedText,
      assignee: typeof suggestion === "object" ? suggestion?.assignee || "" : "",
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    setSuggestionsByBlock((prev) => ({
      ...prev,
      [blockId]: [...(prev[blockId] || []), newSuggestion],
    }));
    emitWhenConnected("suggestion-add", { suggestion: newSuggestion });
    pushActivity({
      type: "suggestion",
      title: "Suggestion added",
      message: newSuggestion.assignee ? `Assigned to ${newSuggestion.assignee}.` : "Added a pending editorial suggestion.",
      actor: currentUser,
      blockId,
    });
    if (newSuggestion.assignee) {
      pushNotification({
        type: "suggestion-assigned",
        title: "Suggestion assigned",
        message: `Assigned a suggestion to ${newSuggestion.assignee}.`,
      });
    }
  };

  const updateSuggestionStatus = (blockId, suggestionIndex, status) => {
    setSuggestionsByBlock((prev) => {
      const entries = [...(prev[blockId] || [])];
      if (!entries[suggestionIndex]) return prev;
      entries[suggestionIndex] = {
        ...entries[suggestionIndex],
        status,
        reviewedBy: currentUser,
        reviewedAt: new Date().toISOString(),
      };
      const next = { ...prev, [blockId]: entries };
      emitWhenConnected("suggestions-update", { suggestions: Object.values(next).flat() });
      pushActivity({
        type: "suggestion",
        title: `Suggestion ${status}`,
        message: `Block ${blockId.slice(0, 8)} suggestion marked ${status}.`,
        actor: currentUser,
        blockId,
      });
      return next;
    });
  };

  const addLiveUpdate = () => {
    setLiveUpdates((prev) => [...prev, { time: "", content: "" }]);
  };

  const updateLiveUpdate = (index, patch) => {
    setLiveUpdates((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  };

  const removeLiveUpdate = (index) => {
    setLiveUpdates((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleRichTextChange = (value) => {
    setRichText(value);
    emitWhenConnected("cursor-update", {
      userId: currentUser.id,
      blockId: "global-richtext",
      position: value?.length || 0,
    });
  };

  const handleBlockFocus = (blockId, position = 0) => {
    setFocusedBlockId(blockId);
    emitWhenConnected("cursor-update", {
      userId: currentUser.id,
      blockId,
      position,
    });
  };

  const resolveConflictUseIncoming = (conflict) => {
    const incomingMap = new Map((conflict.incomingBlocks || []).map((block) => [block.id, block]));
    const next = normalizeBlocks(
      blocksRef.current.map((block) => (incomingMap.has(block.id) ? incomingMap.get(block.id) : block))
    );
    setBlocks(next);
    setBlockConflicts((prev) => prev.filter((item) => item.id !== conflict.id));
    pushNotification({
      type: "conflict-resolved",
      title: "Conflict resolved",
      message: "Applied incoming collaborator changes.",
    });
  };

  const resolveConflictKeepLocal = (conflict) => {
    setBlockConflicts((prev) => prev.filter((item) => item.id !== conflict.id));
    pushNotification({
      type: "conflict-resolved",
      title: "Conflict resolved",
      message: "Kept local changes for conflicting blocks.",
    });
  };

  const resolveConflictMerge = (conflict) => {
    const conflictById = new Map((conflict.items || []).map((item) => [item.blockId, item]));
    const merged = blocksRef.current.map((block) => {
      const item = conflictById.get(block.id);
      if (!item) return block;
      return {
        ...block,
        content: `${item.incoming.content || ""}\n<hr/>\n${item.local.content || ""}`,
      };
    });
    setBlocks(normalizeBlocks(merged));
    setBlockConflicts((prev) => prev.filter((item) => item.id !== conflict.id));
    pushNotification({
      type: "conflict-resolved",
      title: "Conflict merged",
      message: "Merged incoming and local content with a divider.",
    });
  };

  const resolveConflictItem = (conflict, blockId, mode) => {
    const item = (conflict.items || []).find((entry) => entry.blockId === blockId);
    if (!item) return;
    const nextBlocks = blocksRef.current.map((block) => {
      if (block.id !== blockId) return block;
      if (mode === "incoming") return item.incoming;
      if (mode === "merge") {
        return {
          ...block,
          content: `${item.incoming.content || ""}\n<hr/>\n${item.local.content || ""}`,
        };
      }
      return item.local;
    });
    setBlocks(normalizeBlocks(nextBlocks));

    setBlockConflicts((prev) =>
      prev
        .map((entry) =>
          entry.id === conflict.id
            ? { ...entry, items: entry.items.filter((conflictItem) => conflictItem.blockId !== blockId) }
            : entry
        )
        .filter((entry) => entry.items.length)
    );
    pushNotification({
      type: "conflict-resolved",
      title: "Block conflict resolved",
      message: `Resolved block ${blockId.slice(0, 8)} with ${mode}.`,
    });
  };

  const buildPayload = () => {
    return buildReportEditorPayload({
      form,
      heroImage,
      inlineImages,
      multiImages,
      blocks,
      richText,
      liveUpdates,
      tags,
      commentsByBlock,
      suggestionsByBlock,
    });
  };

  const openPublicPreview = () => {
    const payload = buildPayload();
    const previewUrl = `/preview/editor/${contentType}`;
    const draftTitle = payload.title?.trim() || `Untitled ${contentLabel}`;
    const snapshot = serializeEditorPayload(payload);

    writeEditorPublicPreview({
      type: contentType,
      article: {
        ...payload,
        _id: `unsaved-${contentType}-preview`,
        slug: makeSlug(draftTitle) || "unsaved-preview",
        title: draftTitle,
        source: contentType === "news" ? "News" : "Report",
        category: selectedCategory
          ? { _id: selectedCategory._id, name: selectedCategory.name, slug: selectedCategory.slug }
          : payload.category,
        subCategory: selectedSubCategory
          ? { _id: selectedSubCategory._id, name: selectedSubCategory.name, slug: selectedSubCategory.slug }
          : payload.subCategory,
        createdAt: initialData.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        publishedAt: payload.publishDate || initialData.publishedAt || new Date().toISOString(),
        views: initialData.views || 0,
        isPreviewDraft: true,
      },
    });

    setPreviewReviewedAt(new Date().toISOString());
    setPreviewSnapshot(snapshot);
    setWorkflowNotice("Public preview opened. Review it before publishing.");

    const previewWindow = window.open(previewUrl, "_blank");
    if (previewWindow) previewWindow.focus();
    else window.location.assign(previewUrl);
  };

  const validatePayload = (payload) => {
    return validateReportEditorPayload(payload, { currentRole, contentType });
  };

  const applyDraftPayload = (payload = {}) => {
    const hydrated = hydrateReportEditorDraftPayload(payload);
    setForm((prev) => ({ ...prev, ...hydrated.form }));
    setHeroImage(hydrated.heroImage);
    setInlineImages(hydrated.inlineImages);
    setMultiImages(hydrated.multiImages);
    setBlocks(hydrated.blocks);
    setRichText(hydrated.richText);
    setLiveUpdates(hydrated.liveUpdates);
    setTags(hydrated.tags);
    setCommentsByBlock(hydrated.commentsByBlock);
    setSuggestionsByBlock(hydrated.suggestionsByBlock);
    setRecoveryDismissed(true);
    setAutosaveStatus("available");
  };

  const clearDraft = () => {
    localStorage.removeItem(autosaveKey);
    setLocalDraft(null);
    setLastAutosavedAt("");
    setRecoveryDismissed(true);
    setAutosaveStatus("idle");
  };

  const finalizeSubmit = async (payload) => {
    try {
      await onSubmit({
        ...payload,
        versionNote: versionNote.trim() || `${contentLabel} manual save`,
        saveSource: "manual",
      });
      clearDraft();
      const snapshot = serializeEditorPayload(payload);
      setLastSubmittedSnapshot(snapshot);
      setLastManualSavedAt(new Date().toISOString());
      setVersionNote("");
      setAutosaveStatus("idle");
      setPendingPublishPayload(null);
      setWorkflowNotice(`${contentLabel} saved successfully.`);
      fetchVersionHistory();
    } catch (error) {
      console.error(`${contentLabel} save failed`, error);
      setAutosaveStatus("failed");
      setWorkflowNotice(`${contentLabel} save failed. Check the server response and try again.`);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    touchAll();
    const payload = buildPayload();
    const errors = { ...submitErrors, ...validatePayload(payload) };
    setValidationErrors(errors);
    setWorkflowNotice("");

    if (Object.keys(errors).length) {
      setAutosaveStatus("failed");
      setWorkflowNotice("Save blocked. Fix the highlighted readiness issues first.");
      return;
    }

    const gate = getEditorialQualityGate(payload);
    if (PUBLICATION_GATE_STATUSES.includes(payload.status) && gate.blockers.length) {
      setAutosaveStatus("failed");
      setWorkflowNotice(`Publishing blocked by ${gate.blockers.length} critical quality gate issue(s).`);
      setValidationErrors((prev) => ({
        ...prev,
        quality: gate.blockers.map((item) => item.label).join(" "),
      }));
      return;
    }

    if (payload.status === "published") {
      setPendingPublishPayload(payload);
      return;
    }

    await finalizeSubmit(payload);
  };

  const autosavePayload = useMemo(
    () => buildPayload(),
    [blocks, commentsByBlock, form, heroImage, inlineImages, liveUpdates, multiImages, richText, suggestionsByBlock, tags]
  );
  const autosaveSnapshot = useMemo(() => serializeEditorPayload(autosavePayload), [autosavePayload]);
  const hasUnsavedChanges = Boolean(lastSubmittedSnapshot && autosaveSnapshot !== lastSubmittedSnapshot);
  const hasRecoverableDraft = Boolean(
    localDraft?.payload &&
      !recoveryDismissed &&
      serializeEditorPayload(localDraft.payload) !== lastSubmittedSnapshot
  );
  const seoAnalysis = useMemo(
    () => analyzeSeo({ form, payload: autosavePayload, heroImage }),
    [autosavePayload, form, heroImage]
  );
  const reviewStats = useMemo(
    () => getReviewStats(commentsByBlock, suggestionsByBlock),
    [commentsByBlock, suggestionsByBlock]
  );
  const mediaAnalysis = useMemo(
    () => collectMediaAssets({ heroImage, inlineImages, multiImages, blocks }),
    [blocks, heroImage, inlineImages, multiImages]
  );
  const emptyBlocks = useMemo(() => getEmptyBlocks(blocks), [blocks]);
  const isPreviewCurrent = Boolean(previewReviewedAt && previewSnapshot === autosaveSnapshot);
  const publishNeedsAdmin = PUBLISHING_STATUSES.includes(form.status) && currentRole !== "admin";
  const validationGroups = useMemo(() => groupValidationErrors(validationErrors), [validationErrors]);
  const readinessItems = useMemo(() => {
    const hasContent = !validatePayload(autosavePayload).content;
    return [
      {
        key: "title",
        label: "Title exists",
        passed: Boolean(form.title?.trim()),
        help: "Add a clear public headline.",
      },
      {
        key: "category",
        label: "Category selected",
        passed: Boolean(form.category),
        help: "Assign this story to a category.",
      },
      {
        key: "summary",
        label: "Summary exists",
        passed: Boolean(form.summary?.trim()),
        help: "Add a summary for cards, SEO, and previews.",
      },
      {
        key: "content",
        label: "Story body has content",
        passed: hasContent,
        help: "Add blocks or rich text content.",
      },
      {
        key: "heroImage",
        label: "Hero image alt text",
        passed: !heroImage?.url || Boolean(heroImage?.alt?.trim()),
        help: "Add alt text when a hero image is used.",
      },
      {
        key: "seo",
        label: `SEO score ${SEO_READY_SCORE}+`,
        passed: seoAnalysis.score >= SEO_READY_SCORE,
        help: "Improve title, description, keyword, and image checks.",
      },
      {
        key: "preview",
        label: "Public preview reviewed",
        passed: isPreviewCurrent,
        help: previewReviewedAt ? "Open preview again after recent edits." : "Open the public preview before publishing.",
      },
      {
        key: "role",
        label: "Role can use selected status",
        passed: !publishNeedsAdmin,
        help: "Only admins can approve or publish.",
      },
      {
        key: "review",
        label: "Review comments resolved",
        passed: reviewStats.openComments === 0,
        help: "Resolve open review comments before publishing.",
      },
      {
        key: "suggestions",
        label: "Suggestions reviewed",
        passed: reviewStats.pendingSuggestions === 0,
        help: "Accept or reject pending editorial suggestions.",
      },
      {
        key: "media",
        label: "Media metadata complete",
        passed: mediaAnalysis.missingAlt.length === 0 && mediaAnalysis.duplicates.length === 0,
        help: "Add alt text and remove duplicate image URLs.",
      },
      {
        key: "emptyBlocks",
        label: "No empty blocks",
        passed: emptyBlocks.length === 0,
        help: "Remove empty blocks or add content before publishing.",
      },
      {
        key: "conflicts",
        label: "Collaboration conflicts resolved",
        passed: blockConflicts.length === 0,
        help: "Resolve local/incoming block conflicts before approval or publishing.",
      },
    ];
  }, [autosavePayload, blockConflicts.length, currentRole, emptyBlocks.length, form.category, form.publishDate, form.status, form.summary, form.title, heroImage, isPreviewCurrent, mediaAnalysis.duplicates.length, mediaAnalysis.missingAlt.length, previewReviewedAt, publishNeedsAdmin, reviewStats.openComments, reviewStats.pendingSuggestions, seoAnalysis.score]);
  const failedReadiness = readinessItems.filter((item) => !item.passed);
  const getEditorialQualityGate = (payload) => {
    const blockerKeys = new Set([
      "title",
      "category",
      "summary",
      "content",
      "role",
      "review",
      "suggestions",
      "emptyBlocks",
      "schedule",
      "conflicts",
    ]);
    const blockers = readinessItems.filter((item) => !item.passed && blockerKeys.has(item.key));
    const warnings = readinessItems.filter((item) => !item.passed && !blockerKeys.has(item.key));
    if (payload.status === "published" && !isPreviewCurrent) {
      const previewItem = readinessItems.find((item) => item.key === "preview");
      if (previewItem && !blockers.some((item) => item.key === "preview")) blockers.push(previewItem);
    }
    return {
      blockers: qualityGateMode === "advisory" && payload.status !== "published" ? [] : blockers,
      warnings,
    };
  };
  const editorialGate = getEditorialQualityGate(autosavePayload);
  const publishWarnings = [
    !isPreviewCurrent ? "Public preview has not been reviewed for the current draft." : "",
    seoAnalysis.score < SEO_READY_SCORE ? `SEO score is ${seoAnalysis.score}/100, below the recommended ${SEO_READY_SCORE}.` : "",
    hasUnsavedChanges ? "This draft has unsaved local changes." : "",
    emptyBlocks.length ? `${emptyBlocks.length} empty block(s) should be removed or completed.` : "",
  ].filter(Boolean);

  const focusField = (field) => {
    const target = document.querySelector(getFieldSelector(field));
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    if (typeof target.focus === "function") target.focus();
  };

  const rollbackToVersion = async (versionId) => {
    if (!reportId || !versionId) return;
    const token = localStorage.getItem("newsToken");
    if (!token) return;
    setRollingBackVersionId(versionId);
    setVersionHistoryError("");
    try {
      const endpoint =
        contentType === "news"
          ? `${base_url}/api/news/${reportId}/rollback/${versionId}`
          : `${base_url}/api/reports/${reportId}/rollback/${versionId}`;
      const res = await axios.post(
        endpoint,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const latest = migrateReportEditorData(res.data || {});
      setForm(latest.form);
      setHeroImage(latest.heroImage);
      setInlineImages(latest.inlineImages);
      setMultiImages(latest.multiImages);
      setBlocks(latest.blocks);
      setRichText(latest.richText);
      setLiveUpdates(latest.liveUpdates);
      setTags(latest.tags);
      setCommentsByBlock(latest.commentsByBlock);
      setSuggestionsByBlock(latest.suggestionsByBlock);
      setWorkflowNotice(`Rolled back to selected version.`);
      fetchVersionHistory();
    } catch (error) {
      setVersionHistoryError(error.response?.data?.message || "Failed to rollback version.");
    } finally {
      setRollingBackVersionId("");
    }
  };

  useEffect(() => {
    setValidationErrors((prev) => {
      if (!Object.keys(prev).length) return prev;
      return validatePayload(autosavePayload);
    });
  }, [autosavePayload]);

  useEffect(() => {
    if (!didInitializeSnapshotRef.current) {
      didInitializeSnapshotRef.current = true;
      setLastSubmittedSnapshot(autosaveSnapshot);
      return undefined;
    }

    setAutosaveStatus("scheduled");
    const timer = window.setTimeout(() => {
      try {
        const nextDraft = {
          savedAt: new Date().toISOString(),
          reportId: reportId || "new",
          payload: autosavePayload,
        };
        localStorage.setItem(autosaveKey, JSON.stringify(nextDraft));
        setLocalDraft(nextDraft);
        setLastAutosavedAt(nextDraft.savedAt);
        setRecoveryDismissed(false);
        setAutosaveStatus("saved");
      } catch {
        setAutosaveStatus("failed");
      }
    }, AUTOSAVE_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [autosaveKey, autosavePayload, autosaveSnapshot, reportId]);

  useEffect(() => {
    const handleBeforeUnload = (event) => {
      if (!hasUnsavedChanges) return undefined;
      event.preventDefault();
      event.returnValue = "";
      return "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (!aiGrammarLive || !focusedBlockId || blockAiLoading) return undefined;
    const block = blocks.find((item) => item.id === focusedBlockId);
    const text = stripHtml(block?.content || "");
    if (text.length < 30) return undefined;

    const timer = window.setTimeout(() => {
      scanFocusedBlockGrammar();
    }, 3500);

    return () => window.clearTimeout(timer);
  }, [aiGrammarLive, focusedBlockId, blocks, blockAiLoading]);

  useEffect(() => {
    const handleShortcut = (event) => {
      const targetTag = event.target?.tagName?.toLowerCase();
      const isTyping = ["input", "textarea", "select"].includes(targetTag) || event.target?.isContentEditable;
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        document.querySelector(".report-editor")?.requestSubmit();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === "p") {
        event.preventDefault();
        document.querySelector("[data-editor-preview]")?.click();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        setForm((prev) => ({ ...prev, status: currentRole === "admin" ? "approved" : "pending" }));
        setWorkflowNotice(currentRole === "admin" ? "Status set to Approved. Save to apply." : "Status set to Under Review. Save to apply.");
        return;
      }
      if (isTyping || !event.altKey || !(event.ctrlKey || event.metaKey)) return;
      const shortcutBlocks = {
        "1": "heading",
        "2": "paragraph",
        "3": "image",
        "4": "table",
        "5": "checklist",
      };
      const type = shortcutBlocks[event.key];
      if (type) {
        event.preventDefault();
        updateBlocks([...blocksRef.current, { id: crypto.randomUUID(), type, content: "", inlineImages: [], multiImages: [] }]);
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [currentRole]);

  const analytics = {
    hero: heroImage?.url ? 1 : 0,
    inline: inlineImages.length,
    multi: multiImages.length,
    totalBlocks: blocks.length,
  };

  return (
    <div className="report-wrapper">
      <form className="report-editor" onSubmit={submit}>
        <div className="report-header">
          <div>
            <p className="report-kicker">Authoring Workspace</p>
            <h2>Enterprise {contentLabel} Editor</h2>
            <p className="report-subtitle">Create, enrich, validate, preview, and save {contentType === "news" ? "news" : "report"} drafts from one editor shell.</p>
          </div>
          <div className="report-header-actions">
            <span className={getAutosaveBadgeClass(autosaveStatus)}>Autosave: {autosaveStatus}</span>
            <span className={hasUnsavedChanges ? "health-badge health-badge-yellow" : "health-badge health-badge-green"}>
              {hasUnsavedChanges ? "Unsaved changes" : "No unsaved changes"}
            </span>
            <span className={isPreviewCurrent ? "health-badge health-badge-green" : "health-badge health-badge-yellow"}>
              {isPreviewCurrent ? "Preview reviewed" : "Preview not reviewed"}
            </span>
            <span className={blockConflicts.length ? "health-badge health-badge-red" : "health-badge health-badge-green"}>
              {blockConflicts.length ? `${blockConflicts.length} conflict(s)` : "No conflicts"}
            </span>
            <button type="button" className="report-preview-btn" data-editor-preview onClick={openPublicPreview}>
              Open Public Preview
            </button>
            <button type="submit" className="report-save-btn">
              Save {contentLabel}
            </button>
          </div>
        </div>

        <div className="report-card editor-health-card">
          <div className="report-card-heading">
            <div>
              <p className="report-kicker">Runtime Status</p>
              <h4>Editor Health</h4>
            </div>
            <button type="button" onClick={checkUploadHealth}>
              Recheck Upload Health
            </button>
          </div>
          <div className="editor-health-row">
            <span>Socket</span>
            <strong className={getSocketBadgeClass(socketHealth)}>{socketHealth}</strong>
          </div>
          <div className="editor-health-row">
            <span>Upload Endpoint</span>
            <strong className={getUploadBadgeClass(uploadHealth.status)}>
              {uploadHealth.status}
              {uploadHealth.detail ? ` (${uploadHealth.detail})` : ""}
            </strong>
          </div>
          <div className="editor-health-row">
            <span>Active Mode</span>
            <strong className={getModeBadgeClass(editorMode)}>{editorMode}</strong>
          </div>
          <div className="editor-health-row">
            <span>Autosave Draft</span>
            <strong className={getAutosaveBadgeClass(autosaveStatus)}>{autosaveStatus}</strong>
          </div>
          <div className="editor-health-row">
            <span>Last Local Backup</span>
            <strong>{formatSavedAt(lastAutosavedAt)}</strong>
          </div>
          <div className="editor-health-row">
            <span>Last Manual Save</span>
            <strong>{formatSavedAt(lastManualSavedAt)}</strong>
          </div>
          <div className="editor-health-row">
            <span>Leave Warning</span>
            <strong className={hasUnsavedChanges ? "health-badge health-badge-yellow" : "health-badge health-badge-green"}>
              {hasUnsavedChanges ? "Enabled" : "Clear"}
            </strong>
          </div>
          {hasRecoverableDraft && (
            <div className="draft-recovery draft-recovery-prominent">
              <div>
                <strong>Recover local backup?</strong>
                <span> Saved {formatSavedAt(localDraft.savedAt)}. This may include edits not manually saved to the server.</span>
              </div>
              <div className="draft-recovery-actions">
                <button type="button" onClick={() => applyDraftPayload(localDraft.payload)}>Restore Backup</button>
                <button type="button" onClick={() => setRecoveryDismissed(true)}>Keep Current</button>
                <button type="button" onClick={clearDraft}>Discard Backup</button>
              </div>
            </div>
          )}
        </div>

        <div className="report-card publishing-readiness-card">
          <div className="report-card-heading">
            <div>
              <p className="report-kicker">Publishing Workflow</p>
              <h4>Publishing Readiness</h4>
              <p className="report-subtitle">
                Use this checklist before submitting for approval or publishing to the public site.
              </p>
            </div>
            <div className={failedReadiness.length ? "readiness-score readiness-score-warn" : "readiness-score readiness-score-good"}>
              <strong>{readinessItems.length - failedReadiness.length}/{readinessItems.length}</strong>
              <span>ready</span>
            </div>
          </div>

          <div className="readiness-grid">
            {readinessItems.map((item) => (
              <button
                key={item.key}
                type="button"
                className={item.passed ? "readiness-item readiness-item-pass" : "readiness-item readiness-item-fail"}
                onClick={() => focusField(item.key)}
              >
                <strong>{item.passed ? "Ready" : "Needs work"}</strong>
                <span>{item.label}</span>
                <small>{item.help}</small>
              </button>
            ))}
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-[220px_minmax(0,1fr)]">
            <label>
              <span>Quality Gate Mode</span>
              <select value={qualityGateMode} onChange={(e) => setQualityGateMode(e.target.value)}>
                <option value="strict">Strict publishing gate</option>
                <option value="advisory">Advisory until publish</option>
              </select>
            </label>
            <label>
              <span>Version Save Note</span>
              <input
                placeholder="Example: Added editor fact-check fixes"
                value={versionNote}
                onChange={(e) => setVersionNote(e.target.value)}
              />
            </label>
          </div>

          {!!editorialGate.blockers.length && (
            <div className="workflow-warning">
              <strong>Critical blockers:</strong>{" "}
              {editorialGate.blockers.map((item) => item.label).join(", ")}
            </div>
          )}
          {!!editorialGate.warnings.length && (
            <div className="workflow-notice">
              <strong>Quality warnings:</strong>{" "}
              {editorialGate.warnings.map((item) => item.label).join(", ")}
            </div>
          )}

          <div className="workflow-meta-grid">
            <div>
              <span>Editor identity</span>
              <strong>{currentUser.name}</strong>
            </div>
            <div>
              <span>Current role</span>
              <strong>{currentRole}</strong>
            </div>
            <div>
              <span>Selected status</span>
              <strong>{form.status}</strong>
            </div>
            <div>
              <span>Last preview opened</span>
              <strong>{formatSavedAt(previewReviewedAt)}</strong>
            </div>
            <div>
              <span>Last saved</span>
              <strong>{formatSavedAt(lastManualSavedAt)}</strong>
            </div>
            <div>
              <span>Last status change</span>
              <strong>{formatSavedAt(lastStatusChangedAt)}</strong>
            </div>
          </div>

          {workflowNotice && <div className="workflow-notice">{workflowNotice}</div>}

          {publishNeedsAdmin && (
            <div className="workflow-warning">
              Only admins can approve or publish. Save as draft or pending, then request admin review.
            </div>
          )}
        </div>

        <div className="report-card editor-review-card">
          <div className="report-card-heading">
            <div>
              <p className="report-kicker">Editorial Review</p>
              <h4>Collaboration + Review Comments</h4>
              <p className="report-subtitle">
                Track block-level comments, suggestions, and review completion before approval.
              </p>
            </div>
            <span className={reviewStats.openComments || reviewStats.pendingSuggestions ? "health-badge health-badge-yellow" : "health-badge health-badge-green"}>
              {reviewStats.openComments || reviewStats.pendingSuggestions ? "Review open" : "Review clear"}
            </span>
          </div>
          <div className="review-summary-grid">
            <div>
              <span>Total comments</span>
              <strong>{reviewStats.totalComments}</strong>
            </div>
            <div>
              <span>Open comments</span>
              <strong>{reviewStats.openComments}</strong>
            </div>
            <div>
              <span>Resolved comments</span>
              <strong>{reviewStats.resolvedComments}</strong>
            </div>
            <div>
              <span>Pending suggestions</span>
              <strong>{reviewStats.pendingSuggestions}</strong>
            </div>
            <div>
              <span>Accepted</span>
              <strong>{reviewStats.acceptedSuggestions}</strong>
            </div>
            <div>
              <span>Rejected</span>
              <strong>{reviewStats.rejectedSuggestions}</strong>
            </div>
          </div>
        </div>

        <div className="report-card seo-assistant-card">
          <div className="report-card-heading">
            <div>
              <p className="report-kicker">Intelligence Layer</p>
              <h4>AI Writing + Grammar + SEO Assist</h4>
              <p className="report-subtitle">Generate copy, summarize, rewrite tone, grammar-fix text, and auto-suggest SEO fields.</p>
            </div>
            <button type="button" onClick={() => setAiCommandPaletteOpen((prev) => !prev)}>
              {aiCommandPaletteOpen ? "Close Commands" : "Open Command Palette"}
            </button>
          </div>
          {aiCommandPaletteOpen && (
            <div className="mb-4 rounded-2xl border border-indigo-200 bg-indigo-50 p-3">
              <p className="mb-2 text-xs font-black uppercase tracking-widest text-indigo-700">AI Command Palette</p>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ["scaffold", "Generate from Brief"],
                  ["generate", "Generate Draft"],
                  ["summarize", "Summarize"],
                  ["rewrite", "Rewrite"],
                  ["grammar", "Grammar"],
                  ["seo", "SEO"],
                ].map(([action, label]) => (
                  <button
                    key={`ai-command-${action}`}
                    type="button"
                    onClick={() => runAiCommand(action)}
                    disabled={aiPanel.loading === action || (!enabledAiActions.includes(action) && !["generate", "seo", "scaffold"].includes(action))}
                    className="rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm font-bold text-indigo-800 disabled:opacity-50"
                  >
                    {aiPanel.loading === action ? "Working..." : label}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className="mb-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_280px]">
              <label>
                <span>Generate From Brief</span>
                <textarea
                  placeholder="Paste the assignment brief, source notes, or bullet outline."
                  value={aiScaffoldBrief}
                  onChange={(e) => setAiScaffoldBrief(e.target.value)}
                />
              </label>
              <div className="space-y-2">
                <button type="button" onClick={generateArticleScaffold} disabled={aiPanel.loading === "scaffold"}>
                  {aiPanel.loading === "scaffold" ? "Generating..." : "Create Article Scaffold"}
                </button>
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <input type="checkbox" checked={aiGrammarLive} onChange={(e) => setAiGrammarLive(e.target.checked)} />
                  Live block grammar hooks
                </label>
                <button type="button" onClick={scanFocusedBlockGrammar} disabled={!focusedBlockId || aiGrammarScanning}>
                  {aiGrammarScanning ? "Scanning..." : "Scan Focused Block"}
                </button>
                {focusedBlockId && <p className="text-xs text-slate-500">Focused block: {focusedBlockId.slice(0, 8)}</p>}
              </div>
            </div>
          </div>
          <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-black uppercase tracking-widest text-slate-500">AI Controls</p>
              {aiQuota && <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">Quota {aiQuota.used}/{aiQuota.limit}</span>}
            </div>
            <div className="flex flex-wrap gap-2">
              {["rewrite", "summarize", "grammar", "headline", "bullets"].map((action) => (
                <label key={`ai-toggle-${action}`} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700">
                  <input
                    type="checkbox"
                    checked={enabledAiActions.includes(action)}
                    onChange={(e) =>
                      setEnabledAiActions((prev) =>
                        e.target.checked ? Array.from(new Set([...prev, action])) : prev.filter((item) => item !== action)
                      )
                    }
                    className="mr-2"
                  />
                  {action}
                </label>
              ))}
            </div>
            {currentRole === "admin" && (
              <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm text-slate-900">Admin AI Usage</strong>
                  <button type="button" onClick={fetchAiStats}>Refresh Stats</button>
                </div>
                {aiStatsError && <p className="field-error">{aiStatsError}</p>}
                {aiStats && (
                  <div className="mt-2 grid gap-2 md:grid-cols-3">
                    <div><span className="text-xs text-slate-500">Window</span><strong className="block">{aiStats.window}</strong></div>
                    <div><span className="text-xs text-slate-500">Fallbacks</span><strong className="block">{aiStats.fallbackCount}</strong></div>
                    <div><span className="text-xs text-slate-500">Top Task</span><strong className="block">{aiStats.taskCounts?.[0]?._id || "none"}</strong></div>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="seo-field-grid">
            <label className="seo-field-wide">
              <span>AI Prompt</span>
              <textarea
                placeholder="Describe what you want to generate..."
                value={aiPanel.prompt}
                onChange={(e) => setAiPanel((prev) => ({ ...prev, prompt: e.target.value }))}
              />
            </label>
            <label className="seo-field-wide">
              <span>Source Text (for summarize/rewrite/grammar)</span>
              <textarea
                placeholder="Paste section text or leave empty to use current draft body."
                value={aiPanel.sourceText}
                onChange={(e) => setAiPanel((prev) => ({ ...prev, sourceText: e.target.value }))}
              />
            </label>
            <label>
              <span>Rewrite Tone</span>
              <select value={aiPanel.tone} onChange={(e) => setAiPanel((prev) => ({ ...prev, tone: e.target.value }))}>
                <option value="neutral">Neutral</option>
                <option value="formal">Formal</option>
                <option value="conversational">Conversational</option>
                <option value="urgent">Urgent</option>
              </select>
            </label>
            <label>
              <span>Apply Mode</span>
              <select value={aiPanel.applyMode} onChange={(e) => setAiPanel((prev) => ({ ...prev, applyMode: e.target.value }))}>
                <option value="preview">Preview only</option>
                <option value="richText">Apply to Rich Text</option>
                <option value="summary">Apply to Summary</option>
                <option value="seo">Apply to SEO Fields</option>
              </select>
            </label>
          </div>
          <div className="draft-recovery-actions">
            <button type="button" onClick={() => runAiAction("generate")} disabled={aiPanel.loading === "generate"}>Generate Draft</button>
            <button type="button" onClick={() => runAiAction("summarize")} disabled={aiPanel.loading === "summarize"}>Summarize</button>
            <button type="button" onClick={() => runAiAction("rewrite")} disabled={aiPanel.loading === "rewrite"}>Rewrite Tone</button>
            <button type="button" onClick={() => runAiAction("grammar")} disabled={aiPanel.loading === "grammar"}>Grammar Check</button>
            <button type="button" onClick={() => runAiAction("seo")} disabled={aiPanel.loading === "seo"}>SEO Suggest</button>
          </div>
          {!!aiPanel.error && <p className="field-error">{aiPanel.error}</p>}
          {!!aiPanel.output && (
            <div className="workflow-notice">
              <strong>AI Output</strong>
              <p>{aiPanel.output}</p>
            </div>
          )}
          <div className="report-card-heading">
            <h4>AI Action History</h4>
            <button type="button" onClick={fetchAiHistory}>Refresh</button>
          </div>
          {!aiHistory.length && <p className="text-sm text-slate-500">No AI actions logged yet.</p>}
          {!!aiHistory.length && (
            <div className="version-history-list">
              {aiHistory.slice(0, 10).map((item) => (
                <div key={item._id} className="version-history-item">
                  <div>
                    <strong>{item.task} via {item.source}</strong>
                    <span>{item.user?.name || "Unknown"} ({item.user?.role || "unknown"})</span>
                    <small>
                      {new Date(item.createdAt).toLocaleString()} | apply: {item.applyMode || "preview"}
                      {item.blockId ? ` | block ${item.blockId.slice(0, 8)}` : ""}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="report-card">
          <div className="report-card-heading">
            <div>
              <p className="report-kicker">Review Notifications</p>
              <h4>Notifications + Collaboration Timeline</h4>
            </div>
            <button type="button" onClick={() => {
              setEditorNotifications([]);
              setCollaborationActivity([]);
            }}>
              Clear Feed
            </button>
          </div>
          {!editorNotifications.length && (
            <p className="text-sm text-slate-500">No review notifications yet.</p>
          )}
          {!!editorNotifications.length && (
            <div className="version-history-list">
              {editorNotifications.map((item) => (
                <div key={item.id} className="version-history-item">
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.message}</span>
                    <small>{new Date(item.createdAt).toLocaleString()}</small>
                  </div>
                  <button type="button" onClick={() => setEditorNotifications((prev) => prev.filter((entry) => entry.id !== item.id))}>
                    Dismiss
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <div className="mb-2 flex items-center justify-between">
              <strong className="text-sm text-slate-900">Collaboration Activity</strong>
              <span className="rounded-full bg-white px-2 py-1 text-[10px] font-black uppercase text-slate-500">
                {collaborationActivity.length} event(s)
              </span>
            </div>
            {!collaborationActivity.length && <p className="text-sm text-slate-500">No collaboration activity yet.</p>}
            {!!collaborationActivity.length && (
              <div className="version-history-list">
                {collaborationActivity.slice(0, 12).map((item) => (
                  <div key={item.id} className="version-history-item">
                    <div>
                      <strong>{item.title}</strong>
                      <span>{item.message}</span>
                      <small>
                        {item.actor?.name || "System"} | {new Date(item.createdAt).toLocaleString()}
                        {item.blockId ? ` | block ${item.blockId.slice(0, 8)}` : ""}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {!!blockConflicts.length && (
          <div className="report-card">
            <div className="report-card-heading">
              <div>
                <p className="report-kicker">Conflict Resolution</p>
                <h4>Side-by-Side Block Diff</h4>
                <p className="report-subtitle">Resolve incoming collaboration conflicts before continuing edits.</p>
              </div>
            </div>
            {blockConflicts.map((conflict) => (
              <div key={conflict.id} className="rounded-2xl border border-rose-200 bg-rose-50 p-3">
                <p className="mb-2 text-sm font-bold text-rose-900">
                  {conflict.items.length} conflict block(s) detected at {new Date(conflict.createdAt).toLocaleTimeString()}.
                  {conflict.sourceUser?.name ? ` Source: ${conflict.sourceUser.name}.` : ""}
                </p>
                <div className="grid gap-3 lg:grid-cols-2">
                  {conflict.items.map((item) => (
                    <div key={`${conflict.id}-${item.blockId}`} className="rounded-xl border border-slate-200 bg-white p-3">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-bold uppercase">Block {item.blockId.slice(0, 8)}</span>
                        <span className="text-xs text-slate-500">
                          Local {item.stats.leftWords}w / Incoming {item.stats.rightWords}w / Delta {item.stats.wordDelta}
                        </span>
                      </div>
                      <div className="grid gap-2 md:grid-cols-2">
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                          <p className="text-[11px] font-bold uppercase text-slate-600">Local</p>
                          <div className="max-h-44 overflow-auto">
                            <WordDiffText parts={item.diff?.local || getWordDiff(item.local.content || "", item.incoming.content || "").local} />
                          </div>
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2">
                          <p className="text-[11px] font-bold uppercase text-slate-600">
                            Incoming {item.sourceUser?.name ? `from ${item.sourceUser.name}` : ""}
                          </p>
                          <div className="max-h-44 overflow-auto">
                            <WordDiffText parts={item.diff?.incoming || getWordDiff(item.local.content || "", item.incoming.content || "").incoming} />
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" onClick={() => resolveConflictItem(conflict, item.blockId, "local")} className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-bold">
                          Keep This Local
                        </button>
                        <button type="button" onClick={() => resolveConflictItem(conflict, item.blockId, "incoming")} className="rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-[11px] font-bold text-sky-700">
                          Use This Incoming
                        </button>
                        <button type="button" onClick={() => resolveConflictItem(conflict, item.blockId, "merge")} className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700">
                          Merge This Block
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" onClick={() => resolveConflictKeepLocal(conflict)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700">
                    Keep Local
                  </button>
                  <button type="button" onClick={() => resolveConflictUseIncoming(conflict)} className="rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700">
                    Use Incoming
                  </button>
                  <button type="button" onClick={() => resolveConflictMerge(conflict)} className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
                    Merge Both
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {!!Object.keys(validationErrors).length && (
          <div className="report-validation-summary">
            <strong>{Object.keys(validationErrors).length} issue(s) need attention before save.</strong>
            {Object.entries(validationGroups).map(([group, items]) => (
              <div key={group} className="validation-group">
                <span>{group}</span>
                {items.map((item) => (
                  <button key={`${item.field}-${item.message}`} type="button" onClick={() => focusField(item.field)}>
                    {item.message}
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}

        <div className="report-card">
          <div className="field-with-count">
          <BanglaField
            as="input"
            placeholder="Title"
            value={form.title}
            className={validationErrors.title || fieldErrors.title ? "input-error" : ""}
            onBlur={() => blur("title")}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                title: e.target.value,
                slug: prev.slug ? prev.slug : makeSlug(e.target.value),
              }))
            }
          />
          {(() => {
            const ci = charInfo("title");
            if (!ci) return null;
            return <span className={`char-count ${ci.warn ? "char-count-warn" : ""}`}>{ci.len}/{ci.max}</span>;
          })()}
          {(validationErrors.title || fieldErrors.title) && <p className="field-error">{validationErrors.title || fieldErrors.title}</p>}
          </div>
          <input
            placeholder="Custom URL Slug"
            value={form.slug}
            onChange={(e) => setForm((prev) => ({ ...prev, slug: makeSlug(e.target.value) }))}
          />
          <BanglaField
            as="input"
            placeholder="Subtitle"
            value={form.subtitle}
            onChange={(e) => setForm((prev) => ({ ...prev, subtitle: e.target.value }))}
          />
          <div className="field-with-count">
          <BanglaField
            as="textarea"
            placeholder="Summary"
            value={form.summary}
            className={validationErrors.summary || fieldErrors.summary ? "input-error" : ""}
            onBlur={() => blur("summary")}
            onChange={(e) => setForm((prev) => ({ ...prev, summary: e.target.value }))}
          />
          {(() => {
            const ci = charInfo("summary");
            if (!ci) return null;
            return <span className={`char-count ${ci.warn ? "char-count-warn" : ""}`}>{ci.len}/{ci.max}</span>;
          })()}
          {(validationErrors.summary || fieldErrors.summary) && <p className="field-error">{validationErrors.summary || fieldErrors.summary}</p>}
          </div>
        </div>

        <div className="report-card">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Category Mapping
                </p>
                <h4 className="text-base font-bold text-slate-950">
                  {selectedCategory?.name || "Choose a parent category"}
                </h4>
              </div>
              {form.category && (
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {filteredSub.length} subcategories
                </span>
              )}
            </div>

          <select
            value={form.category}
            className={validationErrors.category || fieldErrors.category ? "input-error" : ""}
            onBlur={() => blur("category")}
            onChange={(e) =>
              setForm((prev) => ({
                ...prev,
                category: e.target.value,
                subCategory: "",
              }))
            }
          >
            <option value="">Select Category</option>
            {categories.map((category) => (
              <option key={category._id} value={category._id}>
                {category.name}
              </option>
            ))}
          </select>
          {(validationErrors.category || fieldErrors.category) && <p className="field-error">{validationErrors.category || fieldErrors.category}</p>}

          <select
            value={form.subCategory}
            disabled={!filteredSub.length}
            onChange={(e) => setForm((prev) => ({ ...prev, subCategory: e.target.value }))}
          >
            <option value="">Select Sub Category</option>
            {filteredSub.map((subCategory) => (
              <option key={subCategory._id} value={subCategory._id}>
                {subCategory.name}
              </option>
            ))}
          </select>

            {form.category && (
              <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Click to select a subcategory
                </p>
                {filteredSub.length ? (
                  <div className="flex flex-wrap gap-2">
                    {filteredSub.map((subCategory) => {
                      const active = form.subCategory === subCategory._id;
                      return (
                        <button
                          key={`sub-pill-${subCategory._id}`}
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({ ...prev, subCategory: subCategory._id }))
                          }
                          className={[
                            "rounded-full border px-3 py-1.5 text-xs font-semibold transition-all",
                            active
                              ? "border-slate-900 bg-slate-900 text-white shadow-sm"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-100",
                          ].join(" ")}
                        >
                          {subCategory.name}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-slate-500">
                    No subcategories found for this parent category yet.
                  </p>
                )}
              </div>
            )}
          </div>

          <input
            placeholder="Location"
            value={form.location}
            onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
          />

          <select
            value={form.status}
            className={validationErrors.status ? "input-error" : ""}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, status: e.target.value }));
              setLastStatusChangedAt(new Date().toISOString());
            }}
          >
            {statusOptions.includes(form.status) ? null : (
              <option value={form.status}>
                {form.status.charAt(0).toUpperCase() + form.status.slice(1)}
              </option>
            )}
              {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
              </option>
            ))}
          </select>
          {validationErrors.status && <p className="field-error">{validationErrors.status}</p>}
          {currentRole !== "admin" && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-700">
              Admin approval is required before this {contentType === "news" ? "news item" : "report"} can be published.
            </p>
          )}
        </div>

        <div className="report-card">
          <ImageUploader label="Hero Image" value={heroImage} onChange={setHeroImage} />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => insertImageIntoBlocks(heroImage, "inline")}
              disabled={!heroImage?.url}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-40"
            >
              Insert hero image into editor
            </button>
            <button
              type="button"
              onClick={() => insertImageIntoBlocks(heroImage, "gallery")}
              disabled={!heroImage?.url}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-40"
            >
              Insert as gallery block
            </button>
            <button
              type="button"
              onClick={() => setShowImageInsertionModal(true)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"
            >
              Insert image from file or URL
            </button>
          </div>
          <InlineImages images={inlineImages} setImages={setInlineImages} />
          <MultiImageUploader images={multiImages} setImages={setMultiImages} />
        </div>

        <div className="report-card media-library-card">
          <div className="report-card-heading">
            <div>
              <p className="report-kicker">Media Library</p>
              <h4>Reusable Uploaded Assets</h4>
              <p className="report-subtitle">Search existing media and attach without re-uploading files.</p>
            </div>
          </div>
          {!!mediaLibraryAssets.length && (
            <div className="media-library-grid">
              {mediaLibraryAssets.slice(0, 12).map((asset) => (
                <div key={asset._id} className="media-library-item">
                  <img src={asset.url} alt={asset.alt || ""} />
                  <small>{asset.filename || asset.alt || "Image"}</small>
                </div>
              ))}
            </div>
          )}
          <div className="flex gap-2 mt-3">
            <button
              type="button"
              onClick={() => setShowMediaPicker(true)}
              className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-700"
            >
              Open Media Library
            </button>
            <button
              type="button"
              onClick={() => fetchMediaLibrary(mediaLibraryQuery)}
              className="px-4 py-2 border border-slate-300 text-sm rounded-lg hover:bg-slate-50"
            >
              Refresh
            </button>
          </div>
        </div>

        <div className="report-card version-history-card">
          <div className="report-card-heading">
            <div>
              <p className="report-kicker">Version Control</p>
              <h4>Version History</h4>
              <p className="report-subtitle">Snapshot timeline with changed fields and rollback support.</p>
            </div>
            <button type="button" onClick={fetchVersionHistory} disabled={!reportId}>
              Refresh
            </button>
          </div>
          {!reportId && (
            <p className="text-sm text-slate-500">
              Save this {contentType === "news" ? "news draft" : "report draft"} once to activate version history and rollback.
            </p>
          )}
          {versionHistoryLoading && <p className="text-sm text-slate-500">Loading version history...</p>}
          {versionHistoryError && <p className="field-error">{versionHistoryError}</p>}
          {!!reportId && !versionHistoryLoading && !versionHistory.length && (
            <p className="text-sm text-slate-500">No versions tracked yet.</p>
          )}
          {!!versionHistory.length && (
            <div className="version-history-list">
              {versionHistory.map((version) => (
                <div key={version._id} className="version-history-item">
                  <div>
                    <strong>v{version.version} - {version.action}</strong>
                    <span>{new Date(version.createdAt).toLocaleString()} | {version.actor?.name || "Unknown"} ({version.actor?.role || "unknown"})</span>
                    <small>{version.source || "manual"} | {version.note || "No save note"}</small>
                    <small>
                      Changed: {(version.diff?.changedFields || []).length ? version.diff.changedFields.join(", ") : "none"}
                    </small>
                  </div>
                  <button
                    type="button"
                    onClick={() => rollbackToVersion(version._id)}
                    disabled={rollingBackVersionId === version._id}
                  >
                    {rollingBackVersionId === version._id ? "Rolling back..." : "Rollback"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="report-card media-asset-card">
          <div className="report-card-heading">
            <div>
              <p className="report-kicker">Asset Management</p>
              <h4>Media Asset Manager</h4>
              <p className="report-subtitle">
                Validate image metadata for SEO, accessibility, licensing, and reuse.
              </p>
            </div>
            <div className={mediaAnalysis.altScore >= 90 ? "seo-score seo-score-good" : mediaAnalysis.altScore >= 60 ? "seo-score seo-score-warn" : "seo-score seo-score-bad"}>
              <strong>{mediaAnalysis.altScore}</strong>
              <span>alt score</span>
            </div>
          </div>

          <div className="media-summary-grid">
            <div>
              <span>Total images</span>
              <strong>{mediaAnalysis.assets.length}</strong>
            </div>
            <div>
              <span>Missing alt</span>
              <strong>{mediaAnalysis.missingAlt.length}</strong>
            </div>
            <div>
              <span>Missing credit/source</span>
              <strong>{mediaAnalysis.missingCredit.length}</strong>
            </div>
            <div>
              <span>Missing license</span>
              <strong>{mediaAnalysis.missingLicense.length}</strong>
            </div>
            <div>
              <span>Duplicate URLs</span>
              <strong>{mediaAnalysis.duplicates.length}</strong>
            </div>
          </div>

          <div className="media-candidate-grid">
            <div>
              <span>Social/OG image candidate</span>
              <strong>{mediaAnalysis.socialImage?.caption || mediaAnalysis.socialImage?.url || "No image selected"}</strong>
            </div>
            <div>
              <span>Thumbnail candidate</span>
              <strong>{mediaAnalysis.thumbnailImage?.caption || mediaAnalysis.thumbnailImage?.url || "No image selected"}</strong>
            </div>
          </div>

          {!!mediaAnalysis.assets.length && (
            <div className="media-asset-list">
              {mediaAnalysis.assets.map((asset, index) => (
                <div key={`${asset.url}-${index}`} className="media-asset-row">
                  <img src={asset.url} alt={asset.alt || ""} />
                  <div>
                    <strong>{asset.location}</strong>
                    <span>{asset.role} | {asset.alignment || "center"} | focal {asset.focalPoint || "center"}</span>
                    <small>{asset.alt || "Missing alt text"} | {asset.credit || asset.sourceUrl || "Missing credit/source"} | {asset.license || "Missing license"}</small>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!!(mediaAnalysis.missingAlt.length || mediaAnalysis.duplicates.length) && (
            <div className="workflow-warning">
              {mediaAnalysis.missingAlt.length ? `${mediaAnalysis.missingAlt.length} image(s) need alt text. ` : ""}
              {mediaAnalysis.duplicates.length ? `${mediaAnalysis.duplicates.length} duplicate image URL reference(s) found.` : ""}
            </div>
          )}
        </div>

        <div className="report-card">
          <TagSelector value={tags} onChange={setTags} />
        </div>

        <div className="report-card seo-assistant-card">
          <div className="report-card-heading">
            <div>
              <p className="report-kicker">Search Visibility</p>
              <h4>SEO Assistant</h4>
              <p className="report-subtitle">Live checks for keyword use, snippets, slug readability, and social preview readiness.</p>
            </div>
            <div className={`seo-score ${seoAnalysis.score >= 75 ? "seo-score-good" : seoAnalysis.score >= 45 ? "seo-score-warn" : "seo-score-bad"}`}>
              <strong>{seoAnalysis.score}</strong>
              <span>/100</span>
            </div>
          </div>

          <div className="seo-field-grid">
            <label>
              <span>Focus Keyword</span>
              <input
                placeholder="Example: climate finance"
                value={form.seoFocusKeyword}
                onChange={(e) => setForm((prev) => ({ ...prev, seoFocusKeyword: e.target.value }))}
              />
            </label>
            <label>
              <span>SEO Title ({seoAnalysis.title.length}/65)</span>
              <BanglaField
                as="input"
                  placeholder="SEO Title (recommended 45–65 characters)"
                  value={form.seoTitle}
                  className={validationErrors.seoTitle || fieldErrors.seoTitle ? "input-error" : ""}
                  onBlur={() => blur("seoTitle")}
                  onChange={(e) => setForm((prev) => ({ ...prev, seoTitle: e.target.value }))}
                />
                {(() => {
                  const ci = charInfo("seoTitle");
                  if (!ci) return null;
                  return <span className={`char-count ${ci.warn ? "char-count-warn" : ""}`}>{ci.len}/{ci.max}</span>;
                })()}
                {(validationErrors.seoTitle || fieldErrors.seoTitle) && <p className="field-error">{validationErrors.seoTitle || fieldErrors.seoTitle}</p>}
            </label>
            <label className="seo-field-wide">
              <span>SEO Description ({seoAnalysis.description.length}/160)</span>
              <BanglaField
                as="textarea"
                  placeholder="Meta description (recommended 120–160 characters)"
                  value={form.seoDesc}
                  className={validationErrors.seoDesc || fieldErrors.seoDesc ? "input-error" : ""}
                  onBlur={() => blur("seoDesc")}
                  onChange={(e) => setForm((prev) => ({ ...prev, seoDesc: e.target.value }))}
                />
                {(() => {
                  const ci = charInfo("seoDesc");
                  if (!ci) return null;
                  return <span className={`char-count ${ci.warn ? "char-count-warn" : ""}`}>{ci.len}/{ci.max}</span>;
                })()}
                {(validationErrors.seoDesc || fieldErrors.seoDesc) && <p className="field-error">{validationErrors.seoDesc || fieldErrors.seoDesc}</p>}
            </label>
            <label className="seo-field-wide">
              <span>Secondary Keywords</span>
              <input
                placeholder="SEO Keywords"
                value={form.seoKeywords}
                onChange={(e) => setForm((prev) => ({ ...prev, seoKeywords: e.target.value }))}
              />
            </label>
            <label className="seo-field-wide">
              <span>Target Search Keywords</span>
              <input
                placeholder="Primary query, long-tail phrase, local keyword"
                value={form.seoTargetKeywords}
                onChange={(e) => setForm((prev) => ({ ...prev, seoTargetKeywords: e.target.value }))}
              />
            </label>
            <label>
              <span>Canonical URL</span>
              <input
                placeholder="https://example.com/reports/story"
                value={form.seoCanonicalUrl}
                onChange={(e) => setForm((prev) => ({ ...prev, seoCanonicalUrl: e.target.value }))}
              />
            </label>
            <label>
              <span>Robots</span>
              <select
                value={form.seoRobots}
                onChange={(e) => setForm((prev) => ({ ...prev, seoRobots: e.target.value }))}
              >
                <option value="index,follow">index, follow</option>
                <option value="noindex,follow">noindex, follow</option>
                <option value="index,nofollow">index, nofollow</option>
                <option value="noindex,nofollow">noindex, nofollow</option>
              </select>
            </label>
            <label>
              <span>Schema Type</span>
              <select
                value={form.seoSchemaType}
                onChange={(e) => setForm((prev) => ({ ...prev, seoSchemaType: e.target.value }))}
              >
                <option value="NewsArticle">NewsArticle</option>
                <option value="ReportageNewsArticle">ReportageNewsArticle</option>
                <option value="Article">Article</option>
                <option value="BlogPosting">BlogPosting</option>
              </select>
            </label>
            <label>
              <span>Article Section</span>
              <input
                placeholder="Politics, Business, Sport"
                value={form.seoArticleSection}
                onChange={(e) => setForm((prev) => ({ ...prev, seoArticleSection: e.target.value }))}
              />
            </label>
            <label>
              <span>Author Profile</span>
              <select
                value={form.seoAuthorProfileId || ""}
                onChange={(e) => handleAuthorProfileChange(e.target.value)}
              >
                <option value="">Select an author profile</option>
                {seoProfileOptions.authors.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {formatProfileOptionLabel(profile, "Author")}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Publisher Profile</span>
              <select
                value={form.seoPublisherProfileId || ""}
                onChange={(e) => handlePublisherProfileChange(e.target.value)}
              >
                <option value="">Select a publisher profile</option>
                {seoProfileOptions.publishers.map((profile) => (
                  <option key={profile.id} value={profile.id}>
                    {formatProfileOptionLabel(profile, "Publisher")}
                  </option>
                ))}
              </select>
            </label>
            <div className="seo-field-wide flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setShowSeoIdentityOverrides((prev) => !prev)}>
                {showSeoIdentityOverrides ? "Hide manual identity overrides" : "Show manual identity overrides"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (form.seoAuthorProfileId) handleAuthorProfileChange(form.seoAuthorProfileId);
                  if (form.seoPublisherProfileId) handlePublisherProfileChange(form.seoPublisherProfileId);
                }}
              >
                Refresh from selected profiles
              </button>
              {seoProfileOptions.loading && <span className="health-badge health-badge-yellow">Loading profiles...</span>}
              {seoProfileOptions.error && <span className="health-badge health-badge-red">{seoProfileOptions.error}</span>}
            </div>
            {selectedAuthorProfile && (
              <div className="seo-field-wide rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
                Author source: <strong>{selectedAuthorProfile.name}</strong>
                {selectedAuthorProfile.email ? ` · ${selectedAuthorProfile.email}` : ""}
                {selectedAuthorProfile.role ? ` · ${selectedAuthorProfile.role}` : ""}
              </div>
            )}
            {selectedPublisherProfile && (
              <div className="seo-field-wide rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
                Publisher source: <strong>{selectedPublisherProfile.name}</strong>
                {selectedPublisherProfile.organization ? ` · ${selectedPublisherProfile.organization}` : ""}
                {selectedPublisherProfile.websiteUrl ? ` · ${selectedPublisherProfile.websiteUrl}` : ""}
              </div>
            )}
            {showSeoIdentityOverrides && (
              <>
                <label>
                  <span>Author Name Override</span>
                  <input
                    placeholder="Reporter name"
                    value={form.seoAuthorName}
                    onChange={(e) => setForm((prev) => ({ ...prev, seoAuthorName: e.target.value }))}
                  />
                </label>
                <label>
                  <span>Publisher Name Override</span>
                  <input
                    placeholder="News Online"
                    value={form.seoPublisherName}
                    onChange={(e) => setForm((prev) => ({ ...prev, seoPublisherName: e.target.value }))}
                  />
                </label>
                <label className="seo-field-wide">
                  <span>Publisher Logo URL</span>
                  <input
                    placeholder="https://example.com/logo.png"
                    value={form.seoPublisherLogo}
                    onChange={(e) => setForm((prev) => ({ ...prev, seoPublisherLogo: e.target.value }))}
                  />
                </label>
              </>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => setShowSeoAdvancedFields((prev) => !prev)}>
              {showSeoAdvancedFields ? "Hide advanced SEO fields" : "Show advanced SEO fields"}
            </button>
          </div>

          {showSeoAdvancedFields && (
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="seo-field-grid">
                <label>
                  <span>OG Title</span>
                  <input value={form.seoOgTitle || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoOgTitle: e.target.value }))} />
                </label>
                <label>
                  <span>OG Description</span>
                  <input value={form.seoOgDescription || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoOgDescription: e.target.value }))} />
                </label>
                <label>
                  <span>OG Image Alt</span>
                  <input value={form.seoOgImageAlt || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoOgImageAlt: e.target.value }))} />
                </label>
                <label>
                  <span>Twitter Title</span>
                  <input value={form.seoTwitterTitle || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoTwitterTitle: e.target.value }))} />
                </label>
                <label>
                  <span>Twitter Description</span>
                  <input value={form.seoTwitterDescription || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoTwitterDescription: e.target.value }))} />
                </label>
                <label>
                  <span>Twitter Image Alt</span>
                  <input value={form.seoTwitterImageAlt || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoTwitterImageAlt: e.target.value }))} />
                </label>
                <label>
                  <span>Image Title</span>
                  <input value={form.seoImageTitle || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoImageTitle: e.target.value }))} />
                </label>
                <label>
                  <span>Image Caption</span>
                  <input value={form.seoImageCaption || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoImageCaption: e.target.value }))} />
                </label>
                <label>
                  <span>Image Description</span>
                  <input value={form.seoImageDescription || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoImageDescription: e.target.value }))} />
                </label>
                <label>
                  <span>Image Alt</span>
                  <input value={form.seoImageAlt || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoImageAlt: e.target.value }))} />
                </label>
                <label>
                  <span>Social Alt Text</span>
                  <input value={form.seoSocialAltText || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoSocialAltText: e.target.value }))} />
                </label>
                <label>
                  <span>Copyright Owner</span>
                  <input value={form.seoCopyrightOwner || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoCopyrightOwner: e.target.value }))} />
                </label>
                <label>
                  <span>Copyright URL</span>
                  <input value={form.seoCopyrightUrl || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoCopyrightUrl: e.target.value }))} />
                </label>
                <label>
                  <span>License Name</span>
                  <input value={form.seoLicenseName || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoLicenseName: e.target.value }))} />
                </label>
                <label>
                  <span>License URL</span>
                  <input value={form.seoLicenseUrl || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoLicenseUrl: e.target.value }))} />
                </label>
                <label>
                  <span>Rights Usage Terms</span>
                  <input value={form.seoRightsUsageTerms || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoRightsUsageTerms: e.target.value }))} />
                </label>
                <label>
                  <span>Location Label</span>
                  <input value={form.seoLocationLabel || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoLocationLabel: e.target.value }))} />
                </label>
                <label>
                  <span>Language</span>
                  <input value={form.seoLanguage || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoLanguage: e.target.value }))} />
                </label>
                <label>
                  <span>Country</span>
                  <input value={form.seoCountry || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoCountry: e.target.value }))} />
                </label>
                <label>
                  <span>Region</span>
                  <input value={form.seoRegion || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoRegion: e.target.value }))} />
                </label>
                <label>
                  <span>City</span>
                  <input value={form.seoCity || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoCity: e.target.value }))} />
                </label>
                <label>
                  <span>Latitude</span>
                  <input value={form.seoLatitude || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoLatitude: e.target.value }))} />
                </label>
                <label>
                  <span>Longitude</span>
                  <input value={form.seoLongitude || ""} onChange={(e) => setForm((prev) => ({ ...prev, seoLongitude: e.target.value }))} />
                </label>
                <label>
                  <span>Include in Sitemap</span>
                  <select value={String(form.seoIncludeInSitemap)} onChange={(e) => setForm((prev) => ({ ...prev, seoIncludeInSitemap: e.target.value === "true" }))}>
                    <option value="true">true</option>
                    <option value="false">false</option>
                  </select>
                </label>
                <label>
                  <span>Allow Indexing</span>
                  <select value={String(form.seoAllowIndexing)} onChange={(e) => setForm((prev) => ({ ...prev, seoAllowIndexing: e.target.value === "true" }))}>
                    <option value="true">true</option>
                    <option value="false">false</option>
                  </select>
                </label>
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setShowSeoAiFields((prev) => !prev)}>
              {showSeoAiFields ? "Hide AI Generated Fields" : "Show AI Generated Fields"}
            </button>
            <button type="button" onClick={() => runAiAction("seo")} disabled={aiPanel.loading === "seo"}>
              {aiPanel.loading === "seo" ? "Generating SEO..." : "Generate AI SEO"}
            </button>
            <button
              type="button"
              onClick={() => seoAiSuggestion && setForm((prev) => applySeoAiResultToForm(prev, seoAiSuggestion))}
              disabled={!seoAiSuggestion}
            >
              Apply AI SEO
            </button>
            <button type="button" onClick={() => setSeoAiSuggestion(null)} disabled={!seoAiSuggestion}>
              Clear AI SEO
            </button>
          </div>

          {showSeoAiFields && (
            <div className="mt-4 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="report-kicker">AI Generated SEO Fields</p>
                  <p className="report-subtitle">These values are generated from the article content, location, and search intent. Review before applying.</p>
                </div>
                <span className="health-badge health-badge-green">
                  {seoAiSuggestion?.ai_provider ? `Provider: ${seoAiSuggestion.ai_provider}` : "No AI suggestion yet"}
                </span>
              </div>
              <div className="seo-field-grid mt-4">
                <label>
                  <span>Meta Title</span>
                  <input readOnly value={seoAiSuggestion?.metaTitle || seoAiSuggestion?.title || ""} />
                </label>
                <label>
                  <span>Meta Description</span>
                  <input readOnly value={seoAiSuggestion?.metaDescription || seoAiSuggestion?.description || ""} />
                </label>
                <label>
                  <span>Focus Keyword</span>
                  <input readOnly value={seoAiSuggestion?.focusKeyword || ""} />
                </label>
                <label>
                  <span>OG Title</span>
                  <input readOnly value={seoAiSuggestion?.ogTitle || ""} />
                </label>
                <label>
                  <span>OG Description</span>
                  <input readOnly value={seoAiSuggestion?.ogDescription || ""} />
                </label>
                <label>
                  <span>Twitter Title</span>
                  <input readOnly value={seoAiSuggestion?.twitterTitle || ""} />
                </label>
                <label>
                  <span>Twitter Description</span>
                  <input readOnly value={seoAiSuggestion?.twitterDescription || ""} />
                </label>
                <label>
                  <span>Image Alt</span>
                  <input readOnly value={seoAiSuggestion?.imageAlt || seoAiSuggestion?.altText || ""} />
                </label>
                <label>
                  <span>Canonical URL</span>
                  <input readOnly value={seoAiSuggestion?.canonicalUrl || ""} />
                </label>
                <label>
                  <span>Publisher</span>
                  <input readOnly value={seoAiSuggestion?.publisher || seoAiSuggestion?.publisherName || ""} />
                </label>
                <label>
                  <span>Copyright Owner</span>
                  <input readOnly value={seoAiSuggestion?.copyrightOwner || ""} />
                </label>
                <label>
                  <span>License URL</span>
                  <input readOnly value={seoAiSuggestion?.licenseUrl || ""} />
                </label>
                <label className="seo-field-wide">
                  <span>Search Phrases</span>
                  <input readOnly value={(seoAiSuggestion?.searchPhrases || seoAiSuggestion?.search_phrases || []).join(", ")} />
                </label>
              </div>
            </div>
          )}

          <div className="seo-preview-grid">
            <div className="seo-google-preview">
              <p className="seo-preview-url">news-online.local/{contentType}s/{seoAnalysis.slug || "story-slug"}</p>
              <h5>{seoAnalysis.title || form.title || "Search result title preview"}</h5>
              <p>{seoAnalysis.description || form.summary || "Meta description preview will appear here as you write."}</p>
            </div>
            <div className="seo-social-preview">
              <div className="seo-social-image">
                {mediaAnalysis.socialImage?.url ? <img src={mediaAnalysis.socialImage.url} alt={mediaAnalysis.socialImage.alt || ""} /> : <span>Social Image</span>}
              </div>
              <div>
                <p className="seo-preview-url">Social preview</p>
                <h5>{seoAnalysis.title || form.title || "Social title preview"}</h5>
                <p>{seoAnalysis.description || form.summary || "Social description preview will appear here."}</p>
              </div>
            </div>
          </div>

          <div className="seo-check-grid">
            {seoAnalysis.checks.map((check) => (
              <div key={check.label} className={check.passed ? "seo-check seo-check-pass" : "seo-check seo-check-fail"}>
                <strong>{check.passed ? "Pass" : "Fix"}</strong>
                <span>{check.label}</span>
                <small>{check.help}</small>
              </div>
            ))}
          </div>

          <div className="seo-meta-row">
            <span>Sanitized slug: <strong>{seoAnalysis.slug || "Add a title to generate slug"}</strong></span>
            <span>Focus keyword count: <strong>{seoAnalysis.keywordCount}</strong></span>
            <span>Structured data: <strong>{form.seoSchemaType || "NewsArticle"}</strong></span>
            <span>Robots: <strong>{form.seoRobots || "index,follow"}</strong></span>
          </div>

          <DatePicker
            selected={form.publishDate}
            onChange={(date) => setForm((prev) => ({ ...prev, publishDate: date }))}
            showTimeSelect
            dateFormat="Pp"
          />
        </div>

        <div className="report-card">
          <h4>Live Updates</h4>
          {liveUpdates.map((update, index) => (
            <div key={`live-${index}`} style={{ display: "flex", gap: 8 }}>
              <input
                placeholder="Time"
                value={update.time}
                onChange={(e) => updateLiveUpdate(index, { time: e.target.value })}
              />
              <input
                placeholder="Content"
                value={update.content}
                onChange={(e) => updateLiveUpdate(index, { content: e.target.value })}
              />
              <button type="button" onClick={() => removeLiveUpdate(index)}>
                Remove
              </button>
            </div>
          ))}
          <button type="button" onClick={addLiveUpdate}>
            + Add Live Update
          </button>
        </div>

        <div className="report-card block-editor-container">
          <div className="report-card-heading">
            <div>
              <p className="report-kicker">Story Composition</p>
              <h4>Blocks + Rich Text</h4>
            </div>
            {validationErrors.content && <span className="field-error">{validationErrors.content}</span>}
          </div>
          <Suspense fallback={<div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">Loading structured editor...</div>}>
            <BlockEditor
              blocks={blocks}
              setBlocks={updateBlocks}
              comments={commentsByBlock}
              addComment={addComment}
              resolveComment={resolveComment}
              suggestions={suggestionsByBlock}
              addSuggestion={addSuggestion}
              updateSuggestionStatus={updateSuggestionStatus}
              activeUsers={activeUsersByBlock}
              mediaLibraryAssets={mediaLibraryAssets}
              availableAssignees={availableAssignees}
              onNotify={pushNotification}
              onBlockAiAction={runBlockAiAction}
              aiLoadingBlockId={blockAiLoading}
              onBlockFocus={handleBlockFocus}
              grammarSuggestionsByBlock={aiGrammarSuggestionsByBlock}
              onApplyGrammarSuggestion={applyGrammarSuggestion}
              onDismissGrammarSuggestion={dismissGrammarSuggestion}
              enabledAiActions={enabledAiActions}
            />
          </Suspense>
          <Suspense fallback={<div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">Loading rich text editor...</div>}>
            <RichTextEditor
              value={richText}
              onChange={handleRichTextChange}
              placeholder="Write additional story text..."
              onModeChange={setEditorMode}
            />
          </Suspense>
        </div>
      </form>

      <div className="report-preview">
        <div className="preview-toolbar">
            <div>
              <p className="report-kicker">Public Story Preview</p>
            <h3>Live Preview</h3>
          </div>
          <div className="preview-status-stack">
            <span className={getAutosaveBadgeClass(autosaveStatus)}>{autosaveStatus}</span>
            <span className={hasUnsavedChanges ? "health-badge health-badge-yellow" : "health-badge health-badge-green"}>
              {hasUnsavedChanges ? "Unsaved" : "Saved"}
            </span>
          </div>
        </div>
        <h2>{form.title}</h2>
        <h4>{form.subtitle}</h4>
        <p>{form.summary}</p>

        {heroImage?.url && <img src={heroImage.url} alt={heroImage.alt || ""} />}

        <div dangerouslySetInnerHTML={{ __html: blocksToHtml(blocks) }} />
        <div dangerouslySetInnerHTML={{ __html: richText }} />

        <h4>Live Updates</h4>
        {liveUpdates.map((update, index) => (
          <p key={`preview-live-${index}`}>
            <strong>{update.time}</strong>: {update.content}
          </p>
        ))}

        <h4>Analytics</h4>
        <p>Hero: {analytics.hero}</p>
        <p>Inline: {analytics.inline}</p>
        <p>Gallery: {analytics.multi}</p>
        <p>Total Blocks: {analytics.totalBlocks}</p>

        <CollaborativeCursor activeUsers={activeUsersByBlock.global || {}} />
      </div>

      <ImageInsertionModal
        isOpen={showImageInsertionModal}
        onClose={() => setShowImageInsertionModal(false)}
        onInsert={(image) => {
          const seoImage = image?.data || image || {};
          insertImageIntoBlocks({
            url: seoImage.image_url || seoImage.imageUrl || seoImage.image || seoImage.cloudinary_secure_url || seoImage.cloudinary_secureUrl || seoImage.url,
            caption: seoImage.caption || seoImage.image_caption || "",
            alt: seoImage.alt || seoImage.alt_text || seoImage.image_alt || "",
            credit: seoImage.credit || seoImage.author || seoImage.publisher || "",
            sourceUrl: seoImage.source_url || seoImage.sourceUrl || "",
            license: seoImage.license || seoImage.license_name || "",
            role: seoImage.role || "inline",
          }, seoImage.role || "inline");
        }}
      />

      <MediaPickerModal
        isOpen={showMediaPicker}
        onClose={() => setShowMediaPicker(false)}
        onSelect={(asset) => {
          if (!asset) return;
          const img = {
            url: asset.url,
            caption: asset.caption || "",
            alt: asset.alt || "",
            credit: asset.credit || "",
            sourceUrl: asset.sourceUrl || "",
            license: asset.license || "",
            role: "inline",
            id: crypto.randomUUID(),
          };
          setHeroImage((prev) => prev?.url ? prev : { ...img, role: "hero" });
          setInlineImages((prev) => [...prev, { ...img, role: "inline" }]);
        }}
      />

      {pendingPublishPayload && (
        <div className="publish-modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirm publish">
          <div className="publish-modal">
            <p className="report-kicker">Final Confirmation</p>
            <h3>Publish this {contentType === "news" ? "news item" : "report"}?</h3>
            <p>
              This will save the draft with status <strong>published</strong>. Public visibility still depends on backend/public query rules.
            </p>
            {publishWarnings.length ? (
              <div className="publish-warning-list">
                <strong>Review before publishing:</strong>
                {publishWarnings.map((warning) => (
                  <span key={warning}>{warning}</span>
                ))}
              </div>
            ) : (
              <div className="publish-ready-message">All publishing readiness checks passed.</div>
            )}
            <div className="publish-modal-actions">
              <button type="button" onClick={() => setPendingPublishPayload(null)}>
                Cancel
              </button>
              <button type="button" className="report-save-btn" onClick={() => finalizeSubmit(pendingPublishPayload)}>
                Confirm Publish
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
