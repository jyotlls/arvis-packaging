import { useRef, useState } from "react";
import { FileText, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { mediaPath } from "@/lib/media";
import { uploadFile } from "@/lib/upload";
import { Button } from "./button";
import { Input } from "./field";

interface FileFieldProps {
  label: string;
  value: string | undefined | null;
  onChange: (url: string) => void;
  /** Called with the uploaded file's size in KB so forms can record it. */
  onSize?: (kb: number) => void;
}

/** PDF upload (up to 100 MB). Stores the public URL of the uploaded file. */
export function FileField({ label, value, onChange, onSize }: FileFieldProps) {
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const onPick = async (file: File | undefined) => {
    if (input.current) input.current.value = "";
    if (!file) return;
    setBusy(true);
    try {
      const media = await uploadFile(file);
      onChange(mediaPath(media));
      onSize?.(Math.ceil(media.size / 1024));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <div className="flex flex-wrap gap-2">
        <Input
          className="min-w-48 flex-1"
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://… or upload a PDF"
        />
        <input
          ref={input}
          type="file"
          accept="application/pdf"
          hidden
          onChange={(e) => void onPick(e.target.files?.[0])}
        />
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          <Upload className="h-4 w-4" /> {busy ? "Uploading…" : "Upload PDF"}
        </Button>
        {value && (
          <Button
            variant="ghost"
            onClick={() => onChange("")}
            aria-label="Clear file"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
      {value && (
        <a
          href={value}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-sm text-brand-700 hover:underline"
        >
          <FileText className="h-4 w-4" /> Open file
        </a>
      )}
    </div>
  );
}
