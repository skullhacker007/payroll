import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ToastProvider } from "@/components/ui/toast";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "VETANAM — Balanced Enterprise Payroll & Compliance",
  description:
    "VETANAM payroll platform symbolized by Tula — balance and precision. Automated salary payouts, tax compliance, double-entry ledger, JWT & OAuth 2.0 security, and dedicated Admin & Employee portals.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-white text-[#0A2540]">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
