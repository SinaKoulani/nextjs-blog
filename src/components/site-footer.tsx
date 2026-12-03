import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 sm:grid-cols-2 sm:items-center">
        <div>
          <Link
            href="/"
            className="text-base font-semibold tracking-tight text-foreground"
          >
            Northstar Journal
          </Link>
          <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
            Thoughtful writing on product, code, and craft.
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-muted-foreground sm:justify-end"
        >
          <Link href="/" className="transition-colors hover:text-foreground">
            Home
          </Link>
          <Link
            href="/posts"
            className="transition-colors hover:text-foreground"
          >
            Posts
          </Link>
        </nav>

        <p className="border-t border-border pt-5 text-xs text-muted-foreground sm:col-span-2">
          © {new Date().getFullYear()} Northstar Journal. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
