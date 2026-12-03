"use client";

import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { useAuthStatus } from "@/components/use-auth-status";

export function SiteHeader() {
  const status = useAuthStatus();
  const isAuthenticated = status === "user" || status === "admin";

  return (
    <header className="border-b border-border bg-background/80 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Northstar Journal
        </Link>

        <nav className="flex items-center gap-6 text-sm text-muted-foreground">
          <Link href="/">Home</Link>
          <Link href="/posts">Posts</Link>
          {isAuthenticated ? <Link href="/profile">Profile</Link> : null}
        </nav>

        <div className="flex items-center gap-3">
          {status === "admin" ? (
            <Link
              href="/admin"
              className="rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity hover:opacity-85"
            >
              Dashboard
            </Link>
          ) : null}
          {isAuthenticated ? <LogoutButton /> : null}

          {status === "guest" ? (
            <>
              <Link
                href="/login"
                className="rounded-full border border-border px-4 py-2 text-sm font-medium text-foreground"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="inline-flex rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background"
              >
                Join now
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
