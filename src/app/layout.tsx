import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ResolveX — AI Complaint Resolution & Prevention SaaS",
    template: "%s | ResolveX",
  },
  description:
    "Don't just resolve complaints. Prevent them from happening again. AI-powered smart complaint management, root-cause discovery, and prevention intelligence.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col bg-background text-foreground antialiased">
        {children}
      </body>
    </html>
  );
}
