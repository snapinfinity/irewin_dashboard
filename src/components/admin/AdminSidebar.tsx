"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Briefcase,
  Building2,
  LayoutDashboard,
  MessageSquareQuote,
  Settings,
  Tag,
  Trash2,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth/useAuth";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/jobs", label: "Jobs", icon: Briefcase },
  { href: "/admin/categories", label: "Categories", icon: Tag },
  { href: "/admin/companies", label: "Companies", icon: Building2 },
  { href: "/admin/reviews", label: "Reviews", icon: MessageSquareQuote },
  { href: "/admin/members", label: "Members", icon: Users },
];

const SUPPORT_ITEMS = [
  { href: "/admin/trash", label: "Trash", icon: Trash2 },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminBrand() {
  return (
    <div className="flex h-16 shrink-0 items-center gap-2 px-5">
      <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Briefcase className="size-4" />
      </div>
      <span className="font-semibold">IREWIN</span>
    </div>
  );
}

/** Shared nav item list — used by the desktop sidebar and the mobile Sheet drawer alike. */
export function AdminNav({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { isAdminOrAbove } = useAuth();
  // Trash is Admin-or-above only (mirrors delete access) — an Employee would
  // otherwise see a link to a page that just tells them they can't use it.
  const supportItems = isAdminOrAbove
    ? SUPPORT_ITEMS
    : SUPPORT_ITEMS.filter((item) => item.href !== "/admin/trash");

  function renderItem(item: (typeof NAV_ITEMS)[number]) {
    const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        className={cn(
          "flex items-center gap-2.5 rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
          active
            ? "bg-sidebar-primary text-sidebar-primary-foreground"
            : "text-muted-foreground hover:bg-sidebar-accent hover:text-foreground",
        )}
      >
        <Icon className="size-4" />
        {item.label}
      </Link>
    );
  }

  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-4 py-2">
      <div>
        <p className="px-3.5 pb-2 text-xs font-medium tracking-wide text-muted-foreground">
          GENERAL
        </p>
        <div className="space-y-1">{NAV_ITEMS.map(renderItem)}</div>
      </div>
      <div>
        <p className="px-3.5 pb-2 text-xs font-medium tracking-wide text-muted-foreground">
          SUPPORT
        </p>
        <div className="space-y-1">{supportItems.map(renderItem)}</div>
      </div>
    </nav>
  );
}

export function AdminSidebar() {
  return (
    <aside className="hidden h-screen w-60 shrink-0 flex-col bg-sidebar md:flex">
      <AdminBrand />
      <AdminNav />
    </aside>
  );
}
