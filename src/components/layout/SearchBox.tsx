"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/shared/Skeleton";
import { useDebounce } from "@/hooks/useDebounce";
import { useProducts } from "@/features/products";
import { ROUTES } from "@/constants/routes";
import { cn } from "@/lib/utils";
import type { Product } from "@/features/products/types";

export interface SearchBoxProps {
  className?: string;
  mobile?: boolean;
}

interface SearchBoxFormProps extends SearchBoxProps {
  initialQuery?: string;
}

/** Search input with autocomplete suggestions. */
function SearchBoxForm({
  className,
  mobile,
  initialQuery,
}: SearchBoxFormProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery ?? "");
  const [open, setOpen] = useState(false);
  const debouncedQuery = useDebounce(query, 250);
  const containerRef = useRef<HTMLFormElement>(null);

  const { data, isLoading } = useProducts(
    debouncedQuery.trim().length > 0
      ? { search: debouncedQuery.trim(), pageSize: 6 }
      : undefined,
    {
      enabled: debouncedQuery.trim().length > 0,
    },
  );

  const suggestions = data?.data ?? [];

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (query.trim()) {
      router.push(
        `${ROUTES.products}?search=${encodeURIComponent(query.trim())}`,
      );
      setOpen(false);
    }
  };

  const handleSelect = (product: Product) => {
    router.push(ROUTES.productDetail(product.id));
    setQuery("");
    setOpen(false);
  };

  const showSuggestions =
    open &&
    debouncedQuery.trim().length > 0 &&
    (isLoading || suggestions.length > 0);

  return (
    <form
      ref={containerRef}
      onSubmit={handleSubmit}
      className={`group relative ${className ?? ""}`}
    >
      <Search className="text-foreground/50 group-focus-within:text-primary pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 transition-colors duration-200" />
      <Input
        type="search"
        placeholder="Search products, brands, categories..."
        className={`input-glass focus-visible:border-primary/50 focus-visible:ring-primary/20 caret-primary font-body h-11 pl-11 text-[15px] transition-all placeholder:text-[var(--app-muted)] hover:border-[var(--surface-border-hover)] focus-visible:ring-[3px] ${
          mobile ? "pr-4" : "pr-24"
        }`}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        aria-label="Search products"
        autoComplete="off"
      />
      {!mobile && (
        <Button
          type="submit"
          size="sm"
          className="absolute top-1/2 right-1.5 h-9 -translate-y-1/2 rounded-lg px-4 text-[13px] font-semibold"
        >
          Search
        </Button>
      )}

      {showSuggestions && (
        <div className="surface-glass-strong absolute top-full right-0 left-0 z-50 mt-2 rounded-2xl p-2">
          {isLoading ? (
            <div className="space-y-2 p-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <ul className="max-h-72 overflow-auto">
              {suggestions.map((product) => (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(product)}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--hover-bg)]"
                  >
                    <div className="bg-muted relative size-10 shrink-0 overflow-hidden rounded-md">
                      {product.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={product.thumbnail}
                          alt={product.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="flex h-full items-center justify-center text-xs font-bold">
                          {product.name.charAt(0)}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{product.name}</p>
                      <p className="text-muted-foreground text-xs">
                        {product.brand}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="text-primary w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-[var(--hover-bg)]"
                >
                  Search for &quot;{debouncedQuery}&quot;
                </button>
              </li>
            </ul>
          )}
        </div>
      )}
    </form>
  );
}

/**
 * Compact header search. Collapsed it is only a magnifier button; expanding
 * reveals a fixed-width input that overlays the empty header space so the
 * navigation and right-aligned controls never shift.
 */
export function HeaderSearchBox() {
  const router = useRouter();
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(false);
  const debouncedQuery = useDebounce(query, 250);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const { data, isLoading } = useProducts(
    debouncedQuery.trim().length > 0
      ? { search: debouncedQuery.trim(), pageSize: 6 }
      : undefined,
    {
      enabled: expanded && debouncedQuery.trim().length > 0,
    },
  );

  const suggestions = data?.data ?? [];

  useEffect(() => {
    if (!expanded) return;
    const id = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [expanded]);

  useEffect(() => {
    if (!expanded) return;

    function handlePointerDown(event: MouseEvent | TouchEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setExpanded(false);
        setShowSuggestions(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [expanded]);

  const closeSearch = (restoreFocus = false) => {
    setExpanded(false);
    setShowSuggestions(false);
    if (restoreFocus) triggerRef.current?.focus();
  };

  const runSearch = () => {
    const value = query.trim();
    if (!value) return false;
    router.push(`${ROUTES.products}?search=${encodeURIComponent(value)}`);
    closeSearch();
    return true;
  };

  const handleTriggerClick = () => {
    if (!expanded) {
      setExpanded(true);
      return;
    }
    if (runSearch()) return;
    closeSearch(true);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    runSearch();
  };

  const handleSelect = (product: Product) => {
    router.push(ROUTES.productDetail(product.id));
    setQuery("");
    setShowSuggestions(false);
    closeSearch();
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    closeSearch(true);
  };

  const showSuggestionsList =
    expanded &&
    showSuggestions &&
    debouncedQuery.trim().length > 0 &&
    (isLoading || suggestions.length > 0);

  return (
    <div
      ref={rootRef}
      onKeyDown={handleKeyDown}
      className={cn(
        "flex items-center transition-all duration-[250ms] ease-out focus-within:ring-2 focus-within:ring-cyan-300/60 focus-within:ring-offset-2 focus-within:ring-offset-[var(--app-bg)]",
        expanded
          ? "fixed inset-x-0 top-0 z-50 h-[4.5rem] w-full gap-2 overflow-visible rounded-none border-b border-[var(--surface-border)] bg-[var(--surface-strong-bg)] px-4 backdrop-blur-2xl xl:static xl:inset-auto xl:z-auto xl:h-11 xl:w-[360px] xl:gap-1 xl:rounded-full xl:border xl:border-[var(--surface-border)] xl:bg-[var(--input-bg)] xl:px-1 xl:backdrop-blur-md"
          : "relative h-9 w-10 justify-center overflow-hidden rounded-full",
      )}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label="Search"
        aria-expanded={expanded}
        onClick={handleTriggerClick}
        className="text-foreground/70 hover:text-foreground flex size-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[var(--hover-bg)]"
      >
        <Search className="size-[18px]" />
      </button>

      {expanded && (
        <>
          <form
            onSubmit={handleSubmit}
            className="relative flex min-w-0 flex-1 items-center"
          >
            <Input
              ref={inputRef}
              type="search"
              placeholder="Search products, brands, categories…"
              className="caret-primary font-body text-foreground h-11 min-w-0 flex-1 rounded-none border-0 bg-transparent px-0 text-[15px] shadow-none outline-none placeholder:text-[var(--app-muted)] focus-visible:ring-0"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              aria-label="Search products"
              autoComplete="off"
            />
            <Button
              type="submit"
              size="sm"
              className="ml-1 h-9 shrink-0 rounded-full px-4 text-[13px] font-semibold"
            >
              Search
            </Button>

            {showSuggestionsList && (
              <div className="surface-glass-strong absolute top-full right-0 left-0 z-50 mt-2 rounded-2xl p-2">
                {isLoading ? (
                  <div className="space-y-2 p-2">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ) : (
                  <ul className="max-h-72 overflow-auto">
                    {suggestions.map((product) => (
                      <li key={product.id}>
                        <button
                          type="button"
                          onClick={() => handleSelect(product)}
                          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--hover-bg)]"
                        >
                          <div className="bg-muted relative size-10 shrink-0 overflow-hidden rounded-md">
                            {product.thumbnail ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={product.thumbnail}
                                alt={product.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span className="flex h-full items-center justify-center text-xs font-bold">
                                {product.name.charAt(0)}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium">
                              {product.name}
                            </p>
                            <p className="text-muted-foreground text-xs">
                              {product.brand}
                            </p>
                          </div>
                        </button>
                      </li>
                    ))}
                    <li>
                      <button
                        type="button"
                        onClick={handleSubmit}
                        className="text-primary w-full rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors hover:bg-[var(--hover-bg)]"
                      >
                        Search for &quot;{debouncedQuery}&quot;
                      </button>
                    </li>
                  </ul>
                )}
              </div>
            )}
          </form>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => closeSearch(true)}
            aria-label="Close search"
            className="text-foreground/70 hover:text-foreground hover:bg-[var(--hover-bg)] xl:hidden"
          >
            <X className="size-5" />
          </Button>
        </>
      )}
    </div>
  );
}

/**
 * Header search field. On the catalog page it mirrors the `search` URL
 * parameter so refreshing or sharing a URL restores the visible query.
 */
export function SearchBox({ className, mobile }: SearchBoxProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const initialQuery =
    pathname === ROUTES.products ? (searchParams.get("search") ?? "") : "";

  return (
    <SearchBoxForm
      key={initialQuery}
      className={className}
      mobile={mobile}
      initialQuery={initialQuery}
    />
  );
}

/** Non-URL placeholder used while the search params boundary loads. */
export function SearchBoxFallback(props: SearchBoxProps) {
  return <SearchBoxForm {...props} />;
}
