import { notFound } from "next/navigation";
import { Droplets, HeartPulse, ShieldCheck, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyPortalCard } from "@/components/user/empty-portal-card";
import { formatCurrency, formatDate, formatStatusLabel } from "@/lib/utils";
import { getSession } from "@/server/auth/session";
import { getNomineeShareTotals } from "@/server/services/employee-lifecycle";
import { getEmployeePortalData } from "@/server/services/employee-portal";

export const instant = false;

export default async function UserBenefitsPage() {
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
            Insurance, Family, Blood Group &amp; Nominees
          </h1>
          <p className="mt-1 text-pretty text-sm text-slate-500">
            Employer-sponsored coverage, blood group, dependent family members,
            and statutory nominee allocations.
          </p>
        </div>
        <EmptyPortalCard
          icon={HeartPulse}
          title="No Benefits or Nominees Added Yet"
          description="Your insurance policies, blood group, family members, and statutory nominees (EPF, Gratuity, Term Life) start blank until provided during onboarding."
          actionHref="/user/lifecycle"
          actionLabel="View Onboarding Checklist"
        />
      </div>
    );
  }

  const profile = portal.profile;
  const nomineeTotals = getNomineeShareTotals(portal.nominees);
  const schemes = Array.from(nomineeTotals.entries());

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
          Insurance, Family, Blood Group &amp; Nominees
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-500">
          Company-provided policy allotted to you, blood group, family details,
          and nominees. Coverage closes on your last working day.
        </p>
      </div>

      <section className="grid grid-cols-1 gap-4">
        {portal.insurancePolicies.map((policy) => (
          <Card key={policy.id}>
            <CardHeader>
              <div className="min-w-0">
                <CardTitle className="truncate text-sm">{policy.type}</CardTitle>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {policy.insurer}
                </p>
              </div>
              <Badge variant="success">Active</Badge>
            </CardHeader>
            <CardContent className="space-y-3 p-5 text-sm">
              <div>
                <p className="text-xs text-slate-500">Sum Insured</p>
                <p className="mt-0.5 font-mono text-2xl font-semibold text-[#0A2540]">
                  {formatCurrency(policy.sumInsuredCents)}
                </p>
              </div>
              <div className="space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <div className="flex justify-between gap-2">
                  <span>Policy No.</span>
                  <span className="font-mono font-medium text-[#0A2540]">
                    {policy.policyNumber}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>e-Card ID</span>
                  <span className="font-mono font-medium text-[#0A2540]">
                    {policy.ecardId}
                  </span>
                </div>
                {policy.tpaName && (
                  <div className="flex justify-between gap-2">
                    <span>TPA</span>
                    <span className="font-medium text-[#0A2540]">
                      {policy.tpaName}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span>Covered Lives</span>
                  <span className="font-medium text-[#0A2540]">
                    {policy.coveredMemberCount}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Validity</span>
                  <span className="font-medium text-[#0A2540]">
                    {formatDate(policy.validFrom)} – {formatDate(policy.validTo)}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Coverage Ends</span>
                  <span className="font-medium text-[#0A2540]">
                    Last working day
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Employer Paid</span>
                  <span className="font-mono font-medium text-emerald-700">
                    {formatCurrency(policy.employerPremiumCents)}/yr
                    {policy.type === "Group Health (GMC)"
                      ? ` (${formatCurrency(Math.round(policy.employerPremiumCents / 12))}/mo)`
                      : ""}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Droplets className="h-4 w-4 text-rose-600" />
              Blood Group &amp; Emergency
            </CardTitle>
            <Badge variant="danger">{profile.bloodGroup}</Badge>
          </CardHeader>
          <CardContent className="space-y-4 p-5 text-sm">
            <div className="rounded-xl bg-rose-50 p-4">
              <p className="text-xs font-medium text-rose-800">
                Primary Employee Blood Group
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-rose-700">
                {profile.bloodGroup}
              </p>
            </div>
            <div className="space-y-2 text-xs text-slate-600">
              <div className="flex justify-between gap-2">
                <span>Emergency Contact</span>
                <span className="font-semibold text-[#0A2540]">
                  {profile.emergencyContactName}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Relationship</span>
                <span className="font-medium text-[#0A2540]">
                  {profile.emergencyContactRelation}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>Phone</span>
                <span className="font-mono font-medium text-[#0A2540]">
                  {profile.emergencyContactPhone}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#0B5FFF]" />
              Family Members
            </CardTitle>
            <Badge variant="info">{portal.familyMembers.length} covered</Badge>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Relation</th>
                  <th className="px-5 py-3">DOB</th>
                  <th className="px-5 py-3">Blood Group</th>
                  <th className="px-5 py-3">Aadhaar</th>
                  <th className="px-5 py-3">Health Cover</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {portal.familyMembers.map((member) => (
                  <tr key={member.id}>
                    <td className="px-5 py-3.5 font-medium whitespace-nowrap text-[#0A2540]">
                      {member.name}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-slate-600">
                      {member.relationship}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap text-slate-600">
                      {formatDate(member.dateOfBirth)}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <Badge variant="danger">{member.bloodGroup}</Badge>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs whitespace-nowrap text-slate-600">
                      {member.aadhaarMask}
                    </td>
                    <td className="px-5 py-3.5 whitespace-nowrap">
                      <Badge
                        variant={
                          member.coveredUnderHealthInsurance
                            ? "success"
                            : "neutral"
                        }
                      >
                        {member.coveredUnderHealthInsurance
                          ? "Covered"
                          : "Not Covered"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2">
              <HeartPulse className="h-4 w-4 text-[#0B5FFF]" />
              Insurance &amp; PF Nominees
            </CardTitle>
            <p className="mt-0.5 text-xs text-slate-500">
              Each plan adds up to 100% and is verified.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {schemes.map(([scheme, total]) => (
              <Badge
                key={scheme}
                variant={total === 100 ? "success" : "warning"}
                className="whitespace-nowrap"
              >
                {scheme}: {total}%
              </Badge>
            ))}
          </div>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50 text-xs font-medium text-slate-500">
              <tr>
                <th className="px-5 py-3">Scheme</th>
                <th className="px-5 py-3">Nominee</th>
                <th className="px-5 py-3">Relation</th>
                <th className="px-5 py-3 text-right">Share</th>
                <th className="px-5 py-3">Guardian (if Minor)</th>
                <th className="px-5 py-3">KYC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {portal.nominees.map((nom) => (
                <tr key={nom.id}>
                  <td className="px-5 py-3.5 font-medium whitespace-nowrap text-[#0A2540]">
                    {nom.scheme}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap text-[#0A2540]">
                    {nom.nomineeName}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap text-slate-600">
                    {nom.relationship}
                  </td>
                  <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#0B5FFF]">
                    {nom.sharePercent}%
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap text-slate-600">
                    {nom.isMinor ? nom.guardianName : "—"}
                  </td>
                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <Badge
                      variant={
                        nom.kycStatus === "verified" ? "success" : "warning"
                      }
                    >
                      {formatStatusLabel(nom.kycStatus)}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <CardContent className="flex items-center gap-2 border-t border-slate-100 p-4 text-xs text-slate-600">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            EPF e-Nomination (Form 2) and Gratuity Nomination (Form F) are
            synced with your HR record and locked for payout protection.
          </span>
        </CardContent>
      </Card>
    </div>
  );
}
