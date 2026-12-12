"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Menu,
  X,
  Sun,
  Moon,
  Computer,
  Phone,
  ChevronRight,
} from "lucide-react";
import { Suspense, useRef, useState } from "react";
import { ROUTES } from "@/constants/routes";
import { SITE, CATEGORY_NAV, BRAND_NAV, brandNavHref } from "@/constants/site";
import { cn } from "@/lib/utils";
import { useHydrated } from "@/hooks/useHydrated";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/redux/hooks";
import { toggleTheme } from "@/redux/slices/themeSlice";
import { HeaderSearchBox, SearchBox, SearchBoxFallback } from "./SearchBox";
import type { RootState } from "@/redux/store";

const navItems = [
  { label: "Home", href: ROUTES.home },
  { label: "Products", href: ROUTES.products },
  { label: "About", href: ROUTES.about },
  { label: "Contact", href: ROUTES.contact },
];

/** Shared interaction styling for the primary navigation and category bar. */
const primaryNavActiveClasses =
  "border-primary/25 bg-primary/10 text-foreground after:via-primary/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] after:absolute after:inset-x-3.5 after:bottom-1 after:h-px after:rounded-full after:bg-gradient-to-r after:from-transparent after:to-transparent after:content-['']";
const primaryNavInactiveClasses =
  "text-foreground/70 hover:text-foreground border-transparent hover:bg-[var(--hover-bg)]";

function primaryNavItemClasses(isActive: boolean, className?: string) {
  return cn(
    "relative rounded-lg border font-medium transition-colors duration-200",
    isActive ? primaryNavActiveClasses : primaryNavInactiveClasses,
    className,
  );
}

function HeaderContactButton() {
  return (
    <Link
      href={ROUTES.contact}
      aria-label="Contact Us"
      className="group/contact focus-visible:ring-offset-background relative ml-2 inline-flex shrink-0 cursor-pointer items-center justify-center rounded-[6px] transition-transform duration-200 hover:scale-[1.08] focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:outline-none active:scale-100"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/assets/cambodia-flag.svg"
        alt=""
        aria-hidden
        width={40}
        height={28}
        className="h-6 w-[34px] rounded-[6px] border border-white/30 object-cover shadow-[0_4px_14px_rgba(2,6,23,0.55)] transition-shadow duration-200 group-hover/contact:shadow-[0_0_18px_rgba(34,211,238,0.4)] sm:h-7 sm:w-10"
      />
    </Link>
  );
}

function Logo() {
  return (
    <Link
      href={ROUTES.home}
      className="group inline-flex shrink-0 items-center gap-3 rounded-xl"
      aria-label="Go to homepage"
    >
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[linear-gradient(140deg,oklch(0.72_0.15_245),oklch(0.62_0.14_285))] text-white shadow-[0_10px_24px_-14px_rgba(56,189,248,0.75)] ring-1 ring-white/15 transition-shadow duration-200 group-hover:shadow-[0_14px_30px_-14px_rgba(56,189,248,0.9)]">
        <Computer className="size-[22px]" strokeWidth={2.5} />
      </span>
      <span className="hidden flex-col gap-1 leading-none whitespace-nowrap sm:flex">
        <span className="font-brand text-lg font-semibold tracking-tight">
          CamboTech
        </span>
        <span className="text-[11px] font-medium tracking-wide text-[var(--app-muted)]">
          {SITE.tagline}
        </span>
      </span>
    </Link>
  );
}

function ThemeToggle() {
  const dispatch = useAppDispatch();
  const mode = useAppSelector((state: RootState) => state.theme.mode);
  // The persisted theme is only known on the client; render a stable label
  // during hydration, then reflect the real mode after mount.
  const hydrated = useHydrated();
  const label = hydrated ? `Switch theme, currently ${mode}` : "Toggle theme";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => dispatch(toggleTheme())}
      aria-label={label}
      title="Toggle theme"
      className="text-foreground/70 hover:text-foreground hover:bg-[var(--hover-bg)]"
    >
      <Sun className="size-[18px] scale-100 rotate-0 transition-all duration-200 dark:scale-0 dark:-rotate-90" />
      <Moon className="absolute size-[18px] scale-0 rotate-90 transition-all duration-200 dark:scale-100 dark:rotate-0" />
    </Button>
  );
}

