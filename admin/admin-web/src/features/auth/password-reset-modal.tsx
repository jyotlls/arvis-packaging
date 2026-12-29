import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { api } from "@/lib/api";

export function PasswordResetModal({ reset, onClose }: { reset: boolean; onClose: () => void }) {
  const [token] = useState(() => reset ? window.location.hash.slice(1) : "");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("password") ?? "");
    if (reset && password !== fields.get("confirmPassword")) {
      setError("Passwords do not match.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      if (reset) {
        await api.post("/admin/auth/reset-password", { token, password });
        window.history.replaceState(window.history.state, "", window.location.pathname);
      } else {
        await api.post("/admin/auth/forgot-password", { email: String(fields.get("email") ?? "").trim() });
      }
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open title={reset ? "Reset password" : "Forgot password?"} onClose={onClose} className="w-[calc(100%-2rem)]">
      <div className="space-y-5">
        {done ? (
          <p role="status" className="text-sm text-slate-700">
            {reset ? "Your password has been updated. Sign in with your new password." : "Check your email for the password reset link."}
          </p>
        ) : reset && !token ? (
          <p className="text-sm text-slate-700">
            Open the link from your email or <Link className="text-brand-700 underline" to="/forgot-password">request a new one</Link>.
          </p>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {reset ? (
              <>
                <Field label="New password">
                  <Input name="password" type="password" autoComplete="new-password" minLength={6} maxLength={128} required />
                </Field>
                <Field label="Confirm new password">
                  <Input name="confirmPassword" type="password" autoComplete="new-password" minLength={6} maxLength={128} required />
                </Field>
              </>
            ) : (
              <Field label="Registered email address">
                <Input name="email" type="email" autoComplete="email" maxLength={254} required />
              </Field>
            )}
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <Button type="submit" className="w-full" loading={busy}>{reset ? "Reset password" : "Send reset link"}</Button>
            {reset && error && <Link to="/forgot-password" className="block text-center text-sm text-brand-700 underline">Request a new link</Link>}
          </form>
        )}
        <Button variant="secondary" className="w-full" onClick={onClose}>Back to sign in</Button>
      </div>
    </Modal>
  );
}
