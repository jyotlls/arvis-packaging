import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { GridSkeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { mediaPath, mediaSrc } from "@/lib/media";
import { IMAGE_TYPES, uploadFile } from "@/lib/upload";
import type { Media } from "@/types/api";

interface MediaPickerProps {
  open: boolean;
  onClose: () => void;
  onPick: (url: string, alt: string) => void;
  folder?: "products";
  onUploading?: (uploading: boolean) => void;
}

/**
 * Choose an image: upload a new one from your computer (inserted straight away, with the alt text typed
 * above the button), or pick one that is already in the media library.
 */
export function MediaPicker({ open, onClose, onPick, folder, onUploading }: MediaPickerProps) {
  const [page, setPage] = useState(1);
  const [alt, setAlt] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["media", "picker", page],
    queryFn: () => api.list<Media>(`/admin/media?page=${page}&limit=12`),
    enabled: open,
  });
  const images =
    data?.items.filter((m) => m.mimeType.startsWith("image/")) ?? [];

  const finish = (url: string, text: string) => {
    onPick(url, text);
    setAlt("");
    onClose();
  };

  const upload = useMutation({
    mutationFn: (file: File) => uploadFile(file, folder),
    onMutate: () => onUploading?.(true),
    onSettled: () => onUploading?.(false),
    onSuccess: (media) => {
      void queryClient.invalidateQueries({ queryKey: ["media"] });
      toast.success("Image uploaded");
      finish(mediaPath(media), alt.trim() || media.alt || media.filename);
    },
    onError: (err) => toast.error(err.message),
  });

  const onBrowse = (files: FileList | null) => {
    const file = files?.[0];
    if (input.current) input.current.value = "";
    if (!file) return;
    if (
      !file.type.startsWith("image/") &&
      !/\.(jpe?g|png|webp|avif|svg)$/i.test(file.name)
    )
      return void toast.error(
        "Please choose an image file (JPG, PNG, WebP, AVIF or SVG)",
      );
    upload.mutate(file);
  };

  return (
    <Modal open={open} onClose={onClose} title="Insert an image" wide>
      <div className="mb-4 flex flex-col gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 sm:flex-row sm:items-center">
        <input
          ref={input}
          type="file"
          accept={IMAGE_TYPES}
          hidden
          onChange={(e) => onBrowse(e.target.files)}
        />
        <Input
          value={alt}
          onChange={(e) => setAlt(e.target.value)}
          placeholder="Image description (alt text, recommended for SEO)"
          maxLength={200}
          className="flex-1"
        />
        <Button
          type="button"
          onClick={() => input.current?.click()}
          disabled={upload.isPending}
        >
          <Upload className="h-4 w-4" />{" "}
          {upload.isPending ? "Uploading…" : "Browse & upload"}
        </Button>
      </div>

      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">
        Or choose from the media library
      </p>
      {isLoading ? (
        <GridSkeleton items={8} />
      ) : images.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">
          No images in the library yet. Use “Browse &amp; upload” above.
        </p>
      ) : (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {images.map((m) => (
            <li key={m.id}>
              <button
                type="button"
                onClick={() =>
                  finish(mediaPath(m), alt.trim() || (m.alt ?? m.filename))
                }
                className="block w-full overflow-hidden rounded-lg border border-slate-200 hover:border-brand-500"
              >
                <img
                  src={mediaSrc(mediaPath(m))}
                  alt={m.alt ?? m.filename}
                  className="aspect-square w-full object-cover"
                />
                <span className="block truncate px-2 py-1 text-left text-xs text-slate-600">
                  {m.filename}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {data && <Pagination meta={data.meta} onPage={setPage} />}
    </Modal>
  );
}
