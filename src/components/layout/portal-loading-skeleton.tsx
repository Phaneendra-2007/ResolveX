export function PortalLoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-64 rounded-lg bg-[#E2E8F0]" />
          <div className="h-4 w-96 max-w-full rounded-md bg-[#F1F5F9]" />
        </div>
        <div className="h-9 w-36 rounded-lg bg-[#E2E8F0]" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="rounded-2xl border border-[#E2E8F0] bg-white p-5 space-y-3"
          >
            <div className="h-3 w-24 rounded bg-[#E2E8F0]" />
            <div className="h-7 w-16 rounded bg-[#CBD5E1]" />
            <div className="h-3 w-32 rounded bg-[#F1F5F9]" />
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4">
        <div className="h-5 w-48 rounded bg-[#E2E8F0]" />
        <div className="space-y-3">
          {[0, 1, 2].map((r) => (
            <div key={r} className="h-14 w-full rounded-xl bg-[#F8FAFC]" />
          ))}
        </div>
      </div>
    </div>
  );
}
