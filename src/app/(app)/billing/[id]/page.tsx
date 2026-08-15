import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone, Mail, MapPin } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { fmtIST } from "@/lib/dates";
import { inr, round2 } from "@/lib/money";
import { Badge, Card } from "@/components/ui";
import { paymentTone } from "@/lib/labels";
import InvoiceActions from "@/components/billing/InvoiceActions";

export const dynamic = "force-dynamic";

export default async function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const invoiceId = Number(id);
  if (!Number.isFinite(invoiceId)) notFound();

  const [invoice, salon] = await Promise.all([
    prisma.invoice.findUnique({
      where: { id: invoiceId },
      include: { client: true, items: true, appointment: { include: { staff: true } } },
    }),
    prisma.salon.findFirst(),
  ]);
  if (!invoice) notFound();

  const taxable = round2(invoice.subtotal - invoice.discount);
  const cgst = round2(invoice.gstTotal / 2);
  const sgst = round2(invoice.gstTotal - cgst);
  const balance = round2(Math.max(0, invoice.total - invoice.paidAmount));

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/billing"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-500 hover:text-stone-800"
        >
          <ArrowLeft className="h-4 w-4" /> Back to billing
        </Link>
        <InvoiceActions
          invoiceId={invoice.id}
          total={invoice.total}
          paidAmount={invoice.paidAmount}
          paymentStatus={invoice.paymentStatus}
        />
      </div>

      {/* Printable receipt */}
      <div id="receipt" className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b border-stone-200 pb-6">
          <div>
            <h1 className="text-xl font-bold text-stone-900">{salon?.name ?? "Your Salon"}</h1>
            {salon?.tagline && <p className="text-sm text-stone-500">{salon.tagline}</p>}
            <div className="mt-2 space-y-0.5 text-xs text-stone-500">
              {salon?.address && (
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3 w-3" /> {salon.address}
                  {salon.city ? `, ${salon.city}` : ""}
                </p>
              )}
              {salon?.phone && (
                <p className="flex items-center gap-1.5">
                  <Phone className="h-3 w-3" /> {salon.phone}
                </p>
              )}
              {salon?.email && (
                <p className="flex items-center gap-1.5">
                  <Mail className="h-3 w-3" /> {salon.email}
                </p>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold uppercase tracking-widest text-stone-400">Tax Invoice</p>
            <p className="mt-1 text-lg font-bold text-stone-900">{invoice.invoiceNumber}</p>
            <p className="text-xs text-stone-500">{fmtIST(invoice.createdAt, "dd MMM yyyy, hh:mm a")}</p>
            {salon?.gstin && (
              <p className="mt-1 text-xs text-stone-500">GSTIN: {salon.gstin}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-6 py-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-stone-400">Billed to</p>
            <p className="mt-1 font-semibold text-stone-900">{invoice.client.name}</p>
            <p className="text-sm text-stone-600">{invoice.client.phone}</p>
            {invoice.client.city && <p className="text-sm text-stone-600">{invoice.client.city}</p>}
          </div>
          <div className="text-right text-sm">
            {invoice.appointment?.staff && (
              <p className="text-stone-600">Stylist: {invoice.appointment.staff.name}</p>
            )}
            {invoice.appointment && (
              <p className="text-stone-600">
                Appointment: {fmtIST(invoice.appointment.startAt, "dd MMM, hh:mm a")}
              </p>
            )}
            <p className="mt-1">
              <Badge tone={paymentTone(invoice.paymentStatus)}>
                {invoice.paymentStatus.toLowerCase()}
              </Badge>
            </p>
          </div>
        </div>

        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-y border-stone-200 text-xs uppercase tracking-wide text-stone-400">
              <th className="py-2.5 font-semibold">#</th>
              <th className="py-2.5 font-semibold">Description</th>
              <th className="py-2.5 text-center font-semibold">Qty</th>
              <th className="py-2.5 text-right font-semibold">Rate</th>
              <th className="py-2.5 text-right font-semibold">GST</th>
              <th className="py-2.5 text-right font-semibold">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {invoice.items.map((item, i) => (
              <tr key={item.id}>
                <td className="py-2.5 text-stone-500">{i + 1}</td>
                <td className="py-2.5 font-medium text-stone-800">{item.name}</td>
                <td className="py-2.5 text-center text-stone-600">{item.qty}</td>
                <td className="py-2.5 text-right text-stone-600">{inr(item.price)}</td>
                <td className="py-2.5 text-right text-stone-600">{item.gstRate}%</td>
                <td className="py-2.5 text-right font-medium text-stone-900">{inr(item.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 flex justify-end">
          <div className="w-full max-w-xs space-y-1.5 text-sm">
            <div className="flex justify-between text-stone-600">
              <span>Taxable amount</span>
              <span>{inr(invoice.subtotal)}</span>
            </div>
            {invoice.discount > 0 && (
              <div className="flex justify-between text-stone-600">
                <span>Discount</span>
                <span>− {inr(invoice.discount)}</span>
              </div>
            )}
            <div className="flex justify-between text-stone-600">
              <span>CGST (9%)</span>
              <span>{inr(cgst)}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>SGST (9%)</span>
              <span>{inr(sgst)}</span>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-2 text-base font-bold text-stone-900">
              <span>Total</span>
              <span>{inr(invoice.total)}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>Paid ({invoice.paymentMode?.toLowerCase().replace("_", " ") ?? "—"})</span>
              <span>{inr(invoice.paidAmount)}</span>
            </div>
            {balance > 0 && invoice.paymentStatus !== "REFUNDED" && (
              <div className="flex justify-between font-semibold text-amber-700">
                <span>Balance due</span>
                <span>{inr(balance)}</span>
              </div>
            )}
            {(invoice.loyaltyEarned > 0 || invoice.loyaltyRedeemed > 0) && (
              <div className="flex justify-between pt-1 text-xs text-stone-500">
                <span>Loyalty: +{invoice.loyaltyEarned} earned, −{invoice.loyaltyRedeemed} redeemed</span>
              </div>
            )}
          </div>
        </div>

        {invoice.notes && (
          <p className="mt-6 rounded-lg bg-stone-50 px-3 py-2 text-xs text-stone-500">
            {invoice.notes}
          </p>
        )}

        <p className="mt-8 border-t border-stone-100 pt-4 text-center text-[11px] text-stone-400">
          Thank you for visiting {salon?.name ?? "us"}! · This is a computer-generated invoice.
        </p>
      </div>
    </div>
  );
}
