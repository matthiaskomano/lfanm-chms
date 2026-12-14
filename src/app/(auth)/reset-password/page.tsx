"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  MapPin,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { resetPasswordAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SECURITY_TIPS = [
  {
    icon: Lock,
    title: "Minimum 8 Characters",
    desc: "Longer passwords protect church and financial records",
  },
  {
    icon: KeyRound,
    title: "Mix Character Types",
    desc: "Combine uppercase, lowercase, numbers, and symbols",
  },
  {
    icon: ShieldCheck,
    title: "Unique to LFANM",
    desc: "Avoid reusing passwords from personal email accounts",
  },
  {
    icon: Shield,
    title: "Instant Session Update",
    desc: "Your new credentials take effect immediately after saving",
  },
];

export default function ResetPasswordPage() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [bannerError, setBannerError] = useState(false);

  const hasMinLength = password.length >= 8;
  const hasMixedCase = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const hasNumberOrSymbol = /[\d\W]/.test(password);
  const passwordsMatch = confirm.length > 0 && password === confirm;
  const showMismatch = confirm.length > 0 && password !== confirm;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match.");
      return;
    }

    setLoading(true);
    const res = await resetPasswordAction(password);
    if (res?.error) {
      toast.error(res.error);
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-slate-50 lg:grid-cols-12">
      {/* Left Desktop Panel: Deep Navy Church Showcase */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#071A33] via-[#0D2B4E] to-[#1D548B] text-white lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:p-10 xl:col-span-7 xl:p-14">
        {!bannerError && (
          <img
            src="/church-banner.jpg"
            alt="Word of Life Victory Center"
            onError={() => setBannerError(true)}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071A33] via-[#0A2547]/85 to-[#0D2B4E]/75" />
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#2E8B57]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-sky-400/10 blur-3xl" />

        {/* Top Church Identity */}
        <div className="relative z-10 flex items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/40 bg-white shadow-lg">
            {!logoError ? (
              <img
                src="/logo.png"
                alt="Life for All Nations Ministry"
                onError={() => setLogoError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <Shield className="h-8 w-8 text-[#0D2B4E]" />
            )}
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight text-white">
              Life for All Nations Ministry
            </p>
            <p className="text-xs font-medium text-emerald-300">
              Word of Life Victory Center
            </p>
          </div>
        </div>

        {/* Center Security Guidelines */}
        <div className="relative z-10 my-auto py-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-[#2E8B57]/25 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 backdrop-blur-xs">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-300" />
            Credential Security · LFANM ChMS
          </div>

          <h1 className="mt-5 max-w-xl text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
            Create a Strong New Password
          </h1>

          <p className="mt-3 max-w-lg text-sm leading-relaxed text-sky-100/85 xl:text-base">
            Protect confidential membership files, tithes, donations, and
            pastoral records by setting a strong password for your ministry
            account.
          </p>

          <div className="mt-8 grid max-w-xl grid-cols-2 gap-3.5">
            {SECURITY_TIPS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-xs transition-colors hover:bg-white/10"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#2E8B57]/30 text-emerald-300">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white">{item.title}</p>
                    <p className="mt-0.5 text-[11px] leading-snug text-sky-100/75">
                      {item.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Scripture & Location */}
        <div className="relative z-10 space-y-3 border-t border-white/15 pt-6">
          <p className="text-xs italic text-sky-100/85">
            &ldquo;Let all things be done decently and in order.&rdquo; — 1
            Corinthians 14:40
          </p>
          <div className="flex items-center justify-between text-xs text-sky-200/75">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-emerald-300" />
              Gbatu&apos;s Quarter, Ganta, Nimba County, Liberia
            </span>
            <span className="font-medium text-white/80">LFANM ChMS</span>
          </div>
        </div>
      </aside>

      {/* Right Panel: Mobile Header + Reset Card */}
      <main className="flex flex-col justify-between lg:col-span-6 xl:col-span-5">
        {/* Mobile-Only Navy Brand Header */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#0A2547] via-[#123B6D] to-[#1D548B] px-5 py-6 text-white shadow-md lg:hidden">
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#2E8B57]/25 blur-2xl" />
          <div className="relative z-10 flex items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/40 bg-white shadow-md">
              {!logoError ? (
                <img
                  src="/logo.png"
                  alt="Life for All Nations Ministry"
                  onError={() => setLogoError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Shield className="h-7 w-7 text-[#0D2B4E]" />
              )}
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-white">
                Life for All Nations Ministry
              </h1>
              <p className="text-xs font-medium text-emerald-200">
                Word of Life Victory Center
              </p>
              <p className="mt-0.5 text-[11px] italic text-sky-200/85">
                Ganta, Nimba County, Liberia
              </p>
            </div>
          </div>
        </div>

        {/* Centered Form Container */}
        <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8 lg:px-12">
          <div className="w-full max-w-md space-y-6">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_8px_30px_rgba(13,43,78,0.06)] sm:p-8">
              {/* Card Header */}
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#186043]">
                  <KeyRound className="h-3.5 w-3.5 text-[#2E8B57]" />
                  New Credentials
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-[#0D2B4E]">
                  Set New Password
                </h2>
                <p className="text-sm text-slate-500">
                  Choose a strong password of at least 8 characters to finish
                  recovering your account.
                </p>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="password"
                    className="text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    New Password
                  </Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter new password"
                      className="h-11 rounded-xl border-slate-200 bg-slate-50/60 pl-10 pr-11 text-sm text-[#0D2B4E] transition-colors focus:border-[#2E8B57] focus:bg-white focus:ring-[#2E8B57]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? "Hide password" : "Show password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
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
                  <Label
                    htmlFor="confirm"
                    className="text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Confirm Password
                  </Label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="confirm"
                      type={showConfirm ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                      placeholder="Re-enter new password"
                      className="h-11 rounded-xl border-slate-200 bg-slate-50/60 pl-10 pr-11 text-sm text-[#0D2B4E] transition-colors focus:border-[#2E8B57] focus:bg-white focus:ring-[#2E8B57]/20"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((prev) => !prev)}
                      aria-label={
                        showConfirm
                          ? "Hide confirmation password"
                          : "Show confirmation password"
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                    >
                      {showConfirm ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {showMismatch && (
                    <p className="text-xs font-medium text-red-600">
                      Passwords do not match yet.
                    </p>
                  )}
                </div>

                {/* Live Password Checklist */}
                <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Password Checklist
                  </p>
                  <ul className="mt-2 grid grid-cols-1 gap-1.5 text-xs sm:grid-cols-2">
                    <li
                      className={`inline-flex items-center gap-1.5 ${
                        hasMinLength
                          ? "font-medium text-[#186043]"
                          : "text-slate-500"
                      }`}
                    >
                      {hasMinLength ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2E8B57]" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                      )}
                      At least 8 characters
                    </li>
                    <li
                      className={`inline-flex items-center gap-1.5 ${
                        passwordsMatch
                          ? "font-medium text-[#186043]"
                          : "text-slate-500"
                      }`}
                    >
                      {passwordsMatch ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2E8B57]" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                      )}
                      Passwords match
                    </li>
                    <li
                      className={`inline-flex items-center gap-1.5 ${
                        hasMixedCase
                          ? "font-medium text-[#186043]"
                          : "text-slate-500"
                      }`}
                    >
                      {hasMixedCase ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2E8B57]" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                      )}
                      Upper &amp; lowercase
                    </li>
                    <li
                      className={`inline-flex items-center gap-1.5 ${
                        hasNumberOrSymbol
                          ? "font-medium text-[#186043]"
                          : "text-slate-500"
                      }`}
                    >
                      {hasNumberOrSymbol ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#2E8B57]" />
                      ) : (
                        <Circle className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                      )}
                      Number or symbol
                    </li>
                  </ul>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="mt-2 h-11 w-full rounded-xl bg-[#2E8B57] text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#247246] active:scale-[0.99]"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating Password...
                    </>
                  ) : (
                    <>
                      <span>Update Password</span>
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>

              {/* Back to Login Footer */}
              <div className="mt-6 border-t border-slate-100 pt-5 text-center">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D2B4E] transition-colors hover:text-[#2E8B57]"
                >
                  <ArrowLeft className="h-3.5 w-3.5 text-[#2E8B57]" />
                  Back to Staff Sign In
                </Link>
              </div>
            </div>

            {/* Footer Attribution */}
            <p className="text-center text-xs text-slate-400">
              &copy; {new Date().getFullYear()} Life for All Nations Ministry ·
              Secured Access Portal
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}