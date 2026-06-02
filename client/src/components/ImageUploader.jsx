import { useState } from "react";
import { useDropzone } from "react-dropzone";
import { ImagePlus, Loader2, UploadCloud } from "lucide-react";
import useImageUpload from "../hooks/useImageUpload";

export default function ImageUploader() {
  const { uploadImage, loading, error, result } = useImageUpload();
  const [file, setFile] = useState(null);
  const [form, setForm] = useState({
    altText: "",
    title: "",
    headline: "",
    description: "",
    caption: "",
    keywords: "",
    category: "",
    author: "",
    copyrightNotice: "",
    vehicleMake: "",
    vehicleModel: "",
    vehicleYear: "",
    vehicleColor: "",
    city: "",
    country: "",
  });

  const preview = file ? URL.createObjectURL(file) : "";
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      "image/jpeg": [".jpg", ".jpeg"],
      "image/png": [".png"],
      "image/webp": [".webp"],
      "image/avif": [".avif"],
      "image/gif": [".gif"],
      "image/tiff": [".tif", ".tiff"],
    },
    multiple: false,
    onDrop: (accepted) => setFile(accepted[0] || null),
  });

  const update = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!file) return;
    await uploadImage(file, form);
  };

  const exif = result?.exifData || result?.exif_data || result?.metadata?.exif || result?.exif || {};
  const iptc = result?.iptcData || result?.iptc_data || result?.metadata?.iptc || result?.iptc || {};
  const xmp = result?.xmpData || result?.xmp_data || result?.metadata?.xmp || result?.xmp || {};
  const cloudinaryUrl = result?.cloudinarySecureUrl || result?.cloudinary_secure_url || result?.secureUrl || result?.imageUrl || result?.image_url;
  const seoFilename = result?.seoFilename || result?.seo_filename;

  return (
    <form onSubmit={submit} className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
      <div
        {...getRootProps()}
        className={`flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-6 text-center ${isDragActive ? "border-slate-900 bg-slate-50" : "border-slate-300 bg-white"}`}
      >
        <input {...getInputProps()} />
        <UploadCloud className="mb-2 text-slate-500" size={30} />
        <p className="text-sm font-semibold text-slate-800">{file ? file.name : "Drop an image here or click to browse"}</p>
        <p className="mt-1 text-xs text-slate-500">JPEG, PNG, WebP, AVIF, GIF, or TIFF up to the backend limit.</p>
      </div>
      {preview && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
          <img src={preview} alt={form.altText || "Upload preview"} className="max-h-64 rounded-lg object-contain" />
        </div>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        {Object.keys(form).map((field) => (
          <label key={field} className="block text-sm font-semibold text-slate-700">
            {field}
            <input name={field} value={form[field]} onChange={update} required={field === "altText"} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm" />
          </label>
        ))}
      </div>
      {error && <p className="text-sm text-rose-600">{error}</p>}
      <button type="submit" disabled={loading || !file} className="inline-flex items-center gap-2 rounded bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">
        {loading ? <Loader2 size={15} className="animate-spin" /> : <ImagePlus size={15} />}
        {loading ? "Uploading..." : "Upload image"}
      </button>
      {result && (
        <div className="space-y-3 rounded border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
          <p><span className="font-semibold">Cloudinary URL:</span> {cloudinaryUrl || "Not returned"}</p>
          <p><span className="font-semibold">SEO filename:</span> {seoFilename || "Not returned"}</p>
          <div className="grid gap-3 md:grid-cols-3">
            <MetadataBlock title="EXIF" data={exif} />
            <MetadataBlock title="IPTC" data={iptc} />
            <MetadataBlock title="XMP" data={xmp} />
          </div>
        </div>
      )}
    </form>
  );
}

function MetadataBlock({ title, data }) {
  const entries = Object.entries(data || {}).filter(([, value]) => value != null && value !== "");
  return (
    <div className="rounded border border-emerald-200 bg-white/70 p-3">
      <h3 className="text-xs font-bold uppercase tracking-wide text-emerald-800">{title}</h3>
      {entries.length ? (
        <dl className="mt-2 space-y-1 text-xs text-slate-700">
          {entries.slice(0, 8).map(([key, value]) => (
            <div key={key}>
              <dt className="font-semibold">{key}</dt>
              <dd className="break-words">{Array.isArray(value) ? value.join(", ") : String(value)}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-2 text-xs text-slate-500">No metadata returned.</p>
      )}
    </div>
  );
}
