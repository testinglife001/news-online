export default function SchemaPreview({ schema }) {
  return (
    <pre className="rounded-lg border border-slate-200 bg-slate-950 p-4 text-xs text-slate-50 overflow-auto">
      {JSON.stringify(schema || {}, null, 2)}
    </pre>
  );
}
