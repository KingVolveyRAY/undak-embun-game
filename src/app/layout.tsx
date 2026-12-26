import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Undak Embun | Game Bertani Pedesaan Nusantara",
  description:
    "Rawat sawah berundak, memancing di empang desa, beternak ayam dan bebek, memasak di tungku pawon, dan bangun desa pedesaan Indonesia yang hidup.",
  applicationName: "Undak Embun",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Undak Embun",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#2C1F17",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="bg-[#1C140F] text-[#F4E7CF] antialiased overflow-hidden select-none">
        {children}
      </body>
    </html>
  );
}
