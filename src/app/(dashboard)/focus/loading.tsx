import { LearnOSCard, LearnOSPanel } from "@/components/ui/learnos";

export default function FocusLoading() {
  return (
    <div className="learnos-page">
      <div className="grid min-w-0 gap-5 xl:grid-cols-12">
        <LearnOSPanel className="space-y-4 xl:col-span-3" glow="ai">
          <div className="h-3 w-36 animate-pulse rounded-full bg-white/10" />
          {[0, 1, 2].map((item) => (
            <div className="space-y-2" key={item}>
              <div className="h-2 w-16 animate-pulse rounded-full bg-white/10" />
              <div className="h-4 w-full animate-pulse rounded-full bg-white/10" />
            </div>
          ))}
        </LearnOSPanel>
        <LearnOSPanel className="xl:col-span-5" glow="focus">
          <LearnOSCard className="mx-auto h-64 max-w-[360px] animate-pulse" />
          <div className="mx-auto mt-8 h-16 w-64 animate-pulse rounded-2xl bg-white/10" />
          <div className="mt-8 h-12 animate-pulse rounded-xl bg-white/10" />
        </LearnOSPanel>
        <LearnOSPanel className="xl:col-span-4" glow="revision">
          <div className="h-3 w-40 animate-pulse rounded-full bg-white/10" />
          <div className="mt-4 h-72 animate-pulse rounded-xl bg-white/10" />
        </LearnOSPanel>
      </div>
    </div>
  );
}
