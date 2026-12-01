import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { currentUser } from "@/lib/auth";
import { logout } from "./actions";

export const metadata: Metadata = {
  title: "Camper India",
  description: "Rent campervans and motorhomes from hosts across India",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  return (
    <html lang="en">
      <body>
        <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/90 backdrop-blur">
          <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 text-sm">
            <Link href="/" className="mr-auto text-lg font-extrabold tracking-tight text-forest-800">
              🚐 Camper<span className="text-brand-600">India</span>
            </Link>
            <Link href="/" className="hover:text-brand-600">Browse vans</Link>
            {user?.role === "renter" && <Link href="/trips" className="hover:text-brand-600">My trips</Link>}
            {user?.role === "host" && <Link href="/host" className="hover:text-brand-600">Host dashboard</Link>}
            {user?.role === "host" && <Link href="/host/bookings" className="hover:text-brand-600">Bookings</Link>}
            {user?.role === "host" && <Link href="/host/vans/new" className="hover:text-brand-600">List a van</Link>}
            {user && <Link href="/messages" className="hover:text-brand-600">Messages</Link>}
            {user ? (
              <form action={logout} className="flex items-center gap-2">
                <span className="rounded-full bg-stone-100 px-2 py-1 text-xs">
                  {user.name} · {user.role}
                </span>
                <button className="text-stone-500 hover:text-stone-900">Log out</button>
              </form>
            ) : (
              <Link href="/login" className="btn">Log in</Link>
            )}
          </nav>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-10 text-xs text-stone-400">
          Camper India MVP · demo build
        </footer>
      </body>
    </html>
  );
}
