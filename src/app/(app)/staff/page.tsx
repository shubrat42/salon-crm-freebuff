import { prisma } from "@/lib/prisma";
import { wallDate, fmtWall } from "@/lib/dates";
import { inr, round2 } from "@/lib/money";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { roleLabel } from "@/lib/labels";
import { UserCog, Users, Wallet, Briefcase } from "lucide-react";
import StaffClient, { EditStaffButton } from "@/components/staff/StaffClient";

export const dynamic = "force-dynamic";

export const metadata = { title: "Staff — Salon CRM" };

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const params = await searchParams;

  const now = new Date();
  const wallNow = fmtWall(now, "yyyy-MM");
  const [year, month] = wallNow.split("-").map(Number);
  const monthStart = wallDate(year, month, 1);
  const monthEnd = wallDate(year, month + 1, 1);

  const [staff, monthInvoices] = await Promise.all([
    prisma.staff.findMany({
      include: { _count: { select: { appointments: true } } },
      orderBy: [{ active: "desc" }, { name: "asc" }],
    }),
    prisma.invoice.findMany({
      where: {
        staffId: { not: null },
        createdAt: { gte: monthStart, lt: monthEnd },
        paymentStatus: { not: "REFUNDED" },
      },
      select: { staffId: true, total: true },
    }),
  ]);

  const report = new Map<number, { revenue: number; bills: number; commission: number }>();
  for (const inv of monthInvoices) {
    const entry = report.get(inv.staffId!) ?? { revenue: 0, bills: 0, commission: 0 };
    entry.revenue = round2(entry.revenue + inv.total);
    entry.bills += 1;
    report.set(inv.staffId!, entry);
  }
  for (const s of staff) {
    const entry = report.get(s.id) ?? { revenue: 0, bills: 0, commission: 0 };
    if (s.commissionType === "PERCENTAGE") entry.commission = round2((entry.revenue * s.commissionRate) / 100);
    else if (s.commissionType === "FIXED") entry.commission = round2(entry.bills * s.commissionRate);
    report.set(s.id, entry);
  }

  const activeStaff = staff.filter((s) => s.active).length;
  const totalCommission = staff.reduce((sum, s) => sum + (report.get(s.id)?.commission ?? 0), 0);
  const totalRevenue = staff.reduce((sum, s) => sum + (report.get(s.id)?.revenue ?? 0), 0);

  return (
    <div>
      <PageHeader
        title="Staff & commissions"
        subtitle={`${fmtWall(monthStart, "MMMM yyyy")} report`}
        actions={<StaffClient initialNew={params.new === "1"} />}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Team members" value={String(staff.length)} hint={`${activeStaff} active`} icon={<Users className="h-5 w-5" />} />
        <StatCard label="Revenue (this month)" value={inr(totalRevenue)} icon={<Wallet className="h-5 w-5" />} tone="emerald" />
        <StatCard label="Commissions payable" value={inr(totalCommission)} icon={<Briefcase className="h-5 w-5" />} tone="amber" />
      </div>

      <div className="mt-6">
        <Card title="Team roster">
          {staff.length === 0 ? (
            <EmptyState title="No staff yet" hint="Add your first team member." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-100 text-xs uppercase tracking-wide text-stone-400">
                    <th className="px-5 py-3 font-semibold">Name</th>
                    <th className="hidden px-5 py-3 font-semibold sm:table-cell">Role</th>
                    <th className="hidden px-5 py-3 font-semibold md:table-cell">Commission</th>
                    <th className="px-5 py-3 text-right font-semibold">Bills</th>
                    <th className="px-5 py-3 text-right font-semibold">Revenue</th>
                    <th className="px-5 py-3 text-right font-semibold">Payable</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-50">
                  {staff.map((s) => {
                    const r = report.get(s.id)!;
                    return (
                      <tr key={s.id} className={`transition hover:bg-stone-50/60 ${!s.active && "opacity-50"}`}>
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-stone-100 text-xs font-bold text-stone-700">
                              {s.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-stone-900">{s.name}</p>
                              <p className="text-[11px] text-stone-400">
                                {s._count.appointments} appointments all-time
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="hidden px-5 py-3 sm:table-cell">
                          <Badge tone="stone">{roleLabel(s.role)}</Badge>
                          {!s.active && <Badge tone="red">inactive</Badge>}
                        </td>
                        <td className="hidden px-5 py-3 text-stone-600 md:table-cell">
                          {s.commissionType === "NONE"
                            ? "—"
                            : s.commissionType === "PERCENTAGE"
                              ? `${s.commissionRate}%`
                              : `${inr(s.commissionRate)}/bill`}
                        </td>
                        <td className="px-5 py-3 text-right text-stone-600">{r.bills}</td>
                        <td className="px-5 py-3 text-right text-stone-600">{inr(r.revenue)}</td>
                        <td className="px-5 py-3 text-right font-semibold text-stone-900">
                          {inr(r.commission)}
                        </td>
                        <td className="px-5 py-3">
                          <EditStaffButton staff={s} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
