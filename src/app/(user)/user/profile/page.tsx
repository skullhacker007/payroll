import { notFound } from "next/navigation";
import {
  Landmark,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { getSession } from "@/server/auth/session";
import { getEmployeePortalData } from "@/server/services/employee-portal";

export const instant = false;

export default async function UserProfilePage() {
  const session = await getSession();
  if (!session || session.role !== "user") {
    notFound();
  }

  const portal = getEmployeePortalData(session);
  const profile = portal.profile;

  if (!profile) {
    return (
      <div className="space-y-6 sm:space-y-8">
        <div>
          <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
            Profile, Statutory IDs &amp; Bank
          </h1>
          <p className="mt-1 text-pretty text-sm text-slate-500">
            Fresh account created from scratch. Only verified sign-in details
            are shown until you complete onboarding.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCircle className="h-4 w-4 text-[#0B5FFF]" />
                Account Identity
              </CardTitle>
              <Badge variant="warning">Onboarding Pending</Badge>
            </CardHeader>
            <CardContent className="grid gap-4 p-5 text-sm sm:grid-cols-2">
              <div className="min-w-0">
                <p className="text-xs text-slate-500">Full Name</p>
                <p className="mt-0.5 truncate font-semibold text-[#0A2540]">
                  {session.name}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-slate-500">Work Email</p>
                <p className="mt-0.5 flex items-center gap-1.5 truncate font-medium text-[#0A2540]">
                  <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{session.email}</span>
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-slate-500">Department</p>
                <p className="mt-0.5 font-medium text-[#0A2540]">
                  {session.department}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-slate-500">Employee ID</p>
                <p className="mt-0.5 text-slate-400">Assigned on joining</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Landmark className="h-4 w-4 text-[#0B5FFF]" />
                Bank &amp; Statutory Details
              </CardTitle>
              <Badge variant="neutral">Not Submitted</Badge>
            </CardHeader>
            <CardContent className="space-y-3 p-5 text-sm text-slate-500">
              <p className="text-pretty">
                Bank account, IFSC, PAN, Aadhaar, UAN, PF Member ID, blood
                group, and emergency contact have not been submitted yet.
              </p>
              <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#0B5FFF]" />
                <span>
                  Sensitive IDs are always stored masked and verified by Admin
                  Payroll before payouts begin.
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-balance text-2xl font-semibold tracking-tight text-[#0A2540]">
          Profile, IDs &amp; Bank
        </h1>
        <p className="mt-1 text-pretty text-sm text-slate-500">
          Your work details, masked ID numbers, and salary bank account.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCircle className="h-4 w-4 text-[#0B5FFF]" />
              Employee Details
            </CardTitle>
            <Badge variant="info">{profile.employmentType}</Badge>
          </CardHeader>
          <CardContent className="grid gap-4 p-5 text-sm sm:grid-cols-2">
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Full Name</p>
              <p className="mt-0.5 truncate font-semibold text-[#0A2540]">
                {session.name}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Employee Number</p>
              <p className="mt-0.5 font-mono font-medium text-[#0A2540]">
                {profile.employeeId}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Work Email</p>
              <p className="mt-0.5 flex items-center gap-1.5 truncate font-medium text-[#0A2540]">
                <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{session.email}</span>
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Phone</p>
              <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[#0A2540]">
                <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                {profile.phone}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">
                Designation &amp; Department
              </p>
              <p className="mt-0.5 font-medium text-[#0A2540]">
                {profile.designation} · {session.department}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Reporting Manager</p>
              <p className="mt-0.5 font-medium text-[#0A2540]">
                {profile.managerName}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Work Location</p>
              <p className="mt-0.5 flex items-center gap-1.5 font-medium text-[#0A2540]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                {profile.workLocation}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">Date of Joining · Tenure</p>
              <p className="mt-0.5 font-medium text-[#0A2540]">
                {formatDate(profile.dateOfJoining)} · {portal.tenureDisplay}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Landmark className="h-4 w-4 text-[#0B5FFF]" />
              Salary Bank Account
            </CardTitle>
            <Badge variant="success">Verified</Badge>
          </CardHeader>
          <CardContent className="space-y-4 p-5 text-sm">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="min-w-0">
                <p className="text-xs text-slate-500">Bank Name</p>
                <p className="mt-0.5 font-semibold text-[#0A2540]">
                  {profile.bankName}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-slate-500">IFSC Code</p>
                <p className="mt-0.5 font-mono font-medium text-[#0A2540]">
                  {profile.bankIfsc}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-slate-500">Account Number</p>
                <p className="mt-0.5 font-mono font-medium text-[#0A2540]">
                  {profile.bankAccountMask}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-slate-500">Notice Period</p>
                <p className="mt-0.5 font-medium text-[#0A2540]">
                  {profile.noticePeriodDays} days
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2.5 text-xs text-slate-600">
              <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                Bank, PAN, and UAN updates require Admin Payroll verification.
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>ID &amp; Tax Numbers</CardTitle>
            <Badge variant="success">Verified</Badge>
          </CardHeader>
          <CardContent className="grid gap-4 p-5 text-sm sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs text-slate-500">PAN</p>
              <p className="mt-0.5 font-mono font-medium text-[#0A2540]">
                {profile.panMask}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Aadhaar (Masked)</p>
              <p className="mt-0.5 font-mono font-medium text-[#0A2540]">
                {profile.aadhaarMask}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">EPF UAN</p>
              <p className="mt-0.5 font-mono font-medium text-[#0A2540]">
                {profile.uanMask}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">PF Member ID</p>
              <p className="mt-0.5 font-mono text-xs font-medium text-[#0A2540]">
                {profile.pfMemberId}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">ESI Status</p>
              <p className="mt-0.5 font-medium text-[#0A2540]">
                {profile.esiApplicable
                  ? profile.esiIpNumber
                  : "Exempt (above ₹21,000/mo ceiling)"}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Income Tax Regime</p>
              <p className="mt-0.5 font-medium text-[#0A2540]">
                {profile.taxRegime === "new"
                  ? "New Regime (FY 2026-27)"
                  : "Old Regime (FY 2026-27)"}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
