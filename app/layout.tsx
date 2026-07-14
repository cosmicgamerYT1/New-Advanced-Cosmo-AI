import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Advanced Cosmo AI",
  description: "Advanced Cosmo AI — your intelligent chat assistant.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-cosmo-bg text-cosmo-text antialiased">
        <div className="cosmo-space" aria-hidden="true" />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
