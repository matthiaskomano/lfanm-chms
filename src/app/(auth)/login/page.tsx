"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CalendarCheck,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Shield,
  ShieldCheck,
  Users,
} from "lucide-react";
import { loginAction } from "../actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

type LoginValues = z.infer<typeof schema>;

const MINISTRY_PILLARS = [
  {
    icon: Users,
    title: "Membership Directory",
    desc: "Member profiles, milestones & history",
  },
  {
    icon: CalendarCheck,
    title: "Service Attendance",
    desc: "Weekly check-ins & first-time guests",
  },
  {
    icon: BarChart3,
    title: "Financial Stewardship",
    desc: "Dual-currency LRD & USD ledger",
  },
  {
    icon: BookOpen,
    title: "Pastoral & Reports",
    desc: "Weekly reviews & spiritual records",
  },
];

function LoginFormContent() {
  const searchParams = useSearchParams();
  const errorParam = searchParams.get("error");

  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [bannerError, setBannerError] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: LoginValues) => {
    setLoading(true);
    const res = await loginAction(values);
    if (res?.error) {
      toast.error(res.error);
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-slate-50 lg:grid-cols-12">
      {/* Left Desktop Panel: Deep Navy Church Showcase */}
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#071A33] via-[#0D2B4E] to-[#1D548B] text-white lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:p-10 xl:col-span-7 xl:p-14">
        {/* Optional Church Building Photo Backdrop */}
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

        {/* Center Hero Copy & Module Highlights */}
        <div className="relative z-10 my-auto py-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-[#2E8B57]/25 px-3.5 py-1.5 text-xs font-semibold text-emerald-200 backdrop-blur-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Church Management Portal · Version 1.0
          </div>

          <h1 className="mt-5 max-w-xl text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
            Stewarding Ministry Operations with Clarity &amp; Excellence
          </h1>

          <p className="mt-3 max-w-lg text-sm leading-relaxed text-sky-100/85 xl:text-base">
            Together in Faith, Growing in Christ. Manage congregation records,
            service attendance, weekly reports, and dual-currency church
            finances from one secure workspace.
          </p>

          <div className="mt-8 grid max-w-xl grid-cols-2 gap-3.5">
            {MINISTRY_PILLARS.map((item) => {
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

      {/* Right Panel: Mobile Header + Sign-In Card */}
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

        {/* Centered Login Form Container */}
        <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8 lg:px-12">
          <div className="w-full max-w-md space-y-6">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_8px_30px_rgba(13,43,78,0.06)] sm:p-8">
              {/* Card Header */}
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#186043]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#2E8B57]" />
                  Authorized Staff Sign In
                </div>
                <h2 className="text-2xl font-bold tracking-tight text-[#0D2B4E]">
                  Welcome Back
                </h2>
                <p className="text-sm text-slate-500">
                  Enter your ministry credentials to access the dashboard.
                </p>
              </div>

              {/* Inactive Account Warning Banner */}
              {errorParam === "account_inactive" && (
                <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <p>
                    Your account is currently inactive. Please contact the
                    Church Administrator to restore access.
                  </p>
                </div>
              )}

              {/* Form */}
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="mt-6 space-y-4"
              >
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
                      placeholder="name@lfanm.org"
                      className="h-11 rounded-xl border-slate-200 bg-slate-50/60 pl-10 text-sm text-[#0D2B4E] transition-colors focus:border-[#2E8B57] focus:bg-white focus:ring-[#2E8B57]/20"
                      {...register("email")}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs font-medium text-red-600">
                      {errors.email.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label
                      htmlFor="password"
                      className="text-xs font-semibold uppercase tracking-wide text-slate-600"
                    >
                      Password
                    </Label>
                    <Link
                      href="/forgot-password"
                      className="text-xs font-semibold text-[#2E8B57] transition-colors hover:text-[#1F6B41] hover:underline"
                    >
                      Forgot password?
                    </Link>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className="h-11 rounded-xl border-slate-200 bg-slate-50/60 pl-10 pr-11 text-sm text-[#0D2B4E] transition-colors focus:border-[#2E8B57] focus:bg-white focus:ring-[#2E8B57]/20"
                      {...register("password")}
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
                  {errors.password && (
                    <p className="text-xs font-medium text-red-600">
                      {errors.password.message}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={loading}
                  className="mt-2 h-11 w-full rounded-xl bg-[#2E8B57] text-sm font-semibold text-white shadow-sm transition-all hover:bg-[#247246] active:scale-[0.99]"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Signing In...
                    </>
                  ) : (
                    <>
                      <span>Sign In to Dashboard</span>
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              </form>

              {/* Authorized Role Badges */}
              <div className="mt-6 border-t border-slate-100 pt-5">
                <p className="text-center text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  Authorized Ministry Roles
                </p>
                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2">
                  {["Administrator", "Pastor", "Secretary"].map((role) => (
                    <span
                      key={role}
                      className="rounded-full border border-slate-200/80 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-[#0D2B4E]"
                    >
                      {role}
                    </span>
                  ))}
                </div>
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

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50">
          <Loader2 className="h-6 w-6 animate-spin text-[#0D2B4E]" />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}