import type { Metadata, Viewport } from "next";
import "@fontsource-variable/noto-sans-telugu/wght.css";
import "@fontsource-variable/inter/wght.css";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { RegisterSW } from "@/components/register-sw";

export const metadata: Metadata = {
  title: "అక్షర · Akshar",
  description: "Telugu stories that use only the aksharas each child has learned, machine-checked before a child sees them.",
  applicationName: "Akshar",
  appleWebApp: { capable: true, title: "Akshar", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = {
  themeColor: "#0F766E",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="te" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <RegisterSW>
          <AppShell>{children}</AppShell>
        </RegisterSW>
      </body>
    </html>
  );
}
