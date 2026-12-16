export default function Loading() {
  return (
    <main className="mx-auto max-w-6xl p-6" aria-busy="true" aria-label="Chargement">
      <div className="h-9 w-64 animate-pulse rounded bg-blue-500/20" />
      <div className="mt-3 h-4 w-96 max-w-full animate-pulse rounded bg-blue-500/10" />
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-lg border border-blue-500/20 bg-[color:var(--el-surface)]"
          />
        ))}
      </div>
    </main>
  );
}