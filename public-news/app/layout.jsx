import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BackToTop from "@/components/ui/BackToTop";
import NewsTicker from "@/components/ui/NewsTicker";
import PWARegister from "@/components/PWARegister";
import CookieConsent from "@/components/ui/CookieConsent";
import KeyboardShortcuts from "@/components/ui/KeyboardShortcuts";
import RouteTransition from "@/components/RouteTransition";
import { ToastProvider } from "@/components/ui/Toast";
import { AuthProvider } from "@/context/AuthContext";
import JsonLd from "@/components/JsonLd";
import { buildOrganizationSchema } from "@/lib/schema";
import { SITE_NAME } from "@/lib/site";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import { getWebmasterVerification } from "@/lib/webmasterVerification";

const verification = getWebmasterVerification();

export const metadata = {
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    "Public news, reports, articles, and image-rich stories optimized for search discovery.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#0f172a" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        {verification.google && <meta name="google-site-verification" content={verification.google} />}
        {verification.bing && <meta name="msvalidate.01" content={verification.bing} />}
        {verification.yandex && <meta name="yandex-verification" content={verification.yandex} />}
        {verification.baidu && <meta name="baidu-site-verification" content={verification.baidu} />}
        {verification.pinterest && <meta name="p:domain_verify" content={verification.pinterest} />}
        <link rel="alternate" type="application/rss+xml" title="RSS Feed" href="/feed.xml" />
        <GoogleAnalytics />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var t = localStorage.getItem("theme");
                  var m = window.matchMedia("(prefers-color-scheme: dark)").matches;
                  if (t === "dark" || (!t && m)) document.documentElement.classList.add("dark");
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-2.5 focus:bg-accent focus:text-white focus:rounded-lg focus:text-sm focus:font-bold focus:shadow-lg focus:ring-2 focus:ring-white/50"
        >
          Skip to main content
        </a>
        <JsonLd data={buildOrganizationSchema()} />
        <PWARegister />
        <CookieConsent />
        <KeyboardShortcuts />
        <AuthProvider>
        <ToastProvider>
        <div className="min-h-screen flex flex-col">
          <Header />
          <NewsTicker />
          <main id="main-content" className="flex-1">
            <RouteTransition>{children}</RouteTransition>
          </main>
          <Footer />
          <BackToTop />
        </div>
        </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
