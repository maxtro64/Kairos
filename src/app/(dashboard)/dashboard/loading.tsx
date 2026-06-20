import { LearnOSCard, LearnOSPanel } from "@/components/ui/learnos";

export default function DashboardLoading() {
  return (
    <div className="learnos-page">
      <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
        <LearnOSPanel className="min-h-[360px]" glow="ai">
          <div className="h-4 w-40 animate-pulse rounded-full bg-white/10" />
          <div className="mt-5 h-12 w-3/4 animate-pulse rounded-2xl bg-white/10" />
          <div className="mt-4 h-5 w-2/3 animate-pulse rounded-full bg-white/10" />
          <div className="mt-8 grid gap-4 lg:grid-cols-[1fr_260px]">
            <div className="space-y-3">
              {[0, 1, 2].map((item) => (
                <div className="h-16 animate-pulse rounded-xl bg-white/[0.06]" key={item} />
              ))}
            </div>
            <LearnOSCard className="h-56 animate-pulse" />
          </div>
        </LearnOSPanel>
        <LearnOSPanel glow="revision">
          <div className="h-5 w-44 animate-pulse rounded-full bg-white/10" />
          <div className="mt-5 space-y-3">
            {[0, 1, 2].map((item) => (
              <div className="h-16 animate-pulse rounded-xl bg-white/[0.06]" key={item} />
            ))}
          </div>
        </LearnOSPanel>
      </section>
    </div>
  );
}
