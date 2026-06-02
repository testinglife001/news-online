import ArticleForm from "../components/ArticleForm";

export default function ArticleEditor() {
  return (
    <main className="p-6">
      <h1 className="mb-4 text-2xl font-bold text-slate-900">Article Editor</h1>
      <ArticleForm />
    </main>
  );
}
