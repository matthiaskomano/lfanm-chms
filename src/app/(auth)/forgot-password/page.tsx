"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  Mail,
  MapPin,
  Shield,
  ShieldCheck,
} from "lucide-react";
import { forgotPasswordAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const RECOVERY_STEPS = [
  {
    icon: Mail,
    title: "1. Enter Staff Email",
    desc: "Provide the email registered to your LIFAN account",
  },
  {
    icon: Clock,
    title: "2. Check Your Inbox",
    desc: "Open the time-limited recovery link sent to your email",
  },
  {
    icon: KeyRound,
    title: "3. Set New Password",
    desc: "Create a strong password and sign back in securely",
  },
  {
    icon: ShieldCheck,
    title: "4. Protected Access",
    desc: "All password resets are logged for church security",
  },
];

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentMessage, setSentMessage] = useState<string | null>(null);
  const [logoError, setLogoError] = useState(false);
  const [bannerError, setBannerError] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSentMessage(null);

    const res = await forgotPasswordAction(email);
    setLoading(false);

    if (res.error) {
      toast.error(res.error);
    } else if (res.success) {
      toast.success(res.success);
      setSentMessage(res.success);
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

        {/* Center Recovery Guide */}
        <div className="relative z-10 my-auto py-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-[#2E8B57]/25 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 backdrop-blur-xs">
            <KeyRound className="h-3.5 w-3.5 text-emerald-300" />
            Account Recovery · LIFAN ChMS
          </div>

          <h1 className="mt-5 max-w-xl text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
            Secure Account &amp; Password Recovery
          </h1>

          <p className="mt-3 max-w-lg text-sm leading-relaxed text-sky-100/85 xl:text-base">
            Locked out of your ministry workspace? Request a verified reset link
            to restore access for Administrator, Pastor, or Secretary accounts.
          </p>

          <div className="mt-8 grid max-w-xl grid-cols-2 gap-3.5">
            {RECOVERY_STEPS.map((item) => {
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
            <span className="font-medium text-white/80">LIFAN ChMS</span>
          </div>
        </div>
      </aside>

      {/* Right Panel: Mobile Header + Recovery Card */}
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
                  Password Recovery
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-[#0D2B4E]">
                  Reset Password
                </h2>
                <p className="text-sm text-slate-500">
                  Enter your registered account email to receive a password
                  reset link.
                </p>
              </div>

              {/* Confirmation Banner */}
              {sentMessage && (
                <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/90 p-3.5 text-xs text-[#186043]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2E8B57]" />
                  <div className="space-y-1">
                    <p className="font-semibold">Reset Link Sent</p>
                    <p>{sentMessage}</p>
                  </div>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="email"
                    className="text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@lfanm.org"
                      className="h-11 rounded-xl border-slate-200 bg-slate-50/60 pl-10 text-sm text-[#0D2B4E] transition-colors focus:border-[#2E8B57] focus:bg-white focus:ring-[#2E8B57]/20"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="mt-2 h-11 w-full rounded-xl bg-[#2E8B57] text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#247246] active:scale-[0.99]"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending Reset Link...
                    </>
                  ) : (
                    <>
                      <span>Send Reset Link</span>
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