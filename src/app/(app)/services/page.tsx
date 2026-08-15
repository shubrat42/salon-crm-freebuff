import { Sparkles } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { inr } from "@/lib/money";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import ServicesClient, { EditServiceButton } from "@/components/services/ServicesClient";

export const dynamic = "force-dynamic";

export const metadata = { title: "Services — Salon CRM" };

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string; edit?: string }>;
}) {
  const params = await searchParams;
  const services = await prisma.service.findMany({
    include: { _count: { select: { appointmentServices: true } } },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const categories = Array.from(new Set(services.map((s) => s.category)));

  return (
    <div>
      <PageHeader
        title="Services"
        subtitle={`${services.length} services in your catalog`}
        actions={<ServicesClient initialNew={params.new === "1"} categories={categories} />}
      />

      {services.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <EmptyState
            title="No services yet"
            hint="Add your menu — haircuts, facials, bridal packages…"
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-100 text-xs uppercase tracking-wide text-stone-400">
                <th className="px-5 py-3 font-semibold">Service</th>
                <th className="hidden px-5 py-3 font-semibold sm:table-cell">Category</th>
                <th className="px-5 py-3 font-semibold">Duration</th>
                <th className="px-5 py-3 font-semibold">GST</th>
                <th className="px-5 py-3 text-right font-semibold">Price</th>
                <th className="px-5 py-3 text-right font-semibold">Used</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {services.map((s) => (
                <tr key={s.id} className={`transition hover:bg-stone-50/60 ${!s.active && "opacity-50"}`}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2.5">
                      <Sparkles className="h-4 w-4 shrink-0 text-rose-400" />
                      <div>
                        <p className="font-semibold text-stone-900">{s.name}</p>
                        {!s.active && (
                          <Badge tone="stone">inactive</Badge>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-5 py-3 text-stone-600 sm:table-cell">{s.category}</td>
                  <td className="px-5 py-3 text-stone-600">{s.durationMin} min</td>
                  <td className="px-5 py-3 text-stone-600">{s.gstRate}%</td>
                  <td className="px-5 py-3 text-right font-semibold text-stone-900">
                    {inr(s.price)}
                  </td>
                  <td className="px-5 py-3 text-right text-stone-500">
                    {s._count.appointmentServices}
                  </td>
                  <td className="px-5 py-3">
                    <EditServiceButton service={s} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
