import Link from "next/link";
import { ArrowRight, Brain, Clock, Cpu, Play, Sparkles, Swords } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#020617] text-white">
      {/* Cosmic background glows */}
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-[-15%] top-[-20%] size-[60vw] rounded-full bg-ai/20 blur-[150px]" />
        <div className="absolute right-[-10%] top-[10%] size-[50vw] rounded-full bg-revision/15 blur-[130px]" />
        <div className="absolute bottom-[-15%] left-[25%] size-[55vw] rounded-full bg-focus/15 blur-[140px]" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.03),transparent_40rem)]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.005)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.005)_1px,transparent_1px)] bg-[size:3rem_3rem]" />
      </div>

      <header className="relative z-10 flex h-20 items-center justify-between px-6 sm:px-12">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-2xl bg-ai text-white shadow-[0_0_24px_rgba(124,58,237,0.5)]">
            <Sparkles className="size-5" />
          </span>
          <div>
            <span className="block text-lg font-bold tracking-tight text-white">LearnOS</span>
            <span className="block text-[9px] uppercase tracking-[0.25em] text-white/40">Complete UI System</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <Link className="text-sm font-medium text-white/70 transition hover:text-white" href="/login">
            Sign In
          </Link>
          <Button asChild size="sm" variant="ai">
            <Link href="/signup">
              Get Started <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </header>

      <section className="relative z-10 mx-auto grid max-w-7xl px-6 py-12 lg:grid-cols-12 lg:gap-12 lg:py-24 sm:px-12">
        <div className="flex flex-col justify-center space-y-8 lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-ai/20 bg-ai/10 px-3 py-1 text-xs text-ai backdrop-blur-md">
            <Sparkles className="size-3.5" />
            <span>AI-Powered Learning OS</span>
          </div>
          <div className="space-y-4">
            <h1 className="text-5xl font-extrabold tracking-tight sm:text-7xl leading-[1.1]">
              Learn <span className="bg-gradient-to-r from-ai via-purple-400 to-revision bg-clip-text text-transparent">Smarter.</span><br />
              Master <span className="bg-gradient-to-r from-revision to-focus bg-clip-text text-transparent">Deeper.</span><br />
              Achieve More.
            </h1>
            <p className="max-w-xl text-lg text-white/60 leading-relaxed">
              Kairos is a complete mastery-first learning cockpit. Experience custom roadmaps, real-time focus tracking, and self-correcting AI revision loops.
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <Button asChild size="lg" variant="ai" className="shadow-[0_0_35px_rgba(124,58,237,0.4)] transition duration-300 hover:scale-105">
              <Link href="/dashboard">
                Start Free <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="secondary" className="backdrop-blur-md transition duration-300 hover:scale-105">
              <Link href="/login">
                <Play className="size-4 fill-white" /> Watch Demo
              </Link>
            </Button>
          </div>

          <div className="flex items-center gap-4 pt-4">
            <div className="flex -space-x-3">
              {[1, 2, 3, 4].map((id) => (
                <div key={id} className="size-9 rounded-full border border-white/20 bg-[#0f172a] flex items-center justify-center text-xs font-semibold text-white/80">
                  {String.fromCharCode(64 + id)}
                </div>
              ))}
            </div>
            <p className="text-sm text-white/50">
              Join <span className="font-semibold text-white">50,000+</span> ambitious learners mastering daily
            </p>
          </div>
        </div>

        {/* Floating study cockpit visual mock-up */}
        <div className="relative mt-12 lg:col-span-5 lg:mt-0 flex items-center justify-center">
          <div className="relative size-80 sm:size-[400px] rounded-full border border-white/10 bg-[#070e20]/60 p-4 shadow-[var(--shadow-glow)] backdrop-blur-2xl flex items-center justify-center overflow-hidden">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(124,58,237,0.1),transparent_70%)] animate-pulse" />
            
            {/* Anime study character simulation utilizing vector CSS */}
            <div className="relative z-10 flex flex-col items-center space-y-4">
              <div className="relative size-32 rounded-full border-2 border-ai/50 bg-[#0c142c] shadow-[0_0_30px_rgba(124,58,237,0.3)] flex items-center justify-center overflow-hidden">
                <div className="absolute top-6 size-16 rounded-full bg-purple-500/20" />
                <div className="relative font-bold text-4xl text-white tracking-wide animate-bounce">
                  ◕‿◕
                </div>
              </div>
              <div className="text-center">
                <div className="text-xs font-semibold uppercase tracking-widest text-ai">Arjun Kumar</div>
                <div className="text-[10px] text-white/40 mt-1">Status: Deep Focus Mode</div>
              </div>
            </div>

            {/* Orbiting styled cards simulating global components */}
            <div className="absolute top-8 left-8 rounded-2xl border border-white/10 bg-white/[0.04] p-3 shadow-xl backdrop-blur-md animate-bounce [animation-delay:0.5s] max-w-[150px]">
              <div className="flex items-center gap-2">
                <Brain className="size-4 text-ai" />
                <span className="text-[10px] font-bold">Concept Stable</span>
              </div>
              <p className="text-[9px] text-white/50 mt-1">Neural Networks</p>
            </div>

            <div className="absolute bottom-12 right-6 rounded-2xl border border-white/10 bg-white/[0.04] p-3 shadow-xl backdrop-blur-md animate-bounce [animation-delay:1.2s] max-w-[150px]">
              <div className="flex items-center gap-2">
                <Swords className="size-4 text-challenge" />
                <span className="text-[10px] font-bold">Challenge +8%</span>
              </div>
              <p className="text-[9px] text-white/50 mt-1">Gradient Descent</p>
            </div>

            <div className="absolute bottom-8 left-10 rounded-2xl border border-white/10 bg-white/[0.04] p-3 shadow-xl backdrop-blur-md animate-bounce [animation-delay:1.8s]">
              <div className="flex items-center gap-2">
                <Clock className="size-4 text-focus" />
                <span className="text-[10px] font-bold">00:24:35</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature nodes below */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 py-12 sm:px-12">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FeatureCard
            icon={<Cpu className="size-5 text-ai" />}
            title="AI Roadmaps"
            description="Generate customized, structured learning loops mapped directly to your final targets."
          />
          <FeatureCard
            icon={<Swords className="size-5 text-challenge" />}
            title="Smart Challenges"
            description="Expose weak connection points and earn belt rank levels based on actual proven skill."
          />
          <FeatureCard
            icon={<Clock className="size-5 text-focus" />}
            title="Real-time Focus"
            description="Track deep study intervals with an interactive animated companion that guards your desk."
          />
          <FeatureCard
            icon={<Brain className="size-5 text-revision" />}
            title="Deep Revision"
            description="Review weak ideas, construct visual analogies, and perform self-correcting recall checks."
          />
        </div>
      </section>

      <footer className="relative z-10 border-t border-white/5 py-8 text-center text-xs text-white/30">
        © 2026 Kairos. Redesigned with the LearnOS Complete UI Design System.
      </footer>
    </main>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="group relative overflow-hidden rounded-[1.35rem] border border-white/10 bg-white/[0.02] p-5 shadow-lg backdrop-blur-md transition duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-white/[0.04]">
      <div className="absolute right-0 top-0 size-20 rounded-full bg-white/5 blur-xl group-hover:bg-white/10 transition" />
      <div className="mb-4 flex size-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04]">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="mt-2 text-xs leading-5 text-white/50">{description}</p>
    </div>
  );
}

