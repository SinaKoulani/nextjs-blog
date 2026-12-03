"use client";

import Link from "next/link";
import { useAuthStatus } from "@/components/use-auth-status";

export function HomeAccountAction() {
  const status = useAuthStatus();

  if (status === "checking") {
    return (
      <span
        aria-hidden="true"
        className="inline-flex h-11 w-36 rounded-full border border-border"
      />
    );
  }

  const isAuthenticated = status === "user" || status === "admin";

  return (
    <Link
      href={isAuthenticated ? "/profile" : "/signup"}
      className="inline-flex rounded-full border border-border px-5 py-3 text-sm font-medium text-foreground"
    >
      {isAuthenticated ? "Manage your profile" : "Create account"}
    </Link>
  );
}
