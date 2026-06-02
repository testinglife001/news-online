import { useEffect, useState } from "react";
import { Save, Globe, Share2, Code, FileText, Image } from "lucide-react";
import axiosInstance from "../../../config/axiosConfig";
import { SettingsSkeleton } from "../../../components/ui/Skeleton";

const tabs = [
  { id: "general", label: "General", icon: Globe },
  { id: "social", label: "Social Links", icon: Share2 },
  { id: "analytics", label: "Analytics", icon: Code },
  { id: "seo", label: "SEO Defaults", icon: FileText },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState("general");
  const [form, setForm] = useState({
    siteName: "",
    siteTagline: "",
    siteLogo: "",
    siteFavicon: "",
    contactEmail: "",
    footerCopyright: "",
    language: "en",
    timezone: "UTC",
    socialTwitter: "",
    socialFacebook: "",
    socialLinkedIn: "",
    socialYouTube: "",
    socialInstagram: "",
    gaId: "",
    metaPixelId: "",
    defaultMetaDescription: "",
    defaultOgImage: "",
    twitterHandle: "",
    aboutContent: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await axiosInstance.get("/settings");
        const data = res.data.data || {};
        setForm((prev) => ({ ...prev, ...data }));
      } catch (err) {
        setError(err.response?.data?.message || "Failed to load settings.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");
      await axiosInstance.put("/settings", form);
      setSuccess("Settings saved successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  if (loading) return <SettingsSkeleton />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Global Settings</h1>
        <p className="text-sm text-slate-500 mt-1">Manage site-wide configuration</p>
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {success && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{success}</div>}

      <div className="flex gap-1 border-b border-slate-200">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 transition ${
                activeTab === tab.id
                  ? "border-slate-800 text-slate-800"
                  : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={save} className="space-y-5 rounded-xl border border-slate-200 bg-white p-6">
        {activeTab === "general" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Site Name</label>
                <input type="text" value={form.siteName} onChange={(e) => update("siteName", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Tagline</label>
                <input type="text" value={form.siteTagline} onChange={(e) => update("siteTagline", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Logo URL</label>
                <input type="text" value={form.siteLogo} onChange={(e) => update("siteLogo", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Favicon URL</label>
                <input type="text" value={form.siteFavicon} onChange={(e) => update("siteFavicon", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Contact Email</label>
                <input type="email" value={form.contactEmail} onChange={(e) => update("contactEmail", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Language</label>
                <select value={form.language} onChange={(e) => update("language", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-500 focus:outline-none">
                  <option value="en">English</option>
                  <option value="bn">Bangla</option>
                  <option value="ar">Arabic</option>
                  <option value="es">Spanish</option>
                  <option value="fr">French</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Timezone</label>
                <input type="text" value={form.timezone} onChange={(e) => update("timezone", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none" />
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">Footer Copyright</label>
                <input type="text" value={form.footerCopyright} onChange={(e) => update("footerCopyright", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none" />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">About Content</label>
              <textarea rows={4} value={form.aboutContent} onChange={(e) => update("aboutContent", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none" />
            </div>
          </>
        )}

        {activeTab === "social" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              { key: "socialTwitter", label: "Twitter / X URL", placeholder: "https://twitter.com/..." },
              { key: "socialFacebook", label: "Facebook URL", placeholder: "https://facebook.com/..." },
              { key: "socialLinkedIn", label: "LinkedIn URL", placeholder: "https://linkedin.com/..." },
              { key: "socialYouTube", label: "YouTube URL", placeholder: "https://youtube.com/..." },
              { key: "socialInstagram", label: "Instagram URL", placeholder: "https://instagram.com/..." },
            ].map(({ key, label, placeholder }) => (
              <div key={key}>
                <label className="mb-1 block text-sm font-semibold text-slate-700">{label}</label>
                <input type="url" value={form[key]} onChange={(e) => update(key, e.target.value)} placeholder={placeholder}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none" />
              </div>
            ))}
          </div>
        )}

        {activeTab === "analytics" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">Google Analytics ID</label>
              <input type="text" value={form.gaId} onChange={(e) => update("gaId", e.target.value)} placeholder="G-XXXXXXXXXX"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none" />
              <p className="mt-1 text-xs text-slate-400">e.g. G-1234567890</p>
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">Meta Pixel ID</label>
              <input type="text" value={form.metaPixelId} onChange={(e) => update("metaPixelId", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none" />
            </div>
          </div>
        )}

        {activeTab === "seo" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="mb-1 block text-sm font-semibold text-slate-700">Default Meta Description</label>
              <textarea rows={3} value={form.defaultMetaDescription} onChange={(e) => update("defaultMetaDescription", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">Default OG Image URL</label>
              <input type="text" value={form.defaultOgImage} onChange={(e) => update("defaultOgImage", e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">Twitter Handle</label>
              <input type="text" value={form.twitterHandle} onChange={(e) => update("twitterHandle", e.target.value)} placeholder="@handle"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none" />
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
          <button type="submit" disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:opacity-50">
            <Save size={15} />
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
