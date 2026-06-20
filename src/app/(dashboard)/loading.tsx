export default function DashboardLoading() {
  return (
    <div className="space-y-4">
      <div className="h-32 animate-pulse rounded-xl border border-border bg-secondary" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-28 animate-pulse rounded-xl border border-border bg-secondary" />
        <div className="h-28 animate-pulse rounded-xl border border-border bg-secondary" />
        <div className="h-28 animate-pulse rounded-xl border border-border bg-secondary" />
      </div>
    </div>
  );
}
