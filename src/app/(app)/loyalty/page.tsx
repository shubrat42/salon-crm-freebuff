import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { fmtIST } from "@/lib/dates";
import { inr } from "@/lib/money";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { Gift, Award, Crown, TrendingUp } from "lucide-react";
import { POINTS_PER_HUNDRED } from "@/lib/loyalty";
import LoyaltyClient, { EditOfferButton } from "@/components/loyalty/LoyaltyClient";

export const dynamic = "force-dynamic";

export const metadata = { title: "Loyalty & Offers — Salon CRM" };

const TIERS = [
  {
    name: "Silver",
    tone: "stone",
    perks: ["1 point per ₹100 billed", "Birthday discount"],
  },
  {
    name: "Gold",
    tone: "amber",
    perks: ["1.5 points per ₹100 billed", "Priority booking", "Free hair spa every 10 visits"],
  },
  {
    name: "Platinum",
    tone: "violet",
    perks: ["2 points per ₹100 billed", "Complimentary bridal trial", "Exclusive offers & events"],
  },
];

export default async function LoyaltyPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const params = await searchParams;

  const [offers, topClients, recentPoints] = await Promise.all([
    prisma.offer.findMany({ orderBy: [{ active: "desc" }, { createdAt: "desc" }] }),
    prisma.client.findMany({
      where: { loyaltyPoints: { gt: 0 } },
      orderBy: { loyaltyPoints: "desc" },
      take: 5,
    }),
    prisma.loyaltyPointEntry.findMany({
      include: { client: true },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const activeOffers = offers.filter((o) => o.active).length;
  const totalPoints = topClients.reduce((s, c) => s + c.loyaltyPoints, 0);
  const members = await prisma.client.count({
    where: { membershipTier: { not: "NONE" } },
  });

  return (
    <div>
      <PageHeader
        title="Loyalty & Offers"
        subtitle={`${POINTS_PER_HUNDRED} point per ₹100 spent`}
        actions={<LoyaltyClient initialNew={params.new === "1"} />}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Active offers" value={String(activeOffers)} icon={<Gift className="h-5 w-5" />} tone="rose" />
        <StatCard label="Members" value={String(members)} hint="Silver, Gold or Platinum" icon={<Crown className="h-5 w-5" />} tone="amber" />
        <StatCard label="Points in circulation" value={String(totalPoints)} icon={<Award className="h-5 w-5" />} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Tiers */}
        <Card title="Membership tiers">
          <div className="space-y-3 p-5">
            {TIERS.map((tier) => (
              <div key={tier.name} className="rounded-xl border border-stone-200 p-4">
                <div className="flex items-center gap-2">
                  <Badge tone={tier.tone}>{tier.name}</Badge>
                </div>
                <ul className="mt-2 space-y-1 text-xs text-stone-600">
                  {tier.perks.map((perk) => (
                    <li key={perk} className="flex items-start gap-1.5">
                      <span className="mt-0.5 text-emerald-500">✓</span> {perk}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <p className="text-[11px] text-stone-400">
              Set a client&apos;s tier from their profile. Points can also be adjusted manually per
              client.
            </p>
          </div>
        </Card>

        {/* Top clients */}
        <Card title="Top clients by points">
          {topClients.length === 0 ? (
            <EmptyState title="No points awarded yet" />
          ) : (
            <ul className="divide-y divide-stone-100">
              {topClients.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/clients/${c.id}`}
                    className="flex items-center gap-3 px-5 py-3 transition hover:bg-stone-50"
                  >
                    <TrendingUp className="h-4 w-4 text-stone-300" />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium text-stone-800">
                      {c.name}
                    </span>
                    <span className="text-sm font-bold text-amber-600">{c.loyaltyPoints} pts</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Offers */}
        <Card title={`Offers (${offers.length})`} className="lg:col-span-2">
          {offers.length === 0 ? (
            <EmptyState title="No offers yet" hint="Create your first promo — festive offers, referral bonuses…" />
          ) : (
            <ul className="divide-y divide-stone-100">
              {offers.map((offer) => {
                const expired = offer.validTo && offer.validTo.getTime() < Date.now();
                return (
                  <li key={offer.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                      <Gift className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-stone-900">{offer.title}</p>
                        {!offer.active && <Badge tone="stone">inactive</Badge>}
                        {expired && <Badge tone="red">expired</Badge>}
                      </div>
                      <p className="truncate text-xs text-stone-500">
                        {offer.discountType === "PERCENTAGE" ? `${offer.discountValue}% off` : `${inr(offer.discountValue)} off`}
                        {offer.minSpend > 0 && ` on min. spend ${inr(offer.minSpend)}`}
                        {offer.validTo && ` · valid till ${fmtIST(offer.validTo, "dd MMM yyyy")}`}
                      </p>
                    </div>
                    <EditOfferButton offer={offer} />
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* Points activity */}
      <div className="mt-6">
        <Card title="Recent points activity">
          {recentPoints.length === 0 ? (
            <EmptyState title="No activity yet" hint="Points earned on bills will appear here." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {recentPoints.map((entry) => (
                <li key={entry.id} className="flex items-center gap-3 px-5 py-2.5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      entry.points > 0 ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"
                    }`}
                  >
                    {entry.points > 0 ? `+${entry.points}` : entry.points}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-stone-800">
                      {entry.client.name}{" "}
                      <span className="font-normal text-stone-400">· {entry.reason}</span>
                    </p>
                    <p className="text-[11px] text-stone-400">{fmtIST(entry.createdAt, "dd MMM yyyy, hh:mm a")}</p>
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
