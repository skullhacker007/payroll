import { notFound } from "next/navigation";
import { Gift, Tag, Ticket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyPortalCard } from "@/components/user/empty-portal-card";
import { getSession } from "@/server/auth/session";
import { getEmployeePortalData } from "@/server/services/employee-portal";

export const instant = false;

export default async function UserPerksPage() {
  const session = await getSession();
  if (!session || session.role !== "user") {
    notFound();
  }

  const portal = getEmployeePortalData(session);

  if (!portal.hasPayrollData || portal.rewards.length === 0) {
    return (
      <div className="space-y-6 sm:space-y-8">
        <div>
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
            Offers, Coupons &amp; Gift Cards
          </h1>
          <p className="mt-1 text-pretty text-sm text-slate-500">
            Company offers, discount coupons, and gift cards shared with you.
          </p>
        </div>
        <EmptyPortalCard
          icon={Gift}
          title="No Offers or Gift Cards Yet"
          description="When HR shares festival gift cards, health checkup coupons, or company offers with your account, they will show up here."
        />
      </div>
    );
  }

  const getIcon = (type: "Offer" | "Coupon" | "Gift Card") => {
    if (type === "Gift Card") return Gift;
    if (type === "Coupon") return Ticket;
    return Tag;
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
          Offers, Coupons &amp; Gift Cards
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-500">
          Active benefits, discount coupons, and gift vouchers available to you.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {portal.rewards.map((reward) => {
          const Icon = getIcon(reward.type);
          return (
            <Card key={reward.id}>
              <CardHeader>
                <div className="flex min-w-0 items-center gap-2">
                  <Icon className="h-4 w-4 shrink-0 text-[#0B5FFF]" />
                  <CardTitle className="truncate text-sm">
                    {reward.type}
                  </CardTitle>
                </div>
                <Badge
                  variant={
                    reward.status === "Available" ? "success" : "warning"
                  }
                >
                  {reward.status}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-3 p-5 text-sm">
                <div>
                  <p className="font-semibold text-[#0A2540]">{reward.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {reward.partner}
                  </p>
                </div>
                <p className="font-mono text-lg font-semibold text-[#0B5FFF]">
                  {reward.valueLabel}
                </p>
                <p className="text-xs text-slate-500">
                  Valid until {reward.validUntil}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </section>
    </div>
  );
}
