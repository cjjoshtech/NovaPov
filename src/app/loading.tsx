export default function Loading() {
  return (
    <div className="container-np py-10" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-2/3 animate-pulse rounded bg-card" />
      <div className="mt-4 h-4 w-1/3 animate-pulse rounded bg-card" />
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="overflow-hidden rounded-card border border-line bg-card">
            <div className="aspect-video w-full animate-pulse bg-line/40" />
            <div className="space-y-3 p-5">
              <div className="h-4 w-1/4 animate-pulse rounded bg-line/40" />
              <div className="h-5 w-5/6 animate-pulse rounded bg-line/40" />
              <div className="h-5 w-2/3 animate-pulse rounded bg-line/40" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
