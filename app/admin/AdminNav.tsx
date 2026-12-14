"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CalendarCheck, Caravan, Flag, Gauge, Hammer, MessageSquareQuote, ScrollText, Star, Users } from "lucide-react";

const ITEMS = [
  { href: "/admin", label: "Overview", icon: Gauge },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/vans", label: "Vans", icon: Caravan },
  { href: "/admin/builders", label: "Workshops", icon: Hammer },
  { href: "/admin/claims", label: "Page claims", icon: Flag },
  { href: "/admin/stories", label: "Stories", icon: BookOpen },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
  { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
  { href: "/admin/quotes", label: "Quotes", icon: MessageSquareQuote },
  { href: "/admin/log", label: "Moderation log", icon: ScrollText },
];

export function AdminNav() {
  const path = usePathname();
  return (
    <nav className="-mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0 [scrollbar-width:none]">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const on = href === "/admin" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold whitespace-nowrap transition ${on ? "bg-ink-900 text-white" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900"}`}>
            <Icon className="h-4 w-4" /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
