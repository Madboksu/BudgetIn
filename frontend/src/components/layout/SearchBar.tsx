"use client";

import { useId, useState, type FormEvent } from "react";
import { CloseIcon, SearchIcon } from "@/components/ui";
import { SEARCH_PLACEHOLDER } from "@/data/landing.mock";
import { cn } from "@/lib/cn";

interface SearchBarProps {
  readonly placeholder?: string;
  readonly className?: string;
  readonly onSearch?: (query: string) => void;
}

export function SearchBar({
  placeholder = SEARCH_PLACEHOLDER,
  className,
  onSearch,
}: SearchBarProps) {
  const inputId = useId();
  const [query, setQuery] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    onSearch?.(trimmed);
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className={cn("relative w-full", className)}
    >
      <label htmlFor={inputId} className="sr-only">
        Cari harga bahan atau resep
      </label>

      <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted" />

      <input
        id={inputId}
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder}
        className={cn(
          "h-10 w-full rounded-full border border-border-subtle bg-surface-muted pl-10 pr-4 text-sm text-ink-primary",
          "placeholder:text-ink-muted/85 transition-colors duration-150",
          "focus:border-brand-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand-primary/15",
          query ? "pr-9" : "",
        )}
      />

      {query ? (
        <button
          type="button"
          onClick={() => setQuery("")}
          aria-label="Hapus pencarian"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-full p-1 text-ink-muted hover:bg-border-subtle/60 hover:text-ink-primary"
        >
          <CloseIcon className="h-3.5 w-3.5" />
        </button>
      ) : null}
    </form>
  );
}
