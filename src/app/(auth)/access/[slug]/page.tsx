import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AuthForm } from "@/components/auth/auth-form";
import { isValidAdminLoginSlug } from "@/server/auth/admin-security";

export const instant = false;

export const metadata: Metadata = {
  title: "Authorized Access | VETANAM",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

async function SecretAdminGate({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  if (!isValidAdminLoginSlug(slug)) {
    notFound();
  }

  return (
    <AuthForm
      role="admin"
      adminSlug={slug}
      showDevDemoLogin={process.env.NODE_ENV === "development"}
    />
  );
}

export default function SecretAdminLoginPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-40 items-center justify-center text-sm text-slate-500">
          Verifying access...
        </div>
      }
    >
      <SecretAdminGate params={params} />
    </Suspense>
  );
}
