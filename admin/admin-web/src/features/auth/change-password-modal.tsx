import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "./auth-context";
import { api } from "@/lib/api";
import { toast } from "sonner";

export function ChangePasswordModal({ onClose }: { onClose: () => void }) {
  const { logout } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const password = fields.get("password");
    if (password !== fields.get("confirmPassword")) {
      setError("New passwords do not match.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await api.post("/admin/auth/change-password", { currentPassword: fields.get("currentPassword"), password });
      toast.success("Password changed. Sign in with your new password.");
      await logout();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
      setBusy(false);
    }
  }

  return (
    <Modal open title="Change password" onClose={onClose} className="w-[calc(100%_-_2rem)]">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Current password">
          <Input name="currentPassword" type="password" autoComplete="current-password" maxLength={128} autoFocus required />
        </Field>
        <Field label="New password">
          <Input name="password" type="password" autoComplete="new-password" minLength={6} maxLength={128} required />
        </Field>
        <Field label="Confirm new password">
          <Input name="confirmPassword" type="password" autoComplete="new-password" minLength={6} maxLength={128} required />
        </Field>
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        <Button type="submit" className="w-full" loading={busy}>Change password</Button>
      </form>
    </Modal>
  );
}
