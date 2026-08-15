"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Scissors,
  LayoutDashboard,
  CalendarDays,
  Users,
  Sparkles,
  Receipt,
  UserCog,
  Package,
  Gift,
  BellRing,
  Settings,
  LogOut,
} from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/appointments", label: "Appointments", icon: CalendarDays },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/services", label: "Services", icon: Sparkles },
  { href: "/billing", label: "Billing", icon: Receipt },
  { href: "/staff", label: "Staff", icon: UserCog },
  { href: "/inventory", label: "Inventory", icon: Package },
  { href: "/loyalty", label: "Loyalty & Offers", icon: Gift },
  { href: "/reminders", label: "Reminders", icon: BellRing },
  { href: "/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({
  salonName,
  staffName,
  staffRole,
}: {
  salonName: string;
  staffName: string;
  staffRole: string;
}) {
  const pathname = usePathname();

  return (
    <aside className="sidebar-scroll flex h-full w-60 shrink-0 flex-col overflow-y-auto bg-stone-900 text-stone-300">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-600 text-white">
          <Scissors className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-white">{salonName}</p>
          <p className="truncate text-[11px] text-stone-500">Salon CRM</p>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 px-3">
        {NAV.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                  ? "bg-rose-600/15 text-rose-300"
                  : "text-stone-400 hover:bg-stone-800 hover:text-stone-100"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-stone-800 px-3 py-4">
        <div className="flex items-center gap-3 px-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-700 text-xs font-bold text-white">
            {staffName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">{staffName}</p>
            <p className="truncate text-[11px] text-stone-500">{staffRole.toLowerCase()}</p>
          </div>
          <form action={logoutAction}>
            <button
              type="submit"
              title="Sign out"
              className="rounded-lg p-2 text-stone-500 transition hover:bg-stone-800 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </aside>
  );
}
