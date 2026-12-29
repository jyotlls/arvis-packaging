import { useRef, useState } from "react";
import { ImageIcon, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { MediaPicker } from "@/features/media/media-picker";
import { mediaPath, mediaSrc } from "@/lib/media";
import { IMAGE_TYPES, uploadFile } from "@/lib/upload";
import { Button } from "./button";
import { Input } from "./field";

interface ImageFieldProps {
  label: string;
  value: string | undefined | null;
  onChange: (url: string) => void;
  onAlt?: (alt: string) => void;
  folder?: "products";
  onUploading?: (uploading: boolean) => void;
}

/** URL input plus "Upload" (straight to storage) and "Library" (already uploaded images). */
export function ImageField({ label, value, onChange, onAlt, folder, onUploading }: ImageFieldProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const onPick = async (file: File | undefined) => {
    if (input.current) input.current.value = "";
    if (!file) return;
    setBusy(true);
    onUploading?.(true);
    try {
      const media = await uploadFile(file, folder);
      onChange(mediaPath(media));
      onAlt?.(media.alt ?? media.filename);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setBusy(false);
      onUploading?.(false);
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
          placeholder="https://… or upload / choose"
        />
        <input
          ref={input}
          type="file"
          accept={IMAGE_TYPES}
          hidden
          onChange={(e) => void onPick(e.target.files?.[0])}
        />
        <Button
          variant="secondary"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          <Upload className="h-4 w-4" /> {busy ? "Uploading…" : "Upload"}
        </Button>
        <Button variant="secondary" onClick={() => setOpen(true)}>
          <ImageIcon className="h-4 w-4" /> Library
        </Button>
        {value && (
          <Button
            variant="ghost"
            onClick={() => onChange("")}
            aria-label="Clear image"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
      {value && (
        <img
          src={mediaSrc(value)}
          alt=""
          className="mt-2 max-h-32 rounded-md border border-slate-200"
        />
      )}
      <MediaPicker
        open={open}
        folder={folder}
        onUploading={onUploading}
        onClose={() => setOpen(false)}
        onPick={(url, alt) => {
          onChange(url);
          onAlt?.(alt);
        }}
      />
    </div>
  );
}
