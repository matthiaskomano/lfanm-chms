"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);
  const [hasSession, setHasSession] = useState(false);
  const [isInvite, setIsInvite] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    const hash = typeof window !== "undefined" ? window.location.hash : "";
    const search = typeof window !== "undefined" ? window.location.search : "";
    const hashParams = new URLSearchParams(hash.replace(/^#/, ""));
    const searchParams = new URLSearchParams(search);

    if (
      hashParams.get("type") === "invite" ||
      searchParams.get("type") === "invite"
    ) {
      setIsInvite(true);
    }

    async function initSession() {
      try {
        // 1. Surface any error returned directly by Supabase in the URL
        const urlError =
          hashParams.get("error_description") ||
          searchParams.get("error_description") ||
          hashParams.get("error") ||
          searchParams.get("error");

        if (urlError) {
          if (active) setLinkError(urlError.replace(/\+/g, " "));
          return;
        }

        // 2. Handle PKCE ?code= if present
        const code = searchParams.get("code");
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error && active) setLinkError(error.message);
        }

        // 3. Handle ?token_hash=...&type=... if present
        const tokenHash = searchParams.get("token_hash");
        const tokenType = searchParams.get("type") as
          | "invite"
          | "recovery"
          | "signup"
          | "magiclink"
          | "email"
          | null;
        if (tokenHash && tokenType) {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: tokenType,
          });
          if (error && active) setLinkError(error.message);
        }

        // 4. Handle implicit hash tokens (#access_token=...&refresh_token=...)
        const access_token = hashParams.get("access_token");
        const refresh_token = hashParams.get("refresh_token");
        if (access_token && refresh_token) {
          const { error } = await supabase.auth.setSession({
            access_token,
            refresh_token,
          });
          if (error && active) setLinkError(error.message);
        }

        // Clean sensitive tokens/codes from the address bar
        if (code || tokenHash || access_token) {
          window.history.replaceState(null, "", window.location.pathname);
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!active) return;
        setHasSession(Boolean(session));
      } catch (err) {
        if (active) {
          setLinkError(
            err instanceof Error
              ? err.message
              : "Could not verify your invitation link."
          );
        }
      } finally {
        if (active) setCheckingSession(false);
      }
    }

    initSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (
        event === "SIGNED_IN" ||
        event === "PASSWORD_RECOVERY" ||
        event === "TOKEN_REFRESHED"
      ) {
        setHasSession(Boolean(session));
        setCheckingSession(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (password.length < 8) {
      setErrorMsg("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    const supabase = createClient();

    const { error } = await supabase.auth.updateUser({ password });

    if (error) {
      setSubmitting(false);
      setErrorMsg(error.message);
      toast.error(error.message);
      return;
    }

    // Sign out the temporary invite/recovery session so the user signs in fresh on /login
    await supabase.auth.signOut();

    setSubmitting(false);
    setCompleted(true);
    toast.success("Password saved! You can now sign in.");

    setTimeout(() => {
      router.replace("/login");
    }, 1800);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0A2240] via-[#0D2B4E] to-[#123B6D] px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl">
        {/* Navy Header */}
        <div className="bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-6 py-6 text-center text-white">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-white/20 bg-white/10">
            <Shield className="h-6 w-6 text-emerald-300" />
          </div>
          <h1 className="text-lg font-bold tracking-tight">
            {isInvite ? "Create Your Staff Password" : "Set New Password"}
          </h1>
          <p className="mt-1 text-xs text-sky-100/85">
            Life for All Nations Ministry · ChMS Portal
          </p>
        </div>

        {/* Body */}
        <div className="p-6">
          {checkingSession ? (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#2E8B57]" />
              <p className="mt-3 text-sm font-medium text-slate-600">
                Verifying your invitation link...
              </p>
            </div>
          ) : completed ? (
            <div className="space-y-4 py-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#2E8B57]">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0D2B4E]">
                  Password Created Successfully
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Redirecting you to the sign-in page...
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#2E8B57] text-sm font-semibold text-white hover:bg-[#247246]"
              >
                Go to Sign In
              </Link>
            </div>
          ) : !hasSession ? (
            <div className="space-y-4 py-4 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600">
                <KeyRound className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0D2B4E]">
                  Link Expired or Invalid
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {linkError
                    ? linkError
                    : "This invitation or password reset link is no longer valid. Please ask your Central Administrator to send a fresh link."}
                </p>
              </div>
              <Link
                href="/login"
                className="inline-flex h-10 w-full items-center justify-center rounded-xl bg-[#0D2B4E] text-sm font-semibold text-white hover:bg-[#123B6D]"
              >
                Back to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {errorMsg && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {errorMsg}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="password">New Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="h-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="h-10"
                />
              </div>

              <Button
                type="submit"
                disabled={submitting}
                className="h-10 w-full rounded-xl bg-[#2E8B57] text-sm font-semibold text-white hover:bg-[#247246]"
              >
                {submitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                {isInvite ? "Save Password & Continue" : "Update Password"}
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}