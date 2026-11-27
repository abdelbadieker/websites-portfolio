export default function Loading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-live="polite">
      <span className="sr-only">جارٍ التحميل…</span>
      <div className="h-7 w-48 rounded-lg bg-paper-3" />
      <div className="mt-2 h-4 w-72 max-w-full rounded bg-paper-2" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl border border-line bg-white" />
        ))}
      </div>
      <div className="mt-6 h-72 rounded-xl border border-line bg-white" />
    </div>
  );
}
