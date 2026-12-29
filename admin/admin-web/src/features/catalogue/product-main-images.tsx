/* eslint-disable react-refresh/only-export-components */
import { useEffect, useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { RecordActionButton } from "@/components/ui/record-action-button";
import { mediaPath, mediaSrc } from "@/lib/media";
import { IMAGE_TYPES, uploadFile } from "@/lib/upload";
import { ProductImageDropZone } from "./product-image-drop-zone";

type MainImage = { id: string; url?: string; file?: File };
export function useMainProductImages(product?: {
  coverImage: string;
  mainImages?: string[];
}) {
  const maxImages = product ? 30 : 200;
  const [initial] = useState<MainImage[]>(() =>
    [...new Set([product?.coverImage, ...(product?.mainImages ?? [])])]
      .filter((url): url is string => Boolean(url))
      .map((url, index) => ({ id: String(index), url })),
  );
  const [images, setImages] = useState(initial);
  const uploaded = useRef(new WeakMap<File, string>());

  return {
    images,
    dirty: images !== initial,
    add(files: File[]) {
      if (!files.length) return;
      if (images.length + files.length > maxImages) {
        toast.error(product
          ? `Choose up to ${maxImages} main product images`
          : `Choose up to ${maxImages} images per batch`);
        return;
      }
      setImages([
        ...images,
        ...files.map((file) => ({ id: crypto.randomUUID(), file })),
      ]);
    },
    remove(id: string) {
      setImages(images.filter((image) => image.id !== id));
    },
    replace(id: string, file: File) {
      setImages(
        images.map((image) => (image.id === id ? { id, file } : image)),
      );
    },
    async save(onProgress?: (completed: number) => void) {
      if (!images.length)
        throw new Error("Choose at least one main product image");
      const urls: string[] = [];
      for (const image of images) {
        if (image.file) {
          const existingUrl = uploaded.current.get(image.file);
          const url =
            existingUrl ?? mediaPath(await uploadFile(image.file, "products"));
          uploaded.current.set(image.file, url);
          urls.push(url);
        } else if (image.url) {
          urls.push(image.url);
        }
        onProgress?.(urls.length);
      }
      return { coverImage: urls[0], mainImages: urls };
    },
  };
}

function MainImagePreview({
  image,
  label,
}: {
  image: MainImage;
  label: string;
}) {
  const preview = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const element = preview.current;
    if (!image.file || !element) return;
    const url = URL.createObjectURL(image.file);
    element.src = url;
    return () => URL.revokeObjectURL(url);
  }, [image.file]);

  return (
    <img
      ref={preview}
      src={image.url ? mediaSrc(image.url) : undefined}
      alt={label}
      loading="lazy"
      className="aspect-square w-full rounded-md bg-slate-50 object-contain"
    />
  );
}

export function MainProductImagesField({
  value,
  disabled,
}: {
  disabled?: boolean;
  value: ReturnType<typeof useMainProductImages>;
}) {
  return (
    <section className="space-y-3">
      <ProductImageDropZone
        label="Main Product Images"
        onSelect={value.add}
        disabled={disabled}
      />
      {value.images.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {value.images.map((image, index) => {
            const label = image.file?.name ?? `Main image ${index + 1}`;
            return (
              <li
                key={image.id}
                className="min-w-0 space-y-2 rounded-md border border-slate-200 p-2"
              >
                <MainImagePreview image={image} label={label} />
                <p className="break-all text-sm">{label}</p>
                <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-2">
                  <label className="relative inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-brand-100 bg-brand-50 px-2 py-2 text-sm font-semibold text-brand-700 transition-colors hover:border-brand-500 hover:bg-brand-100 focus-within:ring-2 focus-within:ring-brand-500 focus-within:ring-offset-2">
                    <ImagePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Replace
                    <input
                      className="sr-only"
                      aria-label={`Replace ${label}`}
                      type="file"
                      accept={IMAGE_TYPES}
                      onChange={(event) => {
                        const file = event.currentTarget.files?.[0];
                        if (file) value.replace(image.id, file);
                        event.currentTarget.value = "";
                      }}
                    />
                  </label>
                  <RecordActionButton
                    action="remove"
                    className="min-h-10"
                    aria-label={`Remove ${label}`}
                    onClick={() => value.remove(image.id)}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
