"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuthActions } from "@convex-dev/auth/react";
import { Loader2, Mail, Lock, User, LogIn, UserPlus } from "lucide-react";
import { GlassCard } from "./ui/GlassCard";

const loginSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
});

const signupSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters" }),
  email: z.string().email({ message: "Invalid email address" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters" }),
});

type LoginFormValues = z.infer<typeof loginSchema>;
type SignupFormValues = z.infer<typeof signupSchema>;

export function AuthForm() {
  const [isLogin, setIsLogin] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { signIn } = useAuthActions();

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

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setError(null);
    resetLoginForm();
    resetSignupForm();
  };

  return (
    <GlassCard className="w-full max-w-md mx-auto" glowColor="purple">
      <div className="text-center mb-6">
        <h2 className="text-3xl font-extrabold tracking-tight text-gradient-purple">
          {isLogin ? "Welcome Back" : "Create Account"}
        </h2>
        <p className="text-sm text-muted-foreground mt-2">
          {isLogin
            ? "Sign in to calculate and track your trade-offs"
            : "Register to unlock the vault and savings projections"}
        </p>
      </div>

      {error && (
        <div className="bg-destructive/10 border border-destructive/20 text-red-200 text-sm rounded-lg p-3 mb-4 text-center">
          {error}
        </div>
      )}

      {isLogin ? (
        <form onSubmit={handleLoginSubmit(onLogin)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                {...loginRegister("email")}
                type="email"
                placeholder="you@example.com"
                className="w-full bg-black/40 border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
              />
            </div>
            {loginErrors.email && (
              <p className="text-xs text-rose-400 mt-1">{loginErrors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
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
              <p className="text-xs text-rose-400 mt-1">{loginErrors.password.message}</p>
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
        <form onSubmit={handleSignupSubmit(onSignup)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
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
              <p className="text-xs text-rose-400 mt-1">{signupErrors.name.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                {...signupRegister("email")}
                type="email"
                placeholder="you@example.com"
                className="w-full bg-black/40 border border-white/10 rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition"
              />
            </div>
            {signupErrors.email && (
              <p className="text-xs text-rose-400 mt-1">{signupErrors.email.message}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">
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
              <p className="text-xs text-rose-400 mt-1">{signupErrors.password.message}</p>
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

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-white/10"></div>
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
        </div>
      </div>

      <button
        onClick={handleGoogleSignIn}
        disabled={isLoading}
        className="w-full bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-lg py-2.5 text-sm font-semibold flex items-center justify-center gap-3 transition-all"
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05"/>
          <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335"/>
        </svg>
        Sign in with Google
      </button>

      <div className="text-center mt-6">
        <button
          onClick={toggleMode}
          className="text-xs text-purple-400 hover:text-purple-300 font-semibold focus:outline-none transition"
        >
          {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
        </button>
      </div>
    </GlassCard>
  );
}
