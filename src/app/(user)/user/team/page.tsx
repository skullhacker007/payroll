import { notFound } from "next/navigation";
import { Laptop, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyPortalCard } from "@/components/user/empty-portal-card";
import { formatDate } from "@/lib/utils";
import { getSession } from "@/server/auth/session";
import { getEmployeePortalData } from "@/server/services/employee-portal";

export const instant = false;

export default async function UserTeamPage() {
  const session = await getSession();
  if (!session || session.role !== "user") {
    notFound();
  }

  const portal = getEmployeePortalData(session);

  if (!portal.hasPayrollData || !portal.profile) {
    return (
      <div className="space-y-6 sm:space-y-8">
        <div>
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
            Team &amp; Assets
          </h1>
          <p className="mt-1 text-pretty text-sm text-slate-500">
            Your reporting line and company items given to you.
          </p>
        </div>
        <EmptyPortalCard
          icon={Users}
          title="No Team or Assets Assigned Yet"
          description="Your manager, team tree, and assigned items (laptop, monitor, access card) will appear here after joining."
          actionHref="/user/lifecycle"
          actionLabel="View Onboarding Checklist"
        />
      </div>
    );
  }

  const manager = portal.teamTree.find((n) => n.level === "manager");
  const self = portal.teamTree.find((n) => n.level === "self");
  const peers = portal.teamTree.filter((n) => n.level === "peer");

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
          Team &amp; Assets
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-500">
          Who you report to and the company items assigned to you.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4 text-[#0B5FFF]" />
            Team Tree
          </CardTitle>
          <Badge variant="info">{portal.profile.department}</Badge>
        </CardHeader>
        <CardContent className="p-6">
          <div className="mx-auto flex max-w-md flex-col items-center gap-3">
            {manager && (
              <div className="w-full rounded-xl bg-slate-50 p-4 text-center">
                <p className="text-[11px] font-medium text-slate-500 uppercase">
                  Manager
                </p>
                <p className="mt-1 text-sm font-semibold text-[#0A2540]">
                  {manager.name}
                </p>
                <p className="text-xs text-slate-500">{manager.role}</p>
              </div>
            )}

            <div className="h-6 w-px bg-slate-200" aria-hidden="true" />

            {self && (
              <div className="w-full rounded-xl bg-blue-50 p-4 text-center">
                <Badge variant="info">You</Badge>
                <p className="mt-1.5 text-sm font-semibold text-[#0A2540]">
                  {self.name}
                </p>
                <p className="text-xs text-slate-600">{self.role}</p>
              </div>
            )}

            {peers.length > 0 && (
              <>
                <div className="h-6 w-px bg-slate-200" aria-hidden="true" />
                <div className="grid w-full gap-3 sm:grid-cols-1">
                  {peers.map((peer) => (
                    <div
                      key={peer.id}
                      className="rounded-xl bg-slate-50 p-4 text-center"
                    >
                      <p className="text-[11px] font-medium text-slate-500 uppercase">
                        Support Team
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[#0A2540]">
                        {peer.name}
                      </p>
                      <p className="text-xs text-slate-500">{peer.role}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Laptop className="h-4 w-4 text-[#0B5FFF]" />
            Assigned Assets
          </CardTitle>
          <Badge variant="neutral">{portal.assets.length} items</Badge>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-4 py-3 text-left whitespace-nowrap">Item</th>
                <th className="px-4 py-3 text-left whitespace-nowrap">Model</th>
                <th className="px-4 py-3 text-left whitespace-nowrap">Serial</th>
                <th className="px-4 py-3 text-left whitespace-nowrap">Given On</th>
                <th className="px-4 py-3 text-center whitespace-nowrap">Condition</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {portal.assets.map((asset) => (
                <tr key={asset.id} className="hover:bg-slate-50/60">
                  <td className="px-4 py-3.5 align-middle font-medium whitespace-nowrap text-[#0A2540]">
                    {asset.item}
                  </td>
                  <td className="px-4 py-3.5 align-middle whitespace-nowrap text-slate-700">
                    {asset.brandModel}
                  </td>
                  <td className="px-4 py-3.5 align-middle font-mono text-xs whitespace-nowrap text-slate-500">
                    {asset.serialMask}
                  </td>
                  <td className="px-4 py-3.5 align-middle whitespace-nowrap text-slate-600 tabular-nums">
                    {formatDate(asset.assignedDate)}
                  </td>
                  <td className="px-4 py-3.5 align-middle text-center whitespace-nowrap">
                    <Badge variant="success">{asset.condition}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
