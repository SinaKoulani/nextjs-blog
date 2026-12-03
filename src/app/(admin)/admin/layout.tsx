import type { ReactNode } from "react";
import Link from "next/link";
import { RequireAuth } from "@/components/require-auth";
import { LogoutButton } from "@/components/logout-button";

type AdminLayoutProps = {
  children: ReactNode;
};

const ADMIN_NAVIGATION = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/posts", label: "Posts" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/tags", label: "Tags" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/analytics", label: "Analytics" },
] as const;

export default function AdminLayout({ children }: AdminLayoutProps) {
  return (
    <RequireAuth>
      <div className="flex min-h-screen flex-col bg-[#282c34] text-[#abb2bf]">
        <header className="border-b border-[#3e4451] bg-[#21252b]">
          <div className="mx-auto flex w-full max-w-screen-2xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:min-h-16 lg:py-0">
            <Link
              href="/admin"
              className="font-semibold tracking-tight text-[#d7dae0]"
            >
              Admin <span className="text-[#d19a66]">Dashboard</span>
            </Link>

            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="rounded-full border border-[#3e4451] px-4 py-2 text-sm text-[#abb2bf] transition-colors hover:border-[#d19a66]/50 hover:text-[#d19a66]"
              >
                View site
              </Link>
              <LogoutButton />
            </div>

            <nav
              aria-label="Admin navigation"
              className="flex w-full gap-1 overflow-x-auto pb-1 lg:hidden"
            >
              {ADMIN_NAVIGATION.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className="shrink-0 rounded-lg px-3 py-2 text-sm text-[#abb2bf] transition-colors hover:bg-[#d19a66]/10 hover:text-[#d19a66]"
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </header>

        <div className="flex flex-1">
          <aside className="hidden w-64 shrink-0 border-r border-[#3e4451] bg-[#21252b] lg:block">
            <div className="flex h-16 items-center border-b border-[#3e4451] px-6">
              <span className="mr-3 h-2.5 w-2.5 rounded-full bg-[#d19a66] shadow-[0_0_16px_rgba(209,154,102,0.4)]" />
              <span className="font-semibold tracking-tight text-[#d7dae0]">
                Northstar <span className="text-[#d19a66]">Admin</span>
              </span>
            </div>

            <nav className="p-4">
              <div className="space-y-1">
                {ADMIN_NAVIGATION.map(({ href, label }) => (
                  <Link
                    key={href}
                    href={href}
                    className="block rounded-lg px-3 py-2.5 text-sm text-[#abb2bf] transition-colors hover:bg-[#d19a66]/10 hover:text-[#d19a66]"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            </nav>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col">
            <main className="flex-1 p-6 md:p-8">{children}</main>
          </div>
        </div>
      </div>
    </RequireAuth>
  );
}
