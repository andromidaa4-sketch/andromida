import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Zeyyar Ro7k",
  description: "Team goal tracking and task management app",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
