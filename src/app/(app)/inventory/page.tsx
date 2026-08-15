import { prisma } from "@/lib/prisma";
import { fmtIST } from "@/lib/dates";
import { inr, round2 } from "@/lib/money";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { Package, PackageX, IndianRupee, ArrowLeftRight } from "lucide-react";
import InventoryClient, { EditInventoryButton } from "@/components/inventory/InventoryClient";
import StockMovement from "@/components/inventory/StockMovement";

export const dynamic = "force-dynamic";

export const metadata = { title: "Inventory — Salon CRM" };

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const params = await searchParams;

  const [items, transactions] = await Promise.all([
    prisma.inventoryItem.findMany({
      orderBy: [{ active: "desc" }, { name: "asc" }],
    }),
    prisma.inventoryTransaction.findMany({
      include: { item: true, staff: true },
      orderBy: { createdAt: "desc" },
      take: 12,
    }),
  ]);

  const lowStock = items.filter((i) => i.active && i.quantityOnHand <= i.reorderLevel);
  const stockValue = items.reduce(
    (sum, i) => sum + round2(i.quantityOnHand * i.costPrice),
    0
  );

  return (
    <div>
      <PageHeader
        title="Inventory"
        subtitle={`${items.length} items tracked`}
        actions={<InventoryClient initialNew={params.new === "1"} />}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Items in stock" value={String(items.length)} icon={<Package className="h-5 w-5" />} />
        <StatCard label="Low stock alerts" value={String(lowStock.length)} hint="At or below reorder level" icon={<PackageX className="h-5 w-5" />} tone="amber" />
        <StatCard label="Stock value (cost)" value={inr(stockValue)} icon={<IndianRupee className="h-5 w-5" />} tone="emerald" />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card title="Stock levels" className="lg:col-span-2">
          {items.length === 0 ? (
            <EmptyState title="No inventory yet" hint="Add products, hair colours, oils and more." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-stone-100 text-xs uppercase tracking-wide text-stone-400">
                    <th className="px-5 py-3 font-semibold">Item</th>
                    <th className="hidden px-5 py-3 font-semibold sm:table-cell">Category</th>
                    <th className="px-5 py-3 text-right font-semibold">On hand</th>
                    <th className="hidden px-5 py-3 text-right font-semibold md:table-cell">Cost</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-50">
                  {items.map((item) => {
                    const low = item.active && item.quantityOnHand <= item.reorderLevel;
                    return (
                      <tr key={item.id} className={`transition hover:bg-stone-50/60 ${!item.active && "opacity-50"}`}>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-stone-900">{item.name}</p>
                          <p className="text-[11px] text-stone-400">
                            {item.unit} · reorder at {item.reorderLevel}
                          </p>
                        </td>
                        <td className="hidden px-5 py-3 text-stone-600 sm:table-cell">{item.category}</td>
                        <td className="px-5 py-3 text-right">
                          <span className={`font-bold ${low ? "text-amber-600" : "text-stone-800"}`}>
                            {item.quantityOnHand} {item.unit}
                          </span>
                          {low && <Badge tone="amber">low</Badge>}
                        </td>
                        <td className="hidden px-5 py-3 text-right text-stone-600 md:table-cell">
                          {inr(item.costPrice)}
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-1">
                            <StockMovement itemId={item.id} />
                            <EditInventoryButton item={item} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card title="Recent movements" action={<ArrowLeftRight className="h-4 w-4 text-stone-300" />}>
          {transactions.length === 0 ? (
            <EmptyState title="No movements yet" hint="Stock in/out activity will appear here." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {transactions.map((t) => (
                <li key={t.id} className="flex items-center gap-3 px-5 py-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      t.quantity > 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"
                    }`}
                  >
                    {t.quantity > 0 ? "+" : ""}
                    {t.quantity}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-stone-800">{t.item.name}</p>
                    <p className="text-[11px] text-stone-400">
                      {t.type.toLowerCase()} {t.note ? `· ${t.note}` : ""} · {fmtIST(t.createdAt, "dd MMM, hh:mm a")}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
