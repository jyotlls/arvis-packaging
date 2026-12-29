import type { ComponentProps } from "react";
import { Pencil, Trash2, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";
import { Button } from "./button";

type RecordActionButtonProps = Omit<ComponentProps<typeof Button>, "variant"> & {
  action: "edit" | "delete" | "remove";
  icon?: LucideIcon;
};

export function RecordActionButton({
  action,
  icon,
  className,
  children,
  ...props
}: RecordActionButtonProps) {
  const Icon = icon ?? (action === "edit" ? Pencil : Trash2);
  const label = { edit: "Edit", delete: "Delete", remove: "Remove" }[action];

  return (
    <Button
      variant="secondary"
      className={cn(
        "min-h-9 gap-1.5 whitespace-nowrap rounded-lg px-3 font-semibold shadow-none enabled:cursor-pointer",
        action === "edit"
          ? "border-brand-100 bg-brand-50 text-brand-700 hover:border-brand-500 hover:bg-brand-100 active:bg-brand-100"
          : "border-red-200 bg-red-50 text-red-700 hover:border-red-400 hover:bg-red-100 active:bg-red-100",
        className,
      )}
      {...props}
    >
      <Icon className="size-4 shrink-0" aria-hidden="true" />
      {children ?? label}
    </Button>
  );
}
