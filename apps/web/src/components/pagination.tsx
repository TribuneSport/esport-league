import Link from "next/link";
import { pageWindow } from "@/lib/pagination";

export function Pagination({
  basePath,
  params,
  page,
  totalPages,
}: {
  basePath: string;
  params: Record<string, string | undefined>;
  page: number;
  totalPages: number;
}) {
  if (totalPages <= 1) return null;

  const href = (p: number) => {
    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value) search.set(key, value);
    }
    if (p > 1) search.set("page", String(p));
    const text = search.toString();
    return text ? `${basePath}?${text}` : basePath;
  };

  const base = "rounded-md border px-3 py-1.5 text-sm transition-colors";
  const idle = "border-blue-500/30 text-gray-300 hover:bg-blue-500/10";

  return (
    <nav
      className="mt-8 flex flex-wrap items-center justify-center gap-2"
      aria-label="Pagination"
    >
      {page > 1 && (
        <Link href={href(page - 1)} className={`${base} ${idle}`}>
          ← Précédent
        </Link>
      )}
      {pageWindow(page, totalPages).map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-gray-500">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={href(p)}
            aria-current={p === page ? "page" : undefined}
            className={`${base} ${
              p === page ? "border-blue-400 bg-blue-500/30 text-white" : idle
            }`}
          >
            {p}
          </Link>
        ),
      )}
      {page < totalPages && (
        <Link href={href(page + 1)} className={`${base} ${idle}`}>
          Suivant →
        </Link>
      )}
    </nav>
  );
}