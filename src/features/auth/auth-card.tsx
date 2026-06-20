"use client";

import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, Mail, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { type AuthActionState, loginAction, signupAction } from "@/features/auth/actions";

type AuthCardProps = {
  mode: "login" | "signup";
};

const initialState: AuthActionState = {};

export function AuthCard({ mode }: AuthCardProps) {
  const isLogin = mode === "login";
  const [state, formAction, isPending] = useActionState(
    isLogin ? loginAction : signupAction,
    initialState,
  );

  return (
    <Card className="w-full max-w-md overflow-hidden border border-border bg-card/85 shadow-[var(--shadow-glow)] backdrop-blur-2xl transition duration-300">
      {/* Sleek top gradient accent */}
      <div className="h-[3px] w-full bg-gradient-to-r from-ai via-purple-500 to-revision" />
      
      <CardHeader className="space-y-3 pt-8 px-6 sm:px-8">
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-2xl border border-ai/25 bg-ai/15 text-ai shadow-[0_0_20px_rgba(124,58,237,0.2)]">
            <Sparkles className="size-5" />
          </div>
          <div>
            <span className="block text-sm font-bold tracking-wider text-ai uppercase">LearnOS Platform</span>
            <span className="block text-xs text-muted-foreground">Secure Identity Layer</span>
          </div>
        </div>
        <CardTitle className="text-2xl font-extrabold text-foreground tracking-tight sm:text-3xl mt-4">
          {isLogin ? "Welcome back" : "Create your account"}
        </CardTitle>
        <CardDescription className="text-muted-foreground text-sm leading-relaxed">
          {isLogin
            ? "Enter your credentials to return to your personalized learning cockpit."
            : "Set up your student profile and prepare to build your first AI roadmap."}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6 pb-8 px-6 sm:px-8">
        <form action={formAction} className="space-y-4">
          {!isLogin ? (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest pl-1">Full Name</label>
              <Input
                name="name"
                placeholder="Arjun Kumar"
                required
                className="h-11 rounded-xl border-border bg-background/60 text-foreground placeholder:text-muted-foreground/60 focus:border-ai/50 focus:bg-card transition-all"
              />
            </div>
          ) : null}
          
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest pl-1">Email Address</label>
            <Input
              name="email"
              placeholder="arjun.kumar@learnos.com"
              required
              type="email"
              className="h-11 rounded-xl border-border bg-background/60 text-foreground placeholder:text-muted-foreground/60 focus:border-ai/50 focus:bg-card transition-all"
            />
          </div>

          <div className="space-y-1">
            <div className="flex justify-between items-center pl-1">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-widest">Password</label>
              {isLogin && (
                <Link href="#" className="text-xs text-ai hover:underline">
                  Forgot?
                </Link>
              )}
            </div>
            <Input
              minLength={8}
              name="password"
              placeholder="••••••••"
              required
              type="password"
              className="h-11 rounded-xl border-border bg-background/60 text-foreground placeholder:text-muted-foreground/60 focus:border-ai/50 focus:bg-card transition-all"
            />
          </div>

          {state.error ? (
            <p className="rounded-xl border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive text-center">
              {state.error}
            </p>
          ) : null}

          <Button 
            className="w-full h-11 rounded-xl bg-gradient-to-r from-ai to-purple-600 text-white font-semibold shadow-[0_0_25px_rgba(124,58,237,0.35)] transition duration-200 hover:opacity-90 hover:scale-[1.01]" 
            disabled={isPending} 
            type="submit"
          >
            {isPending ? "Configuring cockpit..." : isLogin ? "Sign In to Dashboard" : "Deploy Onboarding"}
            <ArrowRight className="size-4" />
          </Button>
        </form>

        <div className="relative flex items-center justify-center my-4">
          <div className="absolute w-full border-t border-border" />
          <span className="relative bg-card px-3 text-[10px] font-semibold tracking-widest text-subtle-foreground uppercase">
            or continue with
          </span>
        </div>

        {/* Social provider grid styled to match Screen 2. */}
        <div className="grid grid-cols-2 gap-3">
          <button 
            type="button" 
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card/60 text-sm text-muted-foreground hover:bg-card-hover hover:text-foreground transition duration-200"
          >
            <svg className="size-4 fill-current" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/>
            </svg>
            <span>GitHub</span>
          </button>
          <button 
            type="button" 
            className="flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card/60 text-sm text-muted-foreground hover:bg-card-hover hover:text-foreground transition duration-200"
          >
            <Mail className="size-4" />
            <span>Google</span>
          </button>
        </div>

        <p className="text-center text-xs text-muted-foreground">
          {isLogin ? "New to the Mastery loop?" : "Already configured an account?"}{" "}
          <Link
            className="text-foreground font-semibold underline-offset-4 hover:underline hover:text-ai transition"
            href={isLogin ? "/signup" : "/login"}
          >
            {isLogin ? "Sign Up" : "Log In"}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
