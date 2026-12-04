import type { Metadata, Viewport } from "next";
import {
  Bricolage_Grotesque,
  Inter,
  Cormorant_Garamond,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/components/auth-provider";
import { StartupSplash } from "@/components/startup-splash";
import { ThemeProvider } from "@/components/theme-provider";
import { APP_NAME, APP_TAGLINE } from "@/lib/constants";
import { DeviceObserver } from "@/lib/use-device";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EDF1EC" },
    { media: "(prefers-color-scheme: dark)", color: "#101D17" },
  ],
};

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://stuvity.vercel.app"),
  title: {
    default: `${APP_NAME} — ${APP_TAGLINE}`,
    template: `%s · ${APP_NAME}`,
  },
  description:
    "StuVity is an independent AI-powered study studio for Classes 8–12: personal tutor, calm timetable planner, curated notes library, and mindful breaks.",
  openGraph: {
    type: "website",
    url: "https://stuvity.vercel.app",
    siteName: APP_NAME,
    title: `${APP_NAME} — ${APP_TAGLINE}`,
    description:
      "AI-powered study studio for Classes 8–12: Gyani Baba tutor, Punctual Pandit planner, Padhaku Corner notes library, and Chillama lounge.",
    images: [{ url: "/backdrops/home.jpg", width: 1200, height: 630, alt: "StuVity Study Studio" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${APP_NAME} — ${APP_TAGLINE}`,
    description:
      "Independent AI-powered study studio for Classes 8–12.",
    images: ["/backdrops/home.jpg"],
  },
};

const THEME_BOOTSTRAP_SCRIPT = `(function(){try{var t=localStorage.getItem("stuvity_theme_v2");if(t==="dark"||t==="midnight"||t==="emerald")t="forest";else if(t==="light"||t==="daylight")t="oat";else if(t==="sunset")t="sand";if(t!=="oat"&&t!=="forest"&&t!=="sand")t="oat";var r=document.documentElement;r.setAttribute("data-theme",t);if(t==="forest")r.classList.add("dark");else r.classList.remove("dark");}catch(e){}})();`;

const SERVICE_WORKER_REGISTRATION_SCRIPT = `(function(){try{if("serviceWorker" in navigator){navigator.serviceWorker.register("/sw.js").catch(function(){})}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${bricolage.variable} ${inter.variable} ${cormorant.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP_SCRIPT }} />
        {process.env.NODE_ENV === "production" && (
          <script dangerouslySetInnerHTML={{ __html: SERVICE_WORKER_REGISTRATION_SCRIPT }} />
        )}
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <DeviceObserver />
          <StartupSplash />
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
