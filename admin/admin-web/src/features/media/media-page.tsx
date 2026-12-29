import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, ImageIcon, Upload } from "lucide-react";
import { toast } from "sonner";
import { breadcrumbTrail } from "@/components/layout/nav-config";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { RecordActionButton } from "@/components/ui/record-action-button";
import { EmptyState } from "@/components/ui/empty-state";
import { Input, Select } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { GridSkeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api";
import { mediaPath, mediaSrc } from "@/lib/media";
import { uploadFile } from "@/lib/upload";
import type { Media } from "@/types/api";

const ACCEPT =
  "image/jpeg,image/png,image/webp,image/avif,image/svg+xml,.jpg,.jpeg,.png,.webp,.avif,.svg,application/pdf";
const MAX_BYTES = 10 * 1024 * 1024;
const pageSizes = [50, 100, 200, 300, 400, 500, 1000];
const maxPageSize = pageSizes[pageSizes.length - 1];

interface UntrackedMedia {
  key: string;
  filename: string;
  url: string;
  isImage: boolean;
}

export function MediaPage() {
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(pageSizes[0]);
  const [customSize, setCustomSize] = useState(false);
  const [sizeInput, setSizeInput] = useState(String(pageSizes[0]));
  const [untracked, setUntracked] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ["media", { untracked, page, pageSize }],
    queryFn: () => api.list<Media | UntrackedMedia>(
      `/admin/media${untracked ? "/untracked" : ""}?page=${page}&limit=${pageSize}`,
    ),
  });

  const applyPageSize = (size: number) => {
    setPageSize(size);
    setSizeInput(String(size));
    setPage(1);
  };

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ["media"] });
    void queryClient.invalidateQueries({ queryKey: ["stats", "media"] });
  };

  const upload = useMutation({
    mutationFn: (file: File) => uploadFile(file),
    onSuccess: () => {
      toast.success("File uploaded");
      refresh();
    },
    onError: (err) => toast.error(err.message),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/media/${id}`),
    onSuccess: () => {
      toast.success("File deleted");
      if (page > 1 && data?.items.length === 1) setPage(page - 1);
      refresh();
    },
    onError: (err) => toast.error(err.message),
  });

  const onPick = (files: FileList | null) => {
    const file = files?.[0];
    if (input.current) input.current.value = "";
    if (!file) return;
    if (file.size > MAX_BYTES)
      return void toast.error("Max file size is 10 MB");
    upload.mutate(file);
  };

  return (
    <>
      <PageHeader
        title="Media"
        breadcrumbs={breadcrumbTrail("/media", "Media library")}
        description="Images and documents used across the website."
        actions={
          <>
            <input
              ref={input}
              type="file"
              accept={ACCEPT}
              hidden
              onChange={(e) => onPick(e.target.files)}
            />
            <Button
              onClick={() => input.current?.click()}
              data-testid="media-upload"
              disabled={upload.isPending}
            >
              <Upload className="h-4 w-4" />{" "}
              {upload.isPending ? "Uploading…" : "Upload"}
            </Button>
          </>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Media view">
        <Button
          variant={untracked ? "secondary" : "primary"}
          aria-pressed={!untracked}
          onClick={() => { setUntracked(false); setPage(1); }}
        >
          Media library
        </Button>
        <Button
          variant={untracked ? "primary" : "secondary"}
          aria-pressed={untracked}
          onClick={() => { setUntracked(true); setPage(1); }}
        >
          Untracked files
        </Button>
      </div>
      {untracked && (
        <p className="mb-4 text-sm text-slate-600">
          Files in the uploads folder with no Media Library record or saved content reference.
        </p>
      )}

      <form
        className="mb-4 flex flex-wrap items-center gap-2 text-sm"
        onSubmit={(event) => {
          event.preventDefault();
          const size = Number(sizeInput);
          if (customSize && Number.isInteger(size) && size >= 1 && size <= maxPageSize) {
            applyPageSize(size);
          }
        }}
      >
        <label htmlFor="media-page-size">Rows per page</label>
        <Select
          id="media-page-size"
          className="w-28"
          value={customSize ? "custom" : pageSize}
          onChange={(event) => {
            const value = event.target.value;
            setCustomSize(value === "custom");
            if (value !== "custom") applyPageSize(Number(value));
          }}
        >
          {pageSizes.map((size) => <option key={size} value={size}>{size}</option>)}
          <option value="custom">Custom</option>
        </Select>
        {customSize && (
          <>
            <Input
              aria-label="Custom rows per page"
              className="w-28"
              type="number"
              min={1}
              max={maxPageSize}
              step={1}
              required
              value={sizeInput}
              onChange={(event) => setSizeInput(event.target.value)}
            />
            <Button type="submit" variant="secondary">Apply</Button>
          </>
        )}
      </form>

      {isLoading ? (
        <GridSkeleton />
      ) : error ? (
        <p className="text-sm text-red-600">{error.message}</p>
      ) : data?.items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white">
          <EmptyState
            icon={ImageIcon}
            title={untracked ? "No untracked files found" : "Your library is empty"}
            action={untracked ? undefined : {
              label: "Choose a file to upload",
              onClick: () => input.current?.click(),
            }}
          >
            {untracked ? "All scanned files have a database record or reference." : "No files yet. Upload your first image."}
          </EmptyState>
        </div>
      ) : (
        <div className="overflow-hidden card">
          <ul className="grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6" data-testid="media-grid">
            {data?.items.map((m) => {
              const diskOnly = "isImage" in m;
              return (
              <li
                key={m.key}
                data-testid={diskOnly ? undefined : `media-item-${m.id}`}
                className={`overflow-hidden rounded-lg border ${diskOnly ? "border-amber-300 bg-amber-50" : "border-slate-200"}`}
              >
                <div className="flex aspect-square items-center justify-center bg-slate-100">
                  {(diskOnly ? m.isImage : m.mimeType.startsWith("image/")) ? (
                    <img
                      src={diskOnly ? m.url : mediaSrc(mediaPath(m))}
                      alt={diskOnly ? m.filename : m.alt ?? m.filename}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <FileText className="h-10 w-10 text-slate-400" />
                  )}
                </div>
                <p
                  className="truncate px-2 py-1.5 text-xs text-slate-600"
                  title={m.filename}
                >
                  {m.filename}
                </p>
                {diskOnly ? (
                  <div className="space-y-1 px-2 pb-2 text-xs text-amber-900">
                    <span className="font-semibold">Untracked</span>
                    <p className="break-all">{m.key}</p>
                  </div>
                ) : (
                  <RecordActionButton
                    action="delete"
                    className="mx-2 mb-2"
                    data-testid={`media-delete-${m.id}`}
                    onClick={() =>
                      confirm(`Delete ${m.filename}?`) && remove.mutate(m.id)
                    }
                    aria-label={`Delete ${m.filename}`}
                  />
                )}
              </li>
              );
            })}
          </ul>
          {data && <Pagination meta={data.meta} onPage={setPage} testId="media-pagination" numbered showSinglePage />}
        </div>
      )}
    </>
  );
}
