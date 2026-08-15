"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui";
import { createInvoice } from "@/lib/actions/billing";
import { computeBill } from "@/lib/gst";
import { inr, round2 } from "@/lib/money";
import type { Client, Service, Appointment, Staff, PaymentMode } from "@/generated/prisma/client";

type UnbilledAppointment = Appointment & {
  client: { id: number; name: string };
  services: { id: number; serviceId: number; name: string; price: number; gstRate: number }[];
};

const PAYMENT_MODES: PaymentMode[] = ["CASH", "UPI", "CARD", "WALLET", "BANK_TRANSFER", "OTHER"];

const inputCls =
  "w-full rounded-lg border border-stone-300 px-3 py-2 text-sm outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20";

interface Props {
  open: boolean;
  onClose: () => void;
  clients: Client[];
  appointments: UnbilledAppointment[];
  services: Service[];
  staff: Staff[];
  defaultClientId?: number;
}

export default function InvoiceForm({ open, onClose, clients, appointments, services, staff, defaultClientId }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [clientId, setClientId] = useState<number | "">(defaultClientId ?? "");
  const [appointmentId, setAppointmentId] = useState<number | "">("");
  const [staffId, setStaffId] = useState<number | "">("");
  const [qtys, setQtys] = useState<Record<number, number>>({});
  const [discount, setDiscount] = useState("0");
  const [redeemPoints, setRedeemPoints] = useState("0");
  const [paidAmount, setPaidAmount] = useState("");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("UPI");
  const [notes, setNotes] = useState("");

  const client = clients.find((c) => c.id === clientId);
  const clientAppointments = appointments.filter((a) => a.client.id === clientId);
  const selectedAppointment = appointments.find((a) => a.id === appointmentId);
  const effectiveStaffId = staffId !== "" ? staffId : selectedAppointment?.staffId ?? "";

  const items = useMemo(() => {
    if (selectedAppointment) {
      return selectedAppointment.services.map((s) => ({
        serviceId: s.serviceId,
        name: s.name,
        price: s.price,
        gstRate: s.gstRate,
        qty: 1,
      }));
    }
    return services
      .filter((s) => (qtys[s.id] ?? 0) > 0)
      .map((s) => ({ serviceId: s.id, name: s.name, price: s.price, gstRate: s.gstRate, qty: qtys[s.id] }));
  }, [selectedAppointment, services, qtys]);

  const bill = useMemo(
    () => computeBill(items.map((i) => ({ price: i.price, gstRate: i.gstRate, qty: i.qty })), Number(discount) || 0),
    [items, discount]
  );
  const redeemValue = round2(Math.min(Math.floor(Number(redeemPoints) || 0), bill.total));
  const total = round2(bill.total - redeemValue);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await createInvoice({
      clientId: Number(clientId),
      appointmentId: selectedAppointment ? selectedAppointment.id : null,
      staffId: effectiveStaffId ? Number(effectiveStaffId) : null,
      serviceItems: items.map((i) => ({ serviceId: i.serviceId, qty: i.qty })),
      discount: Number(discount) || 0,
      redeemPoints: Number(redeemPoints) || 0,
      paymentMode: paidAmount && Number(paidAmount) > 0 ? paymentMode : null,
      paidAmount: Number(paidAmount) || 0,
      notes,
    });
    if ("error" in res) {
      setError(res.error ?? "Something went wrong.");
      setBusy(false);
      return;
    }
    onClose();
    router.push(`/billing/${res.id}`);
  }

  function setQty(serviceId: number, qty: number) {
    setQtys((prev) => ({ ...prev, [serviceId]: Math.max(0, qty) }));
  }

  return (
    <Modal open={open} onClose={onClose} title="Create invoice" wide>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Client *</label>
            <select
              value={clientId}
              onChange={(e) => {
                setClientId(e.target.value ? Number(e.target.value) : "");
                setAppointmentId("");
              }}
              required
              className={inputCls}
            >
              <option value="" disabled>
                Select client…
              </option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.phone}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">
              Unbilled appointment (optional)
            </label>
            <select
              value={appointmentId}
              onChange={(e) => {
                setAppointmentId(e.target.value ? Number(e.target.value) : "");
                setStaffId("");
              }}
              className={inputCls}
            >
              <option value="">Manual entry</option>
              {clientAppointments.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.client.name} — {a.services.map((s) => s.name).join(", ")}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Staff / stylist */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Stylist (for commission)</label>
            <select
              value={effectiveStaffId}
              onChange={(e) => setStaffId(e.target.value ? Number(e.target.value) : "")}
              className={inputCls}
            >
              <option value="">Unassigned</option>
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Items */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">Items</label>
          <div className="max-h-44 overflow-y-auto rounded-lg border border-stone-200 p-2">
            {selectedAppointment ? (
              selectedAppointment.services.map((s) => (
                <div
                  key={s.id}
                  className="flex items-center justify-between rounded-lg px-3 py-2 text-sm"
                >
                  <span>{s.name}</span>
                  <span className="text-xs text-stone-500">
                    {inr(s.price)} × 1 = {inr(s.price)}
                  </span>
                </div>
              ))
            ) : (
              services.map((s) => (
                <label
                  key={s.id}
                  className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition hover:bg-stone-50"
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={(qtys[s.id] ?? 0) > 0}
                      onChange={(e) => setQty(s.id, e.target.checked ? 1 : 0)}
                      className="h-4 w-4 accent-rose-600"
                    />
                    {s.name}
                    <span className="text-xs text-stone-400">{inr(s.price)}</span>
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={qtys[s.id] ?? 0}
                    onChange={(e) => setQty(s.id, Number(e.target.value))}
                    className="w-16 rounded-lg border border-stone-200 px-2 py-1 text-xs outline-none focus:border-rose-500"
                  />
                </label>
              ))
            )}
            {!selectedAppointment && items.length === 0 && (
              <p className="px-2 py-1 text-xs text-stone-400">Tick services to add them to the bill.</p>
            )}
          </div>
        </div>

        {/* Discounts & loyalty */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Discount (₹)</label>
            <input
              type="number"
              min={0}
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">
              Redeem loyalty points
            </label>
            <input
              type="number"
              min={0}
              value={redeemPoints}
              onChange={(e) => setRedeemPoints(e.target.value)}
              className={inputCls}
            />
            <p className="mt-1 text-[11px] text-stone-400">
              Balance: {client?.loyaltyPoints ?? 0} pts · 1 pt = ₹1
            </p>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Payment mode</label>
            <select
              value={paymentMode}
              onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
              className={inputCls}
            >
              {PAYMENT_MODES.map((m) => (
                <option key={m} value={m}>
                  {m.replace("_", " ")}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-stone-700">Amount paid (₹)</label>
            <input
              type="number"
              min={0}
              step="0.01"
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              placeholder="0 = pending"
              className={inputCls}
            />
          </div>
        </div>

        {/* Totals */}
        <div className="rounded-xl bg-stone-50 p-4 text-sm">
          <div className="flex justify-between text-stone-600">
            <span>Subtotal</span>
            <span>{inr(bill.subtotal)}</span>
          </div>
          <div className="flex justify-between text-stone-600">
            <span>Discount</span>
            <span>− {inr(Number(discount) || 0)}</span>
          </div>
          <div className="flex justify-between text-stone-600">
            <span>GST ({bill.gstTotal > 0 ? "18%" : "—"})</span>
            <span>{inr(bill.gstTotal)}</span>
          </div>
          {redeemValue > 0 && (
            <div className="flex justify-between text-rose-600">
              <span>Points redeemed</span>
              <span>− {inr(redeemValue)}</span>
            </div>
          )}
          <div className="mt-2 flex justify-between border-t border-stone-200 pt-2 text-base font-bold text-stone-900">
            <span>Total</span>
            <span>{inr(total)}</span>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-stone-700">Notes</label>
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Optional"
            className={inputCls}
          />
        </div>

        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={busy || items.length === 0}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
          >
            {busy ? "Saving…" : "Create invoice"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