function CategoryNavItems({
  activeCategory,
}: {
  activeCategory?: string | null;
}) {
  const [isCategoriesOpen, setIsCategoriesOpen] = useState(false);
  const categoriesButtonRef = useRef<HTMLButtonElement>(null);
  const categoriesPanelId = "header-categories";

  const handleCategoriesKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
  ) => {
    if (event.key !== "Escape" || !isCategoriesOpen) return;
    event.preventDefault();
    setIsCategoriesOpen(false);
    categoriesButtonRef.current?.focus();
  };

  return (
    <div className="relative border-t border-[var(--surface-border)] bg-[linear-gradient(180deg,color-mix(in_oklch,var(--surface-strong-bg)_94%,transparent),color-mix(in_oklch,var(--primary)_7%,transparent))] supports-[backdrop-filter]:backdrop-blur-xl">
      <span
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[color-mix(in_oklch,var(--primary)_45%,transparent)] to-transparent"
        aria-hidden
      />
      <div className="mx-auto flex h-14 w-full max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <div
          className="flex min-w-0 flex-1 items-center gap-2"
          onKeyDown={handleCategoriesKeyDown}
        >
          <button
            ref={categoriesButtonRef}
            type="button"
            aria-expanded={isCategoriesOpen}
            aria-controls={categoriesPanelId}
            onClick={() => setIsCategoriesOpen((open) => !open)}
            className={cn(
              "group/categories focus-visible:ring-ring/60 focus-visible:ring-offset-background font-heading text-foreground/80 relative inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 px-0 text-[15px] font-medium whitespace-nowrap transition-colors duration-200 hover:text-[#00A8D6] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
              isCategoriesOpen && "text-[#00A8D6]",
            )}
          >
            <span className="relative">
              All Categories
              <span
                aria-hidden
                className={cn(
                  "absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#00A8D6] transition-opacity duration-200",
                  isCategoriesOpen ? "opacity-100" : "opacity-0",
                )}
              />
            </span>
            <ChevronRight
              className={cn(
                "size-4 shrink-0 transition-transform duration-200 group-hover/categories:translate-x-[3px]",
                isCategoriesOpen && "rotate-90",
              )}
            />
          </button>

          <div
            className={cn(
              "grid min-w-0 transition-all duration-200 ease-out",
              isCategoriesOpen
                ? "pointer-events-auto ml-1 flex-1 grid-cols-[1fr] opacity-100"
                : "pointer-events-none ml-0 flex-none grid-cols-[0fr] opacity-0",
            )}
          >
            <nav
              id={categoriesPanelId}
              aria-label="Product categories"
              aria-hidden={!isCategoriesOpen}
              className="flex min-w-0 [scrollbar-width:none] items-center gap-1 overflow-x-auto overscroll-x-contain [&::-webkit-scrollbar]:hidden"
            >
              {CATEGORY_NAV.map((category) => {
                const isActive = activeCategory === category.slug;

                return (
                  <Link
                    key={category.slug}
                    href={`${ROUTES.products}?category=${category.slug}`}
                    aria-current={isActive ? "page" : undefined}
                    tabIndex={isCategoriesOpen ? undefined : -1}
                    className={cn(
                      "group/item focus-visible:ring-ring/60 focus-visible:ring-offset-background font-heading relative inline-flex h-9 shrink-0 items-center rounded-full px-3.5 text-[15px] font-medium whitespace-nowrap transition-all duration-200 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none sm:px-4",
                      isActive
                        ? "active-pill text-white shadow-[0_10px_24px_-14px_rgba(96,165,250,0.9)]"
                        : "text-foreground/70 hover:text-foreground ring-1 ring-transparent hover:-translate-y-0.5 hover:bg-[linear-gradient(120deg,color-mix(in_oklch,var(--primary)_16%,transparent),color-mix(in_oklch,var(--primary)_5%,transparent))] hover:shadow-[0_10px_22px_-16px_rgba(96,165,250,0.85)] hover:ring-[color-mix(in_oklch,var(--primary)_28%,transparent)]",
                    )}
                  >
                    {category.label}
                    <span
                      aria-hidden
                      className={cn(
                        "via-primary pointer-events-none absolute inset-x-4 -bottom-px h-px origin-center rounded-full bg-gradient-to-r from-transparent to-transparent transition-all duration-300",
                        isActive
                          ? "opacity-0"
                          : "scale-x-0 opacity-0 group-hover/item:scale-x-100 group-hover/item:opacity-100",
                      )}
                    />
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Category navigation row — expandable "All Categories" row. */
function CategoryNav() {
  const searchParams = useSearchParams();

  return <CategoryNavItems activeCategory={searchParams.get("category")} />;
}

function CategoryNavFallback() {
  return <CategoryNavItems />;
}

export function Header() {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const isCatalogPage = pathname === ROUTES.products;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--surface-border)] bg-[var(--nav-bg)] shadow-[0_18px_50px_-38px_rgba(0,0,0,0.8)] supports-[backdrop-filter]:backdrop-blur-2xl">
      <div className="mx-auto flex h-[4.5rem] w-full max-w-7xl items-center justify-between gap-4 px-4 sm:gap-5 sm:px-6 lg:gap-6 lg:px-8">
        <Logo />

        <div className="ml-auto flex min-w-0 items-center gap-4">
          <nav
            className="hidden shrink-0 items-center gap-0.5 xl:flex 2xl:gap-1"
            aria-label="Primary"
          >
            {navItems.map((item) => {
              const isActive =
                item.href === ROUTES.home
                  ? pathname === item.href
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={primaryNavItemClasses(
                    isActive,
                    "px-3.5 py-2.5 text-[15px]",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <HeaderSearchBox />

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle />

            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="xl:hidden"
              onClick={() => setIsMenuOpen((open) => !open)}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-nav"
              aria-label="Toggle navigation menu"
            >
              {isMenuOpen ? (
                <X className="size-5" />
              ) : (
                <Menu className="size-5" />
              )}
            </Button>

            <HeaderContactButton />
          </div>
        </div>
      </div>

      {!isCatalogPage && (
        <Suspense fallback={<CategoryNavFallback />}>
          <CategoryNav />
        </Suspense>
      )}

      <div
        id="mobile-nav"
        className={cn(
          "border-t border-[var(--surface-border)] bg-[var(--surface-strong-bg)] backdrop-blur-2xl transition-all duration-300 ease-in-out xl:hidden",
          isMenuOpen
            ? "max-h-[calc(100dvh-7rem)] overflow-y-auto opacity-100"
            : "max-h-0 overflow-hidden opacity-0",
        )}
      >
        <nav
          className="mx-auto grid max-w-7xl gap-1.5 px-4 py-4 sm:px-6"
          aria-label="Mobile primary"
        >
          <Suspense
            fallback={<SearchBoxFallback mobile className="mb-2 md:hidden" />}
          >
            <SearchBox mobile className="mb-2 md:hidden" />
          </Suspense>

          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setIsMenuOpen(false)}
              className={cn(
                "rounded-lg border px-3.5 py-3 text-[15px] font-medium transition-colors duration-200",
                pathname === item.href
                  ? "border-primary/25 bg-primary/10 text-foreground"
                  : "text-foreground/70 hover:text-foreground border-transparent hover:bg-[var(--hover-bg)]",
              )}
            >
              {item.label}
            </Link>
          ))}

          <div className="border-border/60 mt-2 border-t pt-3">
            <p className="text-foreground/60 mb-2 text-[11px] font-semibold tracking-wider uppercase">
              Shop by category
            </p>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_NAV.map((category) => (
                <Link
                  key={category.slug}
                  href={`${ROUTES.products}?category=${category.slug}`}
                  onClick={() => setIsMenuOpen(false)}
                  className="text-foreground/70 hover:text-foreground rounded-full border border-[var(--surface-border)] bg-[var(--subtle-bg)] px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-200 hover:border-[var(--surface-border-hover)]"
                >
                  {category.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="border-border/60 mt-3 border-t pt-3">
            <p className="text-foreground/60 mb-2 text-[11px] font-semibold tracking-wider uppercase">
              Brands
            </p>
            <div className="flex flex-wrap gap-2">
              {BRAND_NAV.map((brand) => (
                <Link
                  key={brand.label}
                  href={brandNavHref(brand)}
                  onClick={() => setIsMenuOpen(false)}
                  className="text-foreground/70 hover:text-foreground rounded-full border border-[var(--surface-border)] bg-[var(--subtle-bg)] px-3.5 py-1.5 text-[11px] font-semibold tracking-wide uppercase transition-colors duration-200 hover:border-[var(--surface-border-hover)]"
                >
                  {brand.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="border-border/60 mt-3 flex flex-wrap items-center gap-3 border-t pt-3">
            <a
              href={SITE.phoneHref}
              className="text-foreground/70 hover:text-foreground flex items-center gap-2 text-[15px] font-medium transition-colors duration-200"
            >
              <Phone className="text-primary size-[18px]" />
              {SITE.phoneDisplay}
            </a>
          </div>
        </nav>
      </div>
    </header>
  );
}
