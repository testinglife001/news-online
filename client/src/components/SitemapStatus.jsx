export default function SitemapStatus({ files = [] }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      {files.length ? (
        files.map((file) => (
          <div key={file.file || file.url} className="flex items-center justify-between border-b border-slate-100 px-4 py-3 last:border-0">
            <span className="text-sm font-semibold text-slate-800">{file.file || file.url}</span>
            <span className={`text-xs font-semibold ${file.exists === false ? "text-rose-600" : "text-emerald-600"}`}>
              {file.exists === false ? "Missing" : "Available"}
            </span>
          </div>
        ))
      ) : (
        <p className="px-4 py-3 text-sm text-slate-500">No sitemap status loaded.</p>
      )}
    </div>
  );
}
