import { useId } from "react";
import { useForm, type UseFormRegisterReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, UserCheck, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useAuth } from "@/features/auth/auth-context";
import { api } from "@/lib/api";
import type { Role, User } from "@/types/api";

const ROLES: Role[] = ["EDITOR", "ADMIN", "SUPER_ADMIN"];

const schema = z.object({
  email: z.email("Enter a valid email"),
  name: z.string().min(2, "At least 2 characters"),
  // Optional when editing; enforced for new users in submit().
  password: z
    .string()
    .refine((v) => v === "" || v.length >= 6, "At least 6 characters"),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "EDITOR"]),
  isActive: z.boolean(),
  twoFactorEnabled: z.boolean(),
});
type FormValues = z.infer<typeof schema>;

interface Props {
  target: User | "new" | null;
  onClose: () => void;
}

export function UserFormModal({ target, onClose }: Props) {
  return (
    <Modal
      open={target !== null}
      title={target === "new" ? "New user" : "Edit user"}
      onClose={onClose}
      testId="user-modal"
    >
      {/* Keyed so the form state resets for each target. */}
      {target && (
        <UserForm
          key={target === "new" ? "new" : target.id}
          target={target}
          onClose={onClose}
        />
      )}
    </Modal>
  );
}

function UserSettingSwitch({
  title,
  description,
  icon: Icon,
  input,
}: {
  title: string;
  description: string;
  icon: LucideIcon;
  input: UseFormRegisterReturn;
}) {
  const id = useId();
  return (
    <label className="flex cursor-pointer items-center gap-3 px-3 py-3 hover:bg-slate-50 sm:px-4">
      <span className="hidden size-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-700 sm:grid">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span id={id} className="block text-sm font-semibold text-slate-900">{title}</span>
        <span id={`${id}-description`} className="mt-0.5 block text-xs leading-5 text-slate-600">{description}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        aria-labelledby={id}
        aria-describedby={`${id}-description`}
        {...input}
      />
      <span aria-hidden="true" className="text-xs font-medium text-slate-600 peer-checked:hidden">Off</span>
      <span aria-hidden="true" className="hidden text-xs font-medium text-brand-700 peer-checked:inline">On</span>
      <span
        aria-hidden="true"
        className="relative h-6 w-11 shrink-0 rounded-full bg-slate-400 after:absolute after:left-0.5 after:top-0.5 after:size-5 after:rounded-full after:bg-white after:shadow-sm peer-checked:bg-brand-600 peer-checked:after:translate-x-5 peer-focus-visible:ring-2 peer-focus-visible:ring-brand-500 peer-focus-visible:ring-offset-2 motion-safe:transition-colors motion-safe:after:transition-transform"
      />
    </label>
  );
}

function UserForm({
  target,
  onClose,
}: {
  target: User | "new";
  onClose: () => void;
}) {
  const { hasRole } = useAuth();
  const queryClient = useQueryClient();
  const isNew = target === "new";
  const canManageTwoFactor = hasRole("SUPER_ADMIN");
  const roles = canManageTwoFactor
    ? ROLES
    : ROLES.filter((r) => r !== "SUPER_ADMIN");

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: isNew
      ? { email: "", name: "", password: "", role: "EDITOR", isActive: true, twoFactorEnabled: true }
      : {
          email: target.email,
          name: target.name,
          password: "",
          role: target.role,
          isActive: target.isActive,
          twoFactorEnabled: target.twoFactorEnabled ?? true,
        },
  });

  const save = useMutation({
    mutationFn: (v: FormValues) =>
      isNew
        ? api.post("/admin/users", {
            email: v.email,
            name: v.name,
            password: v.password,
            role: v.role,
          })
        : api.patch(`/admin/users/${target.id}`, {
            name: v.name,
            role: v.role,
            isActive: v.isActive,
            ...(v.password && { password: v.password }),
            ...(canManageTwoFactor && v.twoFactorEnabled !== (target.twoFactorEnabled ?? true) && {
              twoFactorEnabled: v.twoFactorEnabled,
            }),
          }),
    onSuccess: () => {
      toast.success(isNew ? "User created" : "User updated");
      void queryClient.invalidateQueries({ queryKey: ["users"] });
      onClose();
    },
    onError: (err) => toast.error(err.message),
  });

  const submit = handleSubmit((values) => {
    if (isNew && !values.password)
      return setError("password", { message: "Password is required" });
    save.mutate(values);
  });

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Email" error={errors.email?.message}>
        <Input type="email" disabled={!isNew} data-testid="user-email" {...register("email")} />
      </Field>
      <Field label="Name" error={errors.name?.message}>
        <Input data-testid="user-name" {...register("name")} />
      </Field>
      <Field
        label={isNew ? "Password" : "New password (leave blank to keep)"}
        error={errors.password?.message}
      >
        <Input
          type="password"
          autoComplete="new-password"
          data-testid="user-password"
          {...register("password")}
        />
      </Field>
      <Field label="Role" error={errors.role?.message}>
        <Select data-testid="user-role" {...register("role")}>
          {roles.map((r) => (
            <option key={r} value={r}>
              {r.replace("_", " ")}
            </option>
          ))}
        </Select>
      </Field>
      {!isNew && (
        <div className="divide-y divide-slate-200 rounded-xl border border-slate-200">
          <UserSettingSwitch
            title="Active user"
            description="Allow this user to sign in to the admin panel."
            icon={UserCheck}
            input={register("isActive")}
          />
          {canManageTwoFactor && (
            <UserSettingSwitch
              title="Two-factor authentication"
              description="Turn off to allow password-only sign-in."
              icon={ShieldCheck}
              input={register("twoFactorEnabled")}
            />
          )}
        </div>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" data-testid="user-save" disabled={save.isPending}>
          {save.isPending ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}
