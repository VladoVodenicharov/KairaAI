import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { KairaMark } from "@/components/KairaMark";
import { SparkOrb } from "@/components/SparkOrb";

export const Route = createFileRoute("/auth")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) throw redirect({ to: "/" });
  },
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        toast.success("Account created. Let's set up your business.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      navigate({ to: "/" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex bg-background">
      <div
        className="hidden md:flex flex-1 relative overflow-hidden text-foreground p-16 flex-col justify-between"
        style={{ background: "var(--gradient-brand)" }}
      >
        {/* Drifting constellation backdrop */}
        <div aria-hidden className="absolute inset-0 pointer-events-none motion-orbit-slow opacity-60">
          {Array.from({ length: 8 }).map((_, i) => {
            const angle = (i / 8) * 360;
            return (
              <span
                key={i}
                className="absolute left-1/2 top-1/2 h-[3px] w-[3px] rounded-full bg-[color:var(--primary)]/40"
                style={{
                  transform: `rotate(${angle}deg) translate(180px)`,
                  boxShadow: "0 0 8px rgba(109,94,245,0.45)",
                }}
              />
            );
          })}
        </div>

        <div className="relative flex items-center gap-2">
          <KairaMark className="h-5 w-5 text-[color:var(--primary)]" />
          <span className="font-display text-xl tracking-tight">
            Kaira<span className="text-[color:var(--primary)]">.</span>
          </span>
        </div>

        {/* Hero spark */}
        <div className="relative flex flex-col items-center justify-center flex-1 -my-10">
          <SparkOrb size={340} intensity="burst" orbits={3} />
        </div>

        <div className="relative max-w-md">
          <h2
            className="font-display text-[44px] leading-[1.05] tracking-[-0.025em] motion-rise"
            style={{ animationDelay: "350ms" }}
          >
            Get discovered.<br />Get chosen.
          </h2>
          <p
            className="mt-5 text-[15px] leading-relaxed text-[color:var(--foreground-muted)] motion-rise"
            style={{ animationDelay: "550ms" }}
          >
            The strategy workspace for marketers in the age of AI search.
          </p>
          <div
            className="mt-8 text-[11px] uppercase tracking-[0.22em] text-[color:var(--foreground-subtle)] motion-fade-in"
            style={{ animationDelay: "800ms" }}
          >
            AI Search & Strategy Platform
          </div>
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-sm motion-rise">
          <div className="md:hidden flex items-center gap-2 mb-8">
            <KairaMark className="h-5 w-5 text-accent" />
            <span className="font-display text-lg tracking-tight">Kaira<span className="text-[color:var(--dusky-blue)]">.</span></span>
          </div>
          <h1 className="font-display text-[34px] tracking-[-0.02em] mb-2">{mode === "signin" ? "Welcome back" : "Create your workspace"}</h1>
          <p className="text-foreground-muted text-sm mb-10">
            {mode === "signin" ? "Sign in to continue." : "Two minutes to your first strategy."}
          </p>

          <form onSubmit={submit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete={mode === "signin" ? "current-password" : "new-password"} />
            </div>
            <Button type="submit" disabled={loading} className="w-full h-11 bg-primary text-primary-foreground hover:bg-[color:var(--primary-hover)]">
              {loading ? "..." : mode === "signin" ? "Sign in" : "Create account"}
            </Button>
          </form>

          <div className="mt-8 text-sm text-foreground-muted text-center">
            {mode === "signin" ? "New here?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
              className="text-foreground underline underline-offset-4 hover:text-accent transition-colors"
            >
              {mode === "signin" ? "Create an account" : "Sign in"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}