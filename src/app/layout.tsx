import type { Metadata } from "next";
import { AppProviders } from "@/components/layout/app-providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Kairos",
  description: "AI-powered mastery operating system for students.",
};

const themeScript = `
(() => {
  try {
    const saved = localStorage.getItem("kairos.theme") || "dark";
    const system = window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    const resolved = saved === "system" ? system : saved;
    document.documentElement.classList.toggle("dark", resolved !== "light");
    document.documentElement.style.colorScheme = resolved === "light" ? "light" : "dark";
  } catch {
    document.documentElement.classList.add("dark");
    document.documentElement.style.colorScheme = "dark";
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className="h-full antialiased"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col">
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
