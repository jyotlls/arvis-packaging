import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { IMAGE_TYPES, isSupportedImage } from "@/lib/upload";

export function ProductImageDropZone({
  label,
  onSelect,
  disabled = false,
}: {
  label: string;
  onSelect: (files: File[]) => void;
  disabled?: boolean;
}) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  function addImages(files: FileList) {
    const selected = Array.from(files);
    const images = selected.filter(isSupportedImage);
    if (images.length !== selected.length) {
      toast.error("Choose JPG, PNG, WebP, AVIF, or SVG images.");
    }
    if (images.length) onSelect(images);
  }

  return (
    <div
      className="rounded-xl border border-brand-100 bg-brand-50 p-4 sm:p-5"
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = disabled ? "none" : "copy";
        setIsDragging(!disabled);
      }}
      onDragLeave={(event) => {
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
        setIsDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setIsDragging(false);
        if (!disabled) addImages(event.dataTransfer.files);
      }}
    >
      <h3 className="text-base font-semibold text-slate-900">{label}</h3>
      <input
        ref={fileInput}
        type="file"
        accept={IMAGE_TYPES}
        multiple
        hidden
        disabled={disabled}
        onChange={(event) => {
          if (event.currentTarget.files) addImages(event.currentTarget.files);
          event.currentTarget.value = "";
        }}
      />
      <button
        type="button"
        disabled={disabled}
        aria-label={"Choose images for " + label}
        className={`mt-3 flex min-h-40 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-600 ${
          isDragging && !disabled
            ? "border-brand-600 bg-brand-100"
            : "border-brand-500 bg-white hover:bg-brand-100"
        }`}
        onClick={() => fileInput.current?.click()}
      >
        <span className="pointer-events-none grid size-10 place-items-center rounded-full bg-brand-100 text-brand-700">
          <Upload className="size-5" aria-hidden="true" />
        </span>
        <span className="pointer-events-none text-sm font-semibold text-slate-900">
          {isDragging && !disabled ? "Drop images here" : "Drag and drop images here"}
        </span>
        <span className="pointer-events-none text-sm font-medium text-brand-700 underline underline-offset-2">
          Browse files
        </span>
        <span className="pointer-events-none text-xs text-slate-600">
          JPG, PNG, WebP, AVIF, or SVG up to 10 MB each
        </span>
      </button>
    </div>
  );
}
