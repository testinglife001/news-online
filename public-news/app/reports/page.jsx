import JsonLd from "@/components/JsonLd";
import Breadcrumb from "@/components/ui/Breadcrumb";
import EmptyState from "@/components/ui/EmptyState";
import LoadMore from "@/components/ui/LoadMore";
import { getReportsList } from "@/lib/api";
import { buildCollectionPageSchema, graph } from "@/lib/schema";
import { site } from "@/lib/site";

export const metadata = { title: "Reports" };

export default async function ReportsPage() {
  const reports = await getReportsList();
  const items = Array.isArray(reports)
    ? reports.map((item) => ({ ...item, kind: "reports" }))
    : [];

  return (
    <>
      <JsonLd
        data={graph(
          buildCollectionPageSchema({
            name: "Reports",
            url: `${site.url}/reports`,
            description: "Approved public reports.",
            items,
          })
        )}
      />
      <section className="py-9">
        <div className="max-w-container mx-auto w-[calc(100%-32px)]">
          <Breadcrumb
            items={[
              { name: "Home", url: site.url },
              { name: "Reports", url: `${site.url}/reports` },
            ]}
          />
          <div className="flex items-baseline gap-3 border-b-2 border-ink pb-2.5 mb-4">
            <span className="w-1 h-5 bg-accent rounded-full shrink-0" />
            <h1 className="font-serif text-[28px] m-0">
              Reports
            </h1>
          </div>
          {items.length > 0 ? (
            <LoadMore items={items} pageSize={6} showViewToggle />
          ) : (
            <EmptyState type="default" message="No published reports found. Check back later." />
          )}
        </div>
      </section>
    </>
  );
}
