import "./globals.css";
import "./site.css";
import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Geist_Mono } from "next/font/google";
import Nav from "@/components/Nav";
import { Footer } from "@/components/ui";
import { SITE } from "@/data/site";
import { SHARE_IMAGE } from "@/lib/meta";

// Satoshi (Indian Type Foundry via Fontshare, ITF Free Font License — free for commercial use,
// self-hosted as shipped; see ./fonts/LICENSE-Satoshi-FFL.txt). One family carries display and body.
const sans = localFont({
  src: [
    { path: "./fonts/Satoshi-Variable.woff2", weight: "300 900", style: "normal" },
    { path: "./fonts/Satoshi-VariableItalic.woff2", weight: "300 900", style: "italic" },
  ],
  display: "swap",
  variable: "--font-sans",
});
const mono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-mono",
});

const title = `${SITE.name} — ${SITE.role}`;
const description =
  "Applied AI Engineer at the European Central Bank in Frankfurt. I take LLM pipelines and agentic applications from prototype to production, and publish open models and datasets on Hugging Face.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: title, template: `%s — ${SITE.name}` },
  description,
  applicationName: SITE.name,
  authors: [{ name: SITE.name, url: SITE.url }],
  openGraph: { title, description, url: "/", siteName: SITE.name, locale: "en_US", type: "website", images: [SHARE_IMAGE] },
  twitter: { card: "summary_large_image", title, description, images: [SHARE_IMAGE.url] },
};

export const viewport: Viewport = { themeColor: "#0b0c0e" };

/** Every page: the nav over a dark top band, the page, and a dark footer. */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <body>
        <div className="neo font-body antialiased">
          <svg width="0" height="0" aria-hidden className="absolute">
            <defs>
              <linearGradient id="neo-python" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0.5" stopColor="#4B8BBE" />
                <stop offset="0.5" stopColor="#FFD43B" />
              </linearGradient>
            </defs>
          </svg>
          <a href="#main" className="neo-skip">Skip to content</a>
          <Nav first={SITE.first} last={SITE.last} />
          <main id="main">{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
