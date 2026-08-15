"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { computeBill } from "@/lib/gst";
import { round2 } from "@/lib/money";
import { POINTS_PER_HUNDRED } from "@/lib/loyalty";
import type { PaymentMode, PaymentStatus } from "@/generated/prisma/client";

export interface InvoiceInput {
  clientId: number;
  appointmentId?: number | null;
  staffId?: number | null;
  serviceItems: { serviceId: number; qty: number }[];
  discount: number;
  redeemPoints: number;
  paymentMode?: PaymentMode | null;
  paidAmount: number;
  notes?: string;
}

async function nextInvoiceNumber(): Promise<string> {
  const count = await prisma.invoice.count();
  return `INV-${String(count + 1).padStart(4, "0")}`;
}

export async function createInvoice(input: InvoiceInput) {
  if (!input.clientId) return { error: "Choose a client." };
  if (!input.serviceItems.length && !input.appointmentId) {
    return { error: "Add at least one item." };
  }
  if (Number.isNaN(input.paidAmount) || input.paidAmount < 0) {
    return { error: "Enter a valid paid amount." };
  }

  // Resolve items: from the unbilled appointment when selected, else manual.
  let lines: { serviceId: number; qty: number }[] = input.serviceItems;
  if (input.appointmentId) {
    const appointment = await prisma.appointment.findUnique({
      where: { id: input.appointmentId },
      include: { services: true, invoice: true },
    });
    if (!appointment) return { error: "Appointment not found." };
    if (appointment.invoice) return { error: "This appointment is already billed." };
    lines = appointment.services.map((s) => ({ serviceId: s.serviceId, qty: 1 }));
    input.clientId = appointment.clientId;
    if (!input.staffId) input.staffId = appointment.staffId;
  }

  const services = await prisma.service.findMany({
    where: { id: { in: lines.map((l) => l.serviceId) } },
  });

  const bill = computeBill(
    lines.map((l) => {
      const svc = services.find((s) => s.id === l.serviceId)!;
      return { price: svc.price, gstRate: svc.gstRate, qty: l.qty };
    }),
    input.discount
  );

  const client = await prisma.client.findUnique({ where: { id: input.clientId } });
  if (!client) return { error: "Client not found." };

  // Points redemption: 1 point = ₹1 off the bill (capped at total).
  const redeemPoints = Math.min(Math.max(0, Math.floor(input.redeemPoints || 0)), client.loyaltyPoints);
  const redeemValue = round2(Math.min(redeemPoints, bill.total));
  const total = round2(bill.total - redeemValue);
  const earned = Math.floor(total / 100) * POINTS_PER_HUNDRED;

  const paidAmount = round2(input.paidAmount);
  const paymentStatus: PaymentStatus =
    paidAmount >= total && total > 0
      ? "PAID"
      : paidAmount > 0
        ? "PARTIAL"
        : "PENDING";

  const earnedReason = `Points earned on bill (₹${round2(bill.total - redeemValue)})`;
  const pointEntries = [
    ...(earned > 0
      ? [{ points: earned, reason: earnedReason, client: { connect: { id: input.clientId } } }]
      : []),
    ...(redeemPoints > 0
      ? [{ points: -redeemPoints, reason: "Points redeemed on bill", client: { connect: { id: input.clientId } } }]
      : []),
  ];

  const invoice = await prisma.invoice.create({
    data: {
      invoiceNumber: await nextInvoiceNumber(),
      clientId: input.clientId,
      appointmentId: input.appointmentId ?? null,
      staffId: input.staffId ?? null,
      subtotal: bill.subtotal,
      discount: round2(input.discount || 0),
      gstTotal: bill.gstTotal,
      total,
      paidAmount,
      paymentMode: input.paymentMode ?? null,
      paymentStatus,
      loyaltyEarned: earned,
      loyaltyRedeemed: redeemPoints,
      notes: input.notes?.trim() || null,
      items: {
        create: lines.map((l) => {
          const svc = services.find((s) => s.id === l.serviceId)!;
          return {
            name: svc.name,
            price: svc.price,
            gstRate: svc.gstRate,
            qty: l.qty,
            amount: round2(svc.price * l.qty),
          };
        }),
      },
      ...(pointEntries.length ? { pointEntries: { create: pointEntries } } : {}),
    },
  });

  await prisma.client.update({
    where: { id: input.clientId },
    data: { loyaltyPoints: { increment: earned - redeemPoints } },
  });

  revalidatePath("/billing");
  revalidatePath("/");
  revalidatePath(`/clients/${input.clientId}`);
  if (input.appointmentId) revalidatePath("/appointments");
  return { ok: true as const, id: invoice.id };
}

export async function recordPayment(invoiceId: number, amount: number, mode: PaymentMode) {
  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice) return { error: "Invoice not found." };

  const paidAmount = round2((invoice.paidAmount || 0) + amount);
  const paymentStatus: PaymentStatus =
    paidAmount >= invoice.total ? "PAID" : paidAmount > 0 ? "PARTIAL" : "PENDING";

  await prisma.invoice.update({
    where: { id: invoiceId },
    data: { paidAmount, paymentMode: mode, paymentStatus },
  });
  revalidatePath("/billing");
  revalidatePath(`/billing/${invoiceId}`);
  return { ok: true as const };
}

export async function refundInvoice(invoiceId: number) {
  const invoice = await prisma.invoice.findUnique({ where: { id: invoiceId } });
  if (!invoice) return { error: "Invoice not found." };
  await prisma.invoice.update({
    where: { id: invoiceId },
    data: { paymentStatus: "REFUNDED", paidAmount: 0 },
  });
  revalidatePath("/billing");
  revalidatePath(`/billing/${invoiceId}`);
  return { ok: true as const };
}
