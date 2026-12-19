import "./globals.css";
import { I18nProvider } from "@/i18n/provider";
import { getLocale } from "@/i18n/server";
import { Inter } from "next/font/google";
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/shadcn/toast";
import NetworkStatus from "@/components/network-status";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata = {
  title: "ABC – One Platform. Complete Business Control.",
};

interface Props {
  children: React.ReactNode;
}
/** Layout rasin: mete lang lan ak founisè tradiksyon an. */
export default async function RootLayout({ children }: Props) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={cn("font-sans", inter.variable)}>
      <body>
        <I18nProvider locale={locale}>
          <Toaster />
          <NetworkStatus />
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
