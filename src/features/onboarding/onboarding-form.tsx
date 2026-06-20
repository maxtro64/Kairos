"use client";

import { useActionState, useState, useEffect, useRef } from "react";
import { ArrowLeft, ArrowRight, Check, Sparkles, Target, Trophy } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  type OnboardingActionState,
  completeOnboardingAction,
} from "@/features/onboarding/actions";
import { LearningModeSelector } from "@/features/learning-mode/learning-mode-selector";

const initialState: OnboardingActionState = {};

const PRESET_GOALS = [
  { title: "Crack Placements", goal: "Master DSA and placement requirements in 90 days", subjects: "DSA, System Design, Aptitude" },
  { title: "Master DSA", goal: "Build deep problem-solving skills in Data Structures & Algorithms", subjects: "Arrays, Trees, Graphs, DP" },
  { title: "Learn Development", goal: "Become a high-performance Full Stack React & Next.js engineer", subjects: "Next.js, TypeScript, PostgreSQL" },
  { title: "Learn AI/ML", goal: "Master Machine Learning foundations and Neural Networks", subjects: "Linear Algebra, Calculus, Python, PyTorch" },
];

export function OnboardingForm() {
  const [state, formAction, isPending] = useActionState(
    completeOnboardingAction,
    initialState,
  );

  const [step, setStep] = useState(1);
  const [selectedPreset, setSelectedPreset] = useState<number | null>(null);
  
  // Custom states that sync with hidden fields
  const [goal, setGoal] = useState("");
  const [subjects, setSubjects] = useState("");
  const [hours, setHours] = useState(4);
  const [level, setLevel] = useState("BEGINNER");
  const [deadline, setDeadline] = useState("");

  // Simulated AI Roadmap progress
  const [generatingRoadmap, setGeneratingRoadmap] = useState(false);
  const [generationProgress, setGenerationProgress] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);

  const handleSelectPreset = (index: number) => {
    setSelectedPreset(index);
    setGoal(PRESET_GOALS[index].goal);
    setSubjects(PRESET_GOALS[index].subjects);
  };

  const handleNext = () => {
    if (step < 2) {
      setStep(step + 1);
    }
  };

  const handlePrev = () => {
    if (step > 1) {
      setStep(step - 1);
    }
  };

  const handleSubmitAttempt = (e: React.FormEvent) => {
    e.preventDefault();
    setGeneratingRoadmap(true);
    setStep(3);
  };

  // Simulates Screen 3's "AI Roadmap Generating 86%" phase
  useEffect(() => {
    if (!generatingRoadmap) return;

    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.floor(Math.random() * 12) + 5;
      if (progress >= 100) {
        progress = 100;
        clearInterval(interval);
        setTimeout(() => {
          if (formRef.current) {
            formRef.current.submit();
          }
        }, 800);
      }
      setGenerationProgress(progress);
    }, 150);

    return () => clearInterval(interval);
  }, [generatingRoadmap]);

  return (
    <Card className="w-full max-w-3xl overflow-hidden border border-border bg-card/85 shadow-[var(--shadow-glow)] backdrop-blur-2xl transition duration-300">
      <div className="h-[3px] w-full bg-gradient-to-r from-ai via-purple-500 to-revision" />
      
      {/* Header and Step indicators */}
      {!generatingRoadmap && (
        <CardHeader className="space-y-4 pt-8 px-6 sm:px-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex size-11 items-center justify-center rounded-2xl border border-ai/25 bg-ai/15 text-ai shadow-[0_0_20px_rgba(124,58,237,0.25)]">
                <Target className="size-5" />
              </div>
              <div>
                <span className="block text-xs font-bold uppercase tracking-widest text-ai">Step {step} of 2</span>
                <CardTitle className="text-xl font-extrabold text-foreground">
                  {step === 1 ? "Configure your core target" : "Set study cadence"}
                </CardTitle>
              </div>
            </div>
            {/* Custom high-fidelity step indicator dots */}
            <div className="flex items-center gap-2">
              <span className={`h-2.5 w-8 rounded-full transition-all duration-300 ${step >= 1 ? "bg-ai shadow-[0_0_8px_var(--ai)]" : "bg-white/10"}`} />
              <span className={`h-2.5 w-8 rounded-full transition-all duration-300 ${step >= 2 ? "bg-ai shadow-[0_0_8px_var(--ai)]" : "bg-white/10"}`} />
            </div>
          </div>
          <CardDescription className="text-muted-foreground text-sm">
            {step === 1 
              ? "Let's define what you are learning. Kairos builds customized memory anchors around your subjects." 
              : "Tell us about your availability so the AI companion can space out recall triggers appropriately."}
          </CardDescription>
        </CardHeader>
      )}

      <CardContent className="px-6 pb-8 sm:px-10">
        <form ref={formRef} action={formAction} onSubmit={handleSubmitAttempt} className="space-y-6">
          {/* STEP 1: Main goal & subjects selection */}
          {step === 1 && (
            <div className="space-y-6 animate-fadeIn">
              {/* Preset selection grid */}
              <div className="space-y-2">
                <span className="learnos-form-label pl-1">Preset Pathways</span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {PRESET_GOALS.map((preset, i) => (
                    <button
                      key={preset.title}
                      type="button"
                      onClick={() => handleSelectPreset(i)}
                      className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-center transition-all ${
                        selectedPreset === i
                          ? "border-ai bg-ai/15 shadow-[0_0_15px_rgba(124,58,237,0.15)] text-foreground"
                          : "border-border bg-card/60 text-muted-foreground hover:border-ai/25 hover:bg-card-hover hover:text-foreground"
                      }`}
                    >
                      <Trophy className={`size-5 mb-1.5 ${selectedPreset === i ? "text-ai" : "text-muted-foreground"}`} />
                      <span className="text-xs font-bold">{preset.title}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="learnos-form-label pl-1">What is your main learning goal?</label>
                <Textarea
                  name="mainLearningGoal"
                  value={goal}
                  onChange={(e) => {
                    setGoal(e.target.value);
                    setSelectedPreset(null);
                  }}
                  placeholder="Example: Master DSA for placement interviews in 90 days..."
                  required
                  className="learnos-control min-h-24 rounded-2xl placeholder:text-muted-foreground/60"
                />
              </div>

              <div className="space-y-2">
                <label className="learnos-form-label flex items-center justify-between pl-1">
                  <span>Subjects / Domains</span>
                  <span className="text-[10px] text-subtle-foreground normal-case">separated by commas</span>
                </label>
                <Input
                  name="subjects"
                  value={subjects}
                  onChange={(e) => {
                    setSubjects(e.target.value);
                    setSelectedPreset(null);
                  }}
                  placeholder="Data Structures, Algorithms, Dynamic Programming"
                  required
                  className="learnos-control h-11 rounded-2xl placeholder:text-muted-foreground/60"
                />
              </div>

              <div className="space-y-2">
                <LearningModeSelector />
              </div>

              <div className="flex justify-end border-t border-border pt-4">
                <Button type="button" onClick={handleNext} disabled={!goal || !subjects} className="h-11 px-5 rounded-xl bg-ai hover:bg-ai/90 text-white">
                  Continue <ArrowRight className="size-4" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: Time settings & level */}
          {step === 2 && (
            <div className="space-y-6 animate-fadeIn">
              <div className="grid gap-6 sm:grid-cols-2">
                {/* Visual Hour Selector counter matching Screen 3 */}
                <div className="space-y-2">
                  <label className="learnos-form-label pl-1">Daily hours</label>
                  <div className="learnos-control flex h-14 items-center gap-3 rounded-2xl p-2.5">
                    <button
                      type="button"
                      onClick={() => setHours(Math.max(1, hours - 1))}
                      className="flex size-9 items-center justify-center rounded-xl bg-secondary font-bold text-foreground transition hover:bg-card-hover active:scale-95"
                    >
                      -
                    </button>
                    <div className="flex-1 text-center">
                      <span className="text-lg font-extrabold text-foreground">{hours}</span>
                      <span className="ml-1 text-xs text-muted-foreground">hours</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setHours(Math.min(16, hours + 1))}
                      className="flex size-9 items-center justify-center rounded-xl bg-secondary font-bold text-foreground transition hover:bg-card-hover active:scale-95"
                    >
                      +
                    </button>
                  </div>
                  {/* Keep inputs synced for final form post */}
                  <input type="hidden" name="dailyStudyTarget" value={hours} />
                </div>

                <div className="space-y-2">
                  <label className="learnos-form-label pl-1">Current level</label>
                  <select
                    name="currentLevel"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="learnos-control h-14 w-full cursor-pointer rounded-2xl px-4 text-sm outline-none"
                  >
                    <option value="BEGINNER">Beginner</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="learnos-form-label pl-1">Target deadline (optional)</label>
                <Input
                  name="deadline"
                  type="date"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="learnos-control h-12 rounded-2xl"
                />
              </div>

              {state.error ? (
                <p className="rounded-xl border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive text-center">
                  {state.error}
                </p>
              ) : null}

              <div className="flex justify-between border-t border-border pt-4">
                <Button type="button" onClick={handlePrev} variant="secondary" className="h-11 rounded-xl">
                  <ArrowLeft className="size-4" /> Back
                </Button>
                
                <Button type="submit" disabled={isPending} className="h-11 px-5 rounded-xl bg-gradient-to-r from-ai to-purple-600 text-white shadow-[0_0_20px_rgba(124,58,237,0.3)]">
                  Deploy Core Goals <Check className="size-4" />
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: Beautiful simulated AI Roadmap generation screen matching Screen 3 "Roadmap" */}
          {generatingRoadmap && (
            <div className="py-12 flex flex-col items-center justify-center space-y-6 text-center animate-fadeIn">
              <div className="relative size-36 flex items-center justify-center">
                {/* Dual spinning borders */}
                <div className="absolute inset-0 rounded-full border-4 border-border" />
                <div 
                  className="absolute inset-0 rounded-full border-4 border-transparent border-t-ai border-r-revision animate-spin" 
                  style={{ animationDuration: "1.5s" }}
                />
                
                {/* Percentage Display */}
                <div className="text-center z-10">
                  <span className="text-3xl font-extrabold text-foreground tracking-tight">{generationProgress}%</span>
                  <span className="mt-0.5 block text-[8px] uppercase tracking-widest text-muted-foreground">Please wait</span>
                </div>
              </div>

              <div className="space-y-2 max-w-sm">
                <div className="flex items-center justify-center gap-1.5 text-sm font-extrabold text-ai">
                  <Sparkles className="size-4 animate-pulse" />
                  <span>AI ROADMAP GENERATION</span>
                </div>
                <h3 className="text-lg font-bold text-foreground">Structuring custom learning loops</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Analyzing target subjects: <span className="font-medium text-foreground">&quot;{subjects}&quot;</span>. Aligning mastery triggers and flashcard hooks based on HSL cognitive intervals.
                </p>
              </div>

              {/* Progress Bar background */}
              <div className="h-1.5 w-64 overflow-hidden rounded-full bg-secondary">
                <div 
                  className="h-full bg-gradient-to-r from-ai to-revision transition-all duration-150" 
                  style={{ width: `${generationProgress}%` }}
                />
              </div>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
