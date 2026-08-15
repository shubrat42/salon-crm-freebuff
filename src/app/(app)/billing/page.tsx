import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { fmtIST } from "@/lib/dates";
import { inr } from "@/lib/money";
import { Badge, EmptyState, PageHeader } from "@/components/ui";
import { paymentTone } from "@/lib/labels";
import BillingClient from "@/components/billing/BillingClient";
import type { PaymentStatus } from "@/generated/prisma/client";

export const dynamic = "force-dynamic";

export const metadata = { title: "Billing — Salon CRM" };

const VALID_STATUSES: PaymentStatus[] = ["PENDING", "PARTIAL", "PAID", "REFUNDED"];

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; new?: string; client?: string }>;
}) {
  const params = await searchParams;
  const status = VALID_STATUSES.includes(params.status as PaymentStatus)
    ? (params.status as PaymentStatus)
    : undefined;
  const defaultClientId = params.client ? Number(params.client) : undefined;

  const [invoices, clients, appointments, services, staff] = await Promise.all([
    prisma.invoice.findMany({
      where: status ? { paymentStatus: status } : undefined,
      include: { client: true, items: true, appointment: { include: { client: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.client.findMany({ orderBy: { name: "asc" } }),
    prisma.appointment.findMany({
      where: {
        invoice: null,
        status: { notIn: ["CANCELLED", "NO_SHOW"] },
        startAt: { lte: new Date() },
      },
      include: {
        client: { select: { id: true, name: true } },
        services: { select: { id: true, serviceId: true, name: true, price: true, gstRate: true } },
      },
      orderBy: { startAt: "desc" },
    }),
    prisma.service.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.staff.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
  ]);

  const totalOutstanding = invoices.reduce(
    (sum, inv) => sum + (inv.paymentStatus === "PAID" || inv.paymentStatus === "REFUNDED" ? 0 : inv.total - inv.paidAmount),
    0
  );

  return (
    <div>
      <PageHeader
        title="Billing"
        subtitle={`${invoices.length} invoice${invoices.length === 1 ? "" : "s"} · ${inr(totalOutstanding)} outstanding`}
        actions={
          <BillingClient
            initialNew={params.new === "1"}
            filter={status ?? ""}
            clients={clients}
            appointments={appointments}
            services={services}
            staff={staff}
            defaultClientId={defaultClientId}
          />
        }
      />

      {invoices.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white shadow-sm">
          <EmptyState
            title="No invoices yet"
            hint="Create your first invoice from an appointment or directly."
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-stone-100 text-xs uppercase tracking-wide text-stone-400">
                <th className="px-5 py-3 font-semibold">Invoice</th>
                <th className="px-5 py-3 font-semibold">Client</th>
                <th className="hidden px-5 py-3 font-semibold sm:table-cell">Items</th>
                <th className="px-5 py-3 text-right font-semibold">Total</th>
                <th className="px-5 py-3 text-right font-semibold">Paid</th>
                <th className="px-5 py-3 text-right font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-50">
              {invoices.map((inv) => (
                <tr key={inv.id} className="transition hover:bg-stone-50/60">
                  <td className="px-5 py-3">
                    <Link
                      href={`/billing/${inv.id}`}
                      className="font-semibold text-stone-900 hover:text-rose-700"
                    >
                      {inv.invoiceNumber}
                    </Link>
                    <p className="text-[11px] text-stone-400">{fmtIST(inv.createdAt, "dd MMM yyyy, hh:mm a")}</p>
                  </td>
                  <td className="px-5 py-3">
                    <Link href={`/clients/${inv.clientId}`} className="font-medium text-stone-700 hover:text-rose-700">
                      {inv.client.name}
                    </Link>
                  </td>
                  <td className="hidden px-5 py-3 text-stone-600 sm:table-cell">
                    {inv.items.length} item{inv.items.length === 1 ? "" : "s"}
                  </td>
                  <td className="px-5 py-3 text-right font-semibold text-stone-900">{inr(inv.total)}</td>
                  <td className="px-5 py-3 text-right text-stone-600">{inr(inv.paidAmount)}</td>
                  <td className="px-5 py-3 text-right">
                    <Badge tone={paymentTone(inv.paymentStatus)}>{inv.paymentStatus.toLowerCase()}</Badge>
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
