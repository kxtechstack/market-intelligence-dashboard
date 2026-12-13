import React, { useState, useRef, useEffect } from "react";
import { motion } from "motion/react";
import { supabase } from "../lib/supabase";
import { KeyRound, Loader2, CheckCircle2, AlertCircle, Eye, EyeOff } from "lucide-react";
import LoginShowcase from "./LoginShowcase";

interface SetPasswordPaneProps {
  onDone: () => void;
}

export default function SetPasswordPane({ onDone }: SetPasswordPaneProps) {
  const [isInviteLink] = useState(() => window.location.hash.includes("type=invite"));
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const redirectTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current !== null) {
        window.clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  const title = isInviteLink ? "Set your password" : "Set a new password";
  const subtitle = isInviteLink
    ? "Create a password to start using InsideMarkets."
    : "Choose a new password for your InsideMarkets account.";

  const finishAndReturnToSignIn = async () => {
    await supabase.auth.signOut().catch(() => {});
    window.history.replaceState(null, "", window.location.pathname);
    onDone();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: password,
      });

      if (updateError) throw updateError;

      setSuccess(true);
      redirectTimerRef.current = window.setTimeout(async () => {
        await finishAndReturnToSignIn();
      }, 2000);
    } catch (err: any) {
      const msg = (err?.message || "").toLowerCase();
      if (msg.includes("session") || msg.includes("expired") || msg.includes("invalid")) {
        setError("This link has expired or was already used. Please use Forgot password to get a new one.");
      } else if (err?.code === "same_password" || msg.includes("different") || msg.includes("same")) {
        setError("Please choose a password different from your old one.");
      } else {
        setError("Could not save your password. Please try again.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full h-full flex flex-col md:flex-row bg-[#fafafa] select-text overflow-hidden">
      {/* Left Pane: Visual Showcase matching Login Screen */}
      <div className="hidden md:flex md:w-1/2 lg:w-7/12 h-full bg-[#fbfbfb] border-r border-zinc-200 overflow-hidden relative items-center justify-center">
        <LoginShowcase />
      </div>

      {/* Right Pane: Set Password Form matching Login Screen */}
      <div className="w-full md:w-1/2 lg:w-5/12 h-full flex items-center justify-center p-6 md:p-12 lg:p-16 bg-white overflow-y-auto">
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="w-full max-w-sm flex flex-col"
        >
          <div className="mb-8">
            <div className="w-9 h-9 bg-zinc-900 rounded-[4px] flex items-center justify-center mb-5">
              <KeyRound className="w-4.5 h-4.5 text-white" />
            </div>
            <h2 className="text-2xl font-normal font-serif tracking-tight text-zinc-900">{title}</h2>
            <p className="text-[13px] text-zinc-700 mt-1">{subtitle}</p>
          </div>

          {success ? (
            <div className="flex flex-col items-start gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-[4px] text-emerald-800">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <p className="text-[13px] font-medium">
                  Your password has been saved. Please sign in with your new password.
                </p>
              </div>
              <p className="text-[12px] text-emerald-700">Redirecting to sign in...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="w-full flex flex-col gap-4" noValidate>
              {error && (
                <div className="w-full p-3 bg-rose-50 border border-rose-200 rounded-[4px] text-rose-600 text-[12px] leading-relaxed flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-zinc-700">New password</label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full h-10 px-3 pr-10 text-[13px] border border-zinc-200 rounded-[4px] focus:outline-none focus:border-zinc-900 bg-white text-zinc-900 transition-colors disabled:opacity-50"
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide new password" : "Show new password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-medium text-zinc-700">Confirm new password</label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isSubmitting}
                    className="w-full h-10 px-3 pr-10 text-[13px] border border-zinc-200 rounded-[4px] focus:outline-none focus:border-zinc-900 bg-white text-zinc-900 transition-colors disabled:opacity-50"
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={showConfirmPassword ? "Hide confirm new password" : "Show confirm new password"}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 p-1 cursor-pointer"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-10 mt-2 bg-zinc-900 hover:bg-black text-white text-[13px] font-medium rounded-[4px] transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save password"
                )}
              </button>

              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={finishAndReturnToSignIn}
                  disabled={isSubmitting}
                  className="text-[12px] font-medium text-zinc-600 hover:text-zinc-900 transition-colors cursor-pointer disabled:opacity-50"
                >
                  Back to sign in
                </button>
              </div>
            </form>
          )}
        </motion.div>
      </div>
    </div>
  );
}
