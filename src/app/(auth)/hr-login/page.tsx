import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "HR Portal Sign In | VETANAM",
  robots: {
    index: false,
    follow: false,
  },
};

export default function HrLoginPage() {
  return (
    <AuthForm
      role="hr"
      showDevDemoLogin={process.env.NODE_ENV === "development"}
    />
  );
}
