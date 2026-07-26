"use client";

import React, { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth } from "convex/react";
import { useRouter } from "next/navigation";
import { Loader2, Mail, Lock, User, LogIn, UserPlus, KeyRound } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";

const loginSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
});

const signupSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type LoginFormValues = z.infer<typeof loginSchema>;
type SignupFormValues = z.infer<typeof signupSchema>;

export default function LoginPage() {
  const { isLoading: isAuthLoading, isAuthenticated } = useConvexAuth();
  const { signIn } = useAuthActions();
  const router = useRouter();

  const [authMethod, setAuthMethod] = useState<"google" | "manual">("google");
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Auto-redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      router.push("/dashboard");
    }
  }, [isAuthenticated, router]);

  const {
    register: loginRegister,
    handleSubmit: handleLoginSubmit,
    formState: { errors: loginErrors },
    reset: resetLoginForm,
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  const {
    register: signupRegister,
    handleSubmit: handleSignupSubmit,
    formState: { errors: signupErrors },
    reset: resetSignupForm,
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
  });

  const onLogin = async (data: LoginFormValues) => {
    setIsLoading(true);
    setError(null);
    try {
      await signIn("password", {
        flow: "signIn",
        email: data.email,
        password: data.password,
      });
    } catch (err) {
      console.error(err);
      const errMsg = err instanceof Error ? err.message : "Failed to sign in. Please check your credentials.";
      setError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const onSignup = async (data: SignupFormValues) => {
    setIsLoading(true);
    setError(null);
    try {
      await signIn("password", {
        flow: "signUp",
        email: data.email,
        password: data.password,
        name: data.name,
      });
    } catch (err) {
      console.error(err);
      const errMsg = err instanceof Error ? err.message : "Failed to sign up. Please try again.";
      setError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsLoading(true);
    setError(null);
    try {
      await signIn("google");
    } catch (err) {
      console.error(err);
      const errMsg = err instanceof Error ? err.message : "Failed to sign in with Google.";
      setError(errMsg);
      setIsLoading(false);
    }
  };

  const toggleManualMode = () => {
    setIsLogin(!isLogin);
    setError(null);
    resetLoginForm();
    resetSignupForm();
  };

  if (isAuthLoading || isAuthenticated) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-black text-white relative overflow-hidden flex items-center justify-center p-6">
      {/* Decorative Glows */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-purple-900/10 blur-[130px] pointer-events-none animate-pulse" style={{ animationDuration: "8s" }} />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-amber-900/10 blur-[130px] pointer-events-none animate-pulse" style={{ animationDuration: "12s" }} />

      <div className="w-full max-w-md z-10 space-y-6">
        {/* Logo and Brand */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-purple-600 to-amber-500 flex items-center justify-center font-bold text-xl mx-auto shadow-[0_0_20px_rgba(139,92,246,0.3)]">
            $
          </div>
          <h1 className="font-extrabold text-2xl tracking-tight text-white">
            Can I Afford This?
          </h1>
          <p className="text-xs text-muted-foreground font-mono uppercase tracking-wider">
            Premium Financial Trade-off Calculator
          </p>
        </div>

        {/* Auth Card */}
        <GlassCard glowColor="purple" hoverEffect={false} className="border-white/5 relative overflow-hidden backdrop-blur-2xl bg-white/[0.02]">
          {/* Method Selector Tabs */}
          <div className="flex border border-white/10 rounded-lg p-1 bg-white/5 mb-6">
            <button
              onClick={() => {
                setAuthMethod("google");
                setError(null);
              }}
              className={`flex-1 text-center py-2.5 text-xs font-semibold rounded-md transition duration-200 ${
                authMethod === "google"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-900/30"
                  : "text-muted-foreground hover:text-white"
              }`}
            >
              Google Sign-In
            </button>
            <button
              onClick={() => {
                setAuthMethod("manual");
                setError(null);
              }}
              className={`flex-1 text-center py-2.5 text-xs font-semibold rounded-md transition duration-200 ${
                authMethod === "manual"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-900/30"
                  : "text-muted-foreground hover:text-white"
              }`}
            >
              Email & Password
            </button>
          </div>

          {error && (
            <div className="bg-destructive/10 border border-destructive/20 text-red-200 text-xs rounded-lg p-3 mb-4 text-center">
              {error}
            </div>
          )}

          {/* Render Active Auth Method */}
          {authMethod === "google" ? (
            <div className="space-y-6 py-4">
              <div className="text-center space-y-2">
                <h2 className="text-lg font-bold text-white">One-Click Authentication</h2>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  Instantly access your secure dashboard using your Google account credentials.
                </p>
              </div>

              <button
                onClick={handleGoogleSignIn}
                disabled={isLoading}
                className="w-full bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-lg py-3 text-sm font-semibold flex items-center justify-center gap-3 transition-all hover:scale-[1.01]"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin text-purple-400" />
                ) : (
                  <>
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
                    </svg>
                    Continue with Google
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Form Mode Header */}
              <div className="text-center mb-2">
                <h2 className="text-lg font-bold text-white">
                  {isLogin ? "Sign In" : "Register Account"}
                </h2>
              </div>

              {isLogin ? (
                /* MANUAL SIGN IN FORM */
                <form onSubmit={handleLoginSubmit(onLogin)} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        {...loginRegister("email")}
                        type="email"
                        placeholder="name@example.com"
                        className="w-full bg-black/40 border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
                      />
                    </div>
                    {loginErrors.email && (
                      <p className="text-[11px] text-rose-400 mt-1">{loginErrors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        {...loginRegister("password")}
                        type="password"
                        placeholder="••••••••"
                        className="w-full bg-black/40 border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
                      />
                    </div>
                    {loginErrors.password && (
                      <p className="text-[11px] text-rose-400 mt-1">{loginErrors.password.message}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 disabled:cursor-not-allowed text-white rounded-lg py-2.5 text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-[0_4px_20px_0_rgba(139,92,246,0.3)] hover:shadow-[0_4px_20px_0_rgba(139,92,246,0.5)]"
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <LogIn className="w-4 h-4" />
                        Sign In
                      </>
                    )}
                  </button>
                </form>
              ) : (
                /* MANUAL SIGN UP FORM */
                <form onSubmit={handleSignupSubmit(onSignup)} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        {...signupRegister("name")}
                        type="text"
                        placeholder="John Doe"
                        className="w-full bg-black/40 border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
                      />
                    </div>
                    {signupErrors.name && (
                      <p className="text-[11px] text-rose-400 mt-1">{signupErrors.name.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        {...signupRegister("email")}
                        type="email"
                        placeholder="name@example.com"
                        className="w-full bg-black/40 border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
                      />
                    </div>
                    {signupErrors.email && (
                      <p className="text-[11px] text-rose-400 mt-1">{signupErrors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        {...signupRegister("password")}
                        type="password"
                        placeholder="••••••••"
                        className="w-full bg-black/40 border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
                      />
                    </div>
                    {signupErrors.password && (
                      <p className="text-[11px] text-rose-400 mt-1">{signupErrors.password.message}</p>
                    )}
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <input
                        {...signupRegister("confirmPassword")}
                        type="password"
                        placeholder="••••••••"
                        className="w-full bg-black/40 border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
                      />
                    </div>
                    {signupErrors.confirmPassword && (
                      <p className="text-[11px] text-rose-400 mt-1">{signupErrors.confirmPassword.message}</p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-800 disabled:cursor-not-allowed text-white rounded-lg py-2.5 text-sm font-semibold flex items-center justify-center gap-2 transition-all shadow-[0_4px_20px_0_rgba(139,92,246,0.3)] hover:shadow-[0_4px_20px_0_rgba(139,92,246,0.5)]"
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4" />
                        Sign Up
                      </>
                    )}
                  </button>
                </form>
              )}

              {/* Sub-toggle link */}
              <div className="text-center mt-4">
                <button
                  onClick={toggleManualMode}
                  className="text-xs text-purple-400 hover:text-purple-300 font-semibold focus:outline-none transition"
                >
                  {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
                </button>
              </div>
            </div>
          )}
        </GlassCard>

        {/* Footer info link */}
        <div className="text-center">
          <button
            onClick={() => router.push("/")}
            className="text-xs text-muted-foreground hover:text-white transition duration-200"
          >
            ← Back to marketing home
          </button>
        </div>
      </div>
    </main>
  );
}
