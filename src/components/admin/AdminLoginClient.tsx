"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, KeyRound, Lock, Mail, ShieldCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { Wordmark } from "@/components/Wordmark";

export function AdminLoginClient({
  hasAdminAccount,
  adminEmail,
  otpDeliveryEmail,
}: {
  hasAdminAccount: boolean;
  adminEmail: string;
  otpDeliveryEmail: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState<"credentials" | "otp">("credentials");
  const [email, setEmail] = useState(adminEmail);
  const [password, setPassword] = useState("");
  const [name, setName] = useState("Aakash");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const handleCredentialsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");

    try {
      if (!hasAdminAccount) {
        const res = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: name.trim() || "Aakash",
        });
        if (res.error) {
          setError(res.error.message || "Could not create owner account.");
          return;
        }
        router.push("/admin");
        router.refresh();
        return;
      }

      const res = await authClient.signIn.email({
        email: email.trim(),
        password,
      });

      if (res.error) {
        setError(res.error.message || "Invalid email or password.");
        return;
      }

      const data = res.data as { twoFactorRedirect?: boolean } | null;
      if (data?.twoFactorRedirect) {
        const otpRes = await authClient.twoFactor.sendOtp();
        if (otpRes.error) {
          setError(otpRes.error.message || "Failed to send 2FA email code.");
          return;
        }
        setStep("otp");
        setInfo(`A 6-digit verification code was sent to ${otpDeliveryEmail}.`);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Authentication request failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await authClient.twoFactor.verifyOtp({
        code: otp.trim(),
      });
      if (res.error) {
        setError(res.error.message || "Invalid or expired 6-digit code.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    setError("");
    setInfo("");
    const res = await authClient.twoFactor.sendOtp();
    if (res.error) {
      setError(res.error.message || "Could not resend code.");
    } else {
      setInfo(`New 6-digit code sent to ${otpDeliveryEmail}.`);
    }
  };

  return (
    <div className="min-h-[100svh] bg-canvas text-crimson flex flex-col justify-between p-5 sm:p-8">
      <div className="max-w-[1280px] w-full mx-auto flex items-center justify-between">
        <Link href="/" className="w-[108px] block text-crimson">
          <Wordmark className="w-full h-auto block" />
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-crimson/80 hover:text-crimson"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Portfolio</span>
        </Link>
      </div>

      <div className="my-auto py-10 flex items-center justify-center">
        <div className="w-full max-w-md bg-white border border-crimson/20 shadow-[0_24px_70px_rgba(20,20,20,0.08)] overflow-hidden">
          <div className="px-6 py-3.5 border-b border-crimson/15 flex items-center justify-between bg-surface">
            <span className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.14em]">
              <Lock className="w-3.5 h-3.5" />
              <span>
                {!hasAdminAccount
                  ? "OWNER SETUP // ONE-TIME"
                  : step === "otp"
                    ? "EMAIL OTP // 2FA"
                    : "STUDIO ADMIN // SIGN IN"}
              </span>
            </span>
            <span className="w-2.5 h-2.5 rounded-full bg-crimson" />
          </div>

          <div className="p-6 sm:p-7">
            <h1 className="text-2xl sm:text-3xl font-normal tracking-tight">
              {!hasAdminAccount ? (
                <>
                  Create your{" "}
                  <span className="font-serif italic">admin login</span>
                </>
              ) : step === "otp" ? (
                <>
                  Check your <span className="font-serif italic">inbox</span>
                </>
              ) : (
                <>
                  Welcome back,{" "}
                  <span className="font-serif italic">Aakash</span>
                </>
              )}
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-crimson/75">
              {!hasAdminAccount
                ? `Sign-up is locked strictly to ${adminEmail}. Set a strong password below, then enable Email OTP 2FA inside Security.`
                : step === "otp"
                  ? "Enter the 6-digit verification code sent via Resend to finish signing in."
                  : "Sign in to edit your About Me, projects, and Vercel Blob media."}
            </p>

            {error && (
              <div className="mt-4 px-3.5 py-2.5 bg-crimson/8 border border-crimson/30 text-[12.5px] text-crimson">
                {error}
              </div>
            )}
            {info && (
              <div className="mt-4 px-3.5 py-2.5 bg-surface border border-crimson/20 text-[12.5px] text-crimson/85">
                {info}
              </div>
            )}

            {step === "credentials" ? (
              <form onSubmit={handleCredentialsSubmit} className="mt-5 space-y-3.5">
                {!hasAdminAccount && (
                  <div>
                    <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-crimson/70 mb-1">
                      Display Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-surface border border-crimson/20 text-[13.5px] text-crimson focus:outline-none focus:border-crimson"
                    />
                  </div>
                )}

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-crimson/70 mb-1">
                    Owner Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-surface border border-crimson/20 text-[13.5px] text-crimson focus:outline-none focus:border-crimson"
                  />
                </div>

                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-crimson/70 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="w-full px-3.5 py-2.5 bg-surface border border-crimson/20 text-[13.5px] text-crimson placeholder:text-crimson/40 focus:outline-none focus:border-crimson"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-2 flex items-center justify-center gap-2 py-3 bg-crimson text-white hover:bg-crimson-deep disabled:opacity-60 transition-colors font-mono text-[11px] uppercase tracking-[0.12em] cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>
                    {loading
                      ? "Authenticating..."
                      : !hasAdminAccount
                        ? "Create Owner Account"
                        : "Continue"}
                  </span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleOtpSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-crimson/70 mb-1">
                    6-Digit Email Code
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                    placeholder="000000"
                    className="w-full px-4 py-3 bg-surface border border-crimson/25 font-mono text-2xl tracking-[0.35em] text-center text-crimson focus:outline-none focus:border-crimson"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.length < 6}
                  className="w-full flex items-center justify-center gap-2 py-3 bg-crimson text-white hover:bg-crimson-deep disabled:opacity-60 transition-colors font-mono text-[11px] uppercase tracking-[0.12em] cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>{loading ? "Verifying..." : "Verify & Enter Admin"}</span>
                </button>

                <div className="flex items-center justify-between text-[12px] pt-1">
                  <button
                    type="button"
                    onClick={resendOtp}
                    className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-crimson/80 hover:text-crimson cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Resend Code</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setStep("credentials");
                      setOtp("");
                    }}
                    className="font-mono text-[10.5px] uppercase tracking-wider text-crimson/65 hover:text-crimson cursor-pointer"
                  >
                    Use Password
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      <div className="text-center font-mono text-[10px] uppercase tracking-[0.14em] text-crimson/45">
        PROTECTED BY BETTER AUTH · NEON POSTGRES · VERCEL BLOB
      </div>
    </div>
  );
}
