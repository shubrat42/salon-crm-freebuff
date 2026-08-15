import Link from "next/link";
import { notFound } from "next/navigation";
import { Phone, Mail, MapPin, Cake, Crown, Gift } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { fmtWall, fmtIST } from "@/lib/dates";
import { inr } from "@/lib/money";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { appointmentTone, paymentTone, membershipTone } from "@/lib/labels";
import { EditClientButton, AdjustPointsForm } from "@/components/clients/ClientDetailClient";

export const dynamic = "force-dynamic";

export default async function ClientDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const clientId = Number(id);
  if (!Number.isFinite(clientId)) notFound();

  const client = await prisma.client.findUnique({
    where: { id: clientId },
    include: {
      appointments: {
        include: { staff: true, services: true, invoice: true },
        orderBy: { startAt: "desc" },
      },
      invoices: {
        include: { items: true },
        orderBy: { createdAt: "desc" },
      },
      pointEntries: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!client) notFound();

  const totalSpent = client.invoices.reduce(
    (sum, inv) => sum + (inv.paymentStatus === "REFUNDED" ? 0 : inv.paidAmount),
    0
  );

  return (
    <div>
      <PageHeader
        title={client.name}
        subtitle={`Client since ${fmtIST(client.createdAt, "dd MMM yyyy")}`}
        actions={<EditClientButton client={client} />}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile */}
        <Card title="Profile">
          <div className="space-y-3 p-5 text-sm">
            <div className="flex items-center gap-2 text-stone-700">
              <Phone className="h-4 w-4 text-stone-400" /> {client.phone}
            </div>
            {client.email && (
              <div className="flex items-center gap-2 text-stone-700">
                <Mail className="h-4 w-4 text-stone-400" /> {client.email}
              </div>
            )}
            {client.city && (
              <div className="flex items-center gap-2 text-stone-700">
                <MapPin className="h-4 w-4 text-stone-400" /> {client.city}
              </div>
            )}
            {client.dateOfBirth && (
              <div className="flex items-center gap-2 text-stone-700">
                <Cake className="h-4 w-4 text-stone-400" />
                {fmtIST(client.dateOfBirth, "dd MMM")} (birthday)
              </div>
            )}
            {client.notes && (
              <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                {client.notes}
              </p>
            )}
            <div className="flex items-center justify-between border-t border-stone-100 pt-3">
              <div>
                <p className="text-xs font-medium text-stone-400">Loyalty points</p>
                <p className="text-xl font-bold text-amber-600">{client.loyaltyPoints}</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-medium text-stone-400">Tier</p>
                <Badge tone={membershipTone(client.membershipTier)}>
                  {client.membershipTier.toLowerCase()}
                </Badge>
              </div>
              <div className="text-right">
                <p className="text-xs font-medium text-stone-400">Total spent</p>
                <p className="text-sm font-bold text-stone-900">{inr(totalSpent)}</p>
              </div>
            </div>
          </div>
        </Card>

        {/* Points ledger */}
        <Card
          title="Points ledger"
          action={<Gift className="h-4 w-4 text-stone-300" />}
        >
          <div className="p-5">
            <AdjustPointsForm client={client} />
            {client.pointEntries.length === 0 ? (
              <EmptyState title="No point entries yet" />
            ) : (
              <ul className="mt-4 max-h-56 divide-y divide-stone-50 overflow-y-auto">
                {client.pointEntries.map((e) => (
                  <li key={e.id} className="flex items-center justify-between py-2 text-sm">
                    <div className="min-w-0">
                      <p className="truncate text-stone-700">{e.reason}</p>
                      <p className="text-[11px] text-stone-400">{fmtIST(e.createdAt, "dd MMM yyyy")}</p>
                    </div>
                    <span
                      className={`font-bold ${
                        e.points >= 0 ? "text-emerald-600" : "text-red-500"
                      }`}
                    >
                      {e.points >= 0 ? `+${e.points}` : e.points}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        {/* Visit history */}
        <Card title={`Visit history (${client.appointments.length})`} className="lg:col-span-2">
          {client.appointments.length === 0 ? (
            <EmptyState title="No visits yet" hint="Book an appointment to get started." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {client.appointments.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                  <div className="w-24 shrink-0">
                    <p className="text-sm font-semibold text-stone-800">
                      {fmtWall(a.startAt, "dd MMM")}
                    </p>
                    <p className="text-[11px] text-stone-400">{fmtWall(a.startAt, "hh:mm a")}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm text-stone-700">
                      {a.services.map((s) => s.name).join(", ") || "—"}
                    </p>
                    <p className="text-xs text-stone-400">
                      {a.staff?.name ?? "Unassigned"}
                      {a.invoice && (
                        <Link
                          href={`/billing/${a.invoice.id}`}
                          className="ml-2 font-semibold text-rose-600 hover:text-rose-700"
                        >
                          {a.invoice.invoiceNumber} · {inr(a.invoice.total)}
                        </Link>
                      )}
                    </p>
                  </div>
                  <Badge tone={appointmentTone(a.status)}>{a.status.replace("_", " ")}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Invoices */}
        <Card title={`Invoices (${client.invoices.length})`}>
          {client.invoices.length === 0 ? (
            <EmptyState title="No invoices yet" />
          ) : (
            <ul className="divide-y divide-stone-100">
              {client.invoices.map((inv) => (
                <li key={inv.id}>
                  <Link
                    href={`/billing/${inv.id}`}
                    className="flex items-center justify-between px-5 py-3 transition hover:bg-stone-50"
                  >
                    <div>
                      <p className="text-sm font-semibold text-stone-800">{inv.invoiceNumber}</p>
                      <p className="text-[11px] text-stone-400">{fmtIST(inv.createdAt, "dd MMM yyyy")}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-stone-900">{inr(inv.total)}</p>
                      <Badge tone={paymentTone(inv.paymentStatus)}>
                        {inv.paymentStatus.toLowerCase()}
                      </Badge>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
