import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Badge, EmptyState } from "@/components/ui";
import { membershipTone } from "@/lib/labels";
import ClientForm from "@/components/ClientForm";
import ClientsClient from "@/components/clients/ClientsClient";

export const dynamic = "force-dynamic";

export const metadata = { title: "Clients — Salon CRM" };

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; new?: string }>;
}) {
  const params = await searchParams;
  const q = params.q?.trim().toLowerCase();

  const clients = await prisma.client.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { phone: { contains: q } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        }
      : undefined,
    include: { _count: { select: { appointments: true, invoices: true } } },
    orderBy: { name: "asc" },
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-stone-900">Clients</h1>
          <p className="mt-1 text-sm text-stone-500">
            {clients.length} client{clients.length === 1 ? "" : "s"}
          </p>
        </div>
        <ClientsClient initialNew={params.new === "1"} q={q} />
      </div>

      {clients.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <EmptyState
            title={q ? `No clients match "${q}"` : "No clients yet"}
            hint="Add your first client to get started."
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-100 text-xs uppercase tracking-wide text-stone-400">
                <th className="px-5 py-3 font-semibold">Client</th>
                <th className="px-5 py-3 font-semibold">Phone</th>
                <th className="hidden px-5 py-3 font-semibold md:table-cell">Visits</th>
                <th className="px-5 py-3 text-right font-semibold">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {clients.map((c) => (
                <tr key={c.id} className="transition hover:bg-stone-50/60">
                  <td className="px-5 py-3">
                    <Link href={`/clients/${c.id}`} className="group flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-100 text-xs font-bold text-rose-700">
                        {c.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-stone-900 group-hover:text-rose-700">
                          {c.name}
                        </p>
                        {c.membershipTier !== "NONE" && (
                          <Badge tone={membershipTone(c.membershipTier)}>
                            {c.membershipTier.toLowerCase()}
                          </Badge>
                        )}
                      </div>
                    </Link>
                  </td>
                  <td className="px-5 py-3 text-stone-600">{c.phone}</td>
                  <td className="hidden px-5 py-3 text-stone-600 md:table-cell">
                    {c._count.appointments}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold text-amber-600">
                    {c.loyaltyPoints}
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
