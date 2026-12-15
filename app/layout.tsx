import type { Metadata } from "next";
import Link from "next/link";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import { BookOpen, CalendarCheck, Compass, Hammer, LayoutDashboard, LogOut, Map, MessageCircle, MessageSquareQuote, Plus, Route, ShieldCheck, Warehouse } from "lucide-react";
import "./globals.css";
import { currentUser } from "@/lib/auth";
import { quoteNav } from "@/lib/builder-queries";
import { isAdmin } from "@/lib/admin";
import { logout } from "./actions";
import { Avatar } from "./components/Avatar";
import { Logo } from "./components/Logo";
import { NavLink } from "./components/NavLink";
import { Toaster } from "./components/Toaster";
import { authConfig } from "@/lib/auth/config";
import { GUIDES } from "@/lib/guides";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });

const description = "Rent campervans and motorhomes from owners across India, and plan road trips with route guides, circuits and traveller stories.";

export const metadata: Metadata = {
  metadataBase: new URL(authConfig.appUrl),
  title: "Camper India: campervan rental and road trips across India",
  description,
  applicationName: "Camper India",
  keywords: ["campervan rental India", "caravan rental", "motorhome hire India", "campervan road trip", "vanlife India", "campervan builders India"],
  openGraph: { type: "website", siteName: "Camper India", locale: "en_IN", title: "Camper India", description, url: "/" },
  twitter: { card: "summary_large_image", title: "Camper India", description },
  // Google Search Console "HTML tag" check. Not needed when the domain is verified through a DNS TXT record.
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  const [quotes, admin] = user ? await Promise.all([quoteNav(user.id), isAdmin()]) : [null, false];
  return (
    <html lang="en" className={`${jakarta.variable} ${bricolage.variable}`}>
      <body className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 border-b border-stone-900/[0.06] bg-white/85 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 py-3 sm:flex-nowrap sm:px-6">
            <Link href="/" className="mr-auto" aria-label="Camper India home"><Logo /></Link>
            {user ? (
              <form action={logout} className="flex items-center gap-2 sm:order-last">
                <span className="hidden text-right leading-tight sm:block">
                  <span className="block text-sm font-bold">{user.name}</span>
                  <span className="block text-xs text-stone-500 capitalize">{user.role}</span>
                </span>
                <Link href={`/travellers/${user.id}`} title="Your profile and badges" className="rounded-full transition hover:opacity-85">
                  <Avatar name={user.name} size="sm" />
                </Link>
                <button title="Log out" className="grid h-9 w-9 cursor-pointer place-items-center rounded-full text-stone-500 transition hover:bg-stone-100 hover:text-stone-900">
                  <LogOut className="h-4 w-4" />
                  <span className="sr-only">Log out</span>
                </button>
              </form>
            ) : (
              <div className="flex items-center gap-2 sm:order-last">
                <Link href="/login" className="hidden rounded-full px-4 py-2 text-sm font-semibold text-stone-700 hover:bg-stone-100 sm:block">
                  Become a host
                </Link>
                <Link href="/login" className="btn-dark rounded-full px-5">Log in</Link>
              </div>
            )}
            <nav className="-mx-4 flex w-[calc(100%+2rem)] gap-1 overflow-x-auto px-4 pb-1 sm:mx-0 sm:w-auto sm:overflow-visible sm:px-0 sm:pb-0 max-sm:order-last [scrollbar-width:none]">
              <NavLink href="/"><Compass className="h-4 w-4" />Explore</NavLink>
              <NavLink href="/circuits"><Map className="h-4 w-4" />Circuits</NavLink>
              <NavLink href="/stories"><BookOpen className="h-4 w-4" />Stories</NavLink>
              <NavLink href="/builders"><Hammer className="h-4 w-4" />Builders</NavLink>
              {user?.role === "renter" && <NavLink href="/trips"><Route className="h-4 w-4" />My trips</NavLink>}
              {user?.role === "host" && <NavLink href="/host"><LayoutDashboard className="h-4 w-4" />Dashboard</NavLink>}
              {user?.role === "host" && <NavLink href="/host/bookings"><CalendarCheck className="h-4 w-4" />Bookings</NavLink>}
              {user && <NavLink href="/messages"><MessageCircle className="h-4 w-4" />Messages</NavLink>}
              {quotes?.builder && <NavLink href="/workshop"><Warehouse className="h-4 w-4" />Workshop<Count n={quotes.builderUnread} /></NavLink>}
              {quotes && quotes.sent > 0 && <NavLink href="/quotes"><MessageSquareQuote className="h-4 w-4" />Quotes<Count n={quotes.requesterUnread} /></NavLink>}
              {user?.role === "host" && <NavLink href="/host/vans/new"><Plus className="h-4 w-4" />List a van</NavLink>}
              {admin && <NavLink href="/admin"><ShieldCheck className="h-4 w-4" />Admin</NavLink>}
            </nav>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10">{children}</main>
        <Toaster />
        <footer className="bg-night mt-16 text-white/70">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-[2fr_1fr_1fr] sm:px-6">
            <div className="space-y-3">
              <Logo light />
              <p className="max-w-sm text-sm">Campervans and motorhomes from real owners, for the open roads of India. From Spiti switchbacks to Konkan beaches.</p>
            </div>
            <div className="space-y-2 text-sm">
              <p className="font-bold text-white">Travel</p>
              <Link href="/" className="block hover:text-white">Explore vans</Link>
              <Link href="/circuits" className="block hover:text-white">Campervan circuits</Link>
              <Link href="/stories" className="block hover:text-white">Travel stories</Link>
              <Link href="/guides" className="block hover:text-white">Road trip guides</Link>
              {user?.role === "renter" && <Link href="/trips" className="block hover:text-white">My trips</Link>}
            </div>
            <div className="space-y-2 text-sm">
              <p className="font-bold text-white">Host</p>
              <Link href={user?.role === "host" ? "/host/vans/new" : "/login"} className="block hover:text-white">List your van</Link>
              {user?.role === "host" && <Link href="/host" className="block hover:text-white">Host dashboard</Link>}
              <p className="pt-3 font-bold text-white">Build</p>
              <Link href="/builders" className="block hover:text-white">Find a campervan builder</Link>
              <Link href={quotes?.builder ? "/workshop" : "/builders/join"} className="block hover:text-white">{quotes?.builder ? "Your workshop" : "List your workshop"}</Link>
            </div>
          </div>
          <nav aria-label="Campervan guides" className="mx-auto flex max-w-7xl flex-wrap gap-x-5 gap-y-2 border-t border-white/10 px-4 py-5 text-sm sm:px-6">
            {GUIDES.map((g) => <Link key={g.slug} href={`/${g.slug}`} className="hover:text-white">{g.title}</Link>)}
          </nav>
          <p className="mx-auto max-w-7xl border-t border-white/10 px-4 py-5 text-xs text-white/40 sm:px-6">Camper India MVP · demo build</p>
        </footer>
      </body>
    </html>
  );
}

function Count({ n }: { n: number }) {
  if (!n) return null;
  return <span className="ml-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand-500 px-1 text-[11px] font-bold text-white">{n}</span>;
}
