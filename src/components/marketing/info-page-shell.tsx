import Link from "next/link";
import { ArrowLeft } from "lucide-react";

interface InfoPageShellProps {
  category: "Resources" | "Company" | "Legal";
  title: string;
  description: string;
  updatedAt?: string;
  children: React.ReactNode;
}

export function InfoPageShell({
  category,
  title,
  description,
  updatedAt,
  children,
}: InfoPageShellProps) {
  return (
    <div className="bg-white">
      {/* Page Hero */}
      <section className="bg-[#F8FAFC]">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 transition-colors hover:text-[#0B5FFF]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>

          <p className="mt-5 text-xs font-bold uppercase tracking-widest text-[#0B5FFF]">
            {category}
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0A2540] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600">
            {description}
          </p>
          {updatedAt && (
            <p className="mt-4 text-xs text-slate-500">
              Last updated: {updatedAt}
            </p>
          )}
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        {children}
      </div>
    </div>
  );
}
