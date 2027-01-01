import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

interface EmptyPortalCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}

export function EmptyPortalCard({
  icon: Icon,
  title,
  description,
  actionHref,
  actionLabel,
}: EmptyPortalCardProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-[#0B5FFF]">
          <Icon className="h-5 w-5" />
        </span>
        <h2 className="mt-4 text-balance text-base font-semibold text-[#0A2540]">
          {title}
        </h2>
        <p className="mt-1.5 max-w-md text-pretty text-sm text-slate-500">
          {description}
        </p>
        {actionHref && actionLabel && (
          <Link
            href={actionHref}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-[#0B5FFF] px-4 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-[#0042C7]"
          >
            {actionLabel}
          </Link>
        )}
      </CardContent>
    </Card>
  );
}
