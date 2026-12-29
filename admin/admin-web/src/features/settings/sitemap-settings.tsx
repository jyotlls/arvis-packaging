import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";

export interface SitemapVisibility {
  hiddenUrls: string[];
}

interface SitemapGroup {
  file: string;
  url: string;
  urls: string[];
}

const websiteOrigin = (import.meta.env.VITE_WEBSITE_URL
  || (import.meta.env.DEV ? "http://localhost:3000" : window.location.origin)).replace(/\/+$/, "");
const pageSize = 25;

export function SitemapSettings({ value, onChange }: {
  value: SitemapVisibility;
  onChange: (value: SitemapVisibility) => void;
}) {
  const [file, setFile] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const inventory = useQuery({
    queryKey: ["sitemap-inventory", websiteOrigin],
    queryFn: async ({ signal }): Promise<SitemapGroup[]> => {
      const response = await fetch(`${websiteOrigin}/api/sitemap-inventory`, { signal });
      if (!response.ok) throw new Error("Could not load sitemap URLs from the public website.");
      return response.json();
    },
  });

  if (inventory.isLoading) return <p role="status" className="text-sm text-slate-500">Loading sitemap URLs…</p>;
  if (inventory.isError) return (
    <div className="flex items-center gap-3">
      <p role="alert" className="text-sm text-red-600">Could not load sitemap URLs from the public website.</p>
      <Button type="button" variant="secondary" onClick={() => void inventory.refetch()}>Retry</Button>
    </div>
  );
  const groups = inventory.data ?? [];
  const group = groups.find((item) => item.file === file) ?? groups[0];
  if (!group) return null;
  const hidden = new Set(value.hiddenUrls);
  const toggle = (url: string, show: boolean) => onChange({
    hiddenUrls: show ? value.hiddenUrls.filter((item) => item !== url) : [...hidden, url],
  });
  const matching = group.urls.filter((url) => url.toLowerCase().includes(search.trim().toLowerCase()));
  const lastPage = Math.max(0, Math.ceil(matching.length / pageSize) - 1);
  const currentPage = Math.min(page, lastPage);

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        Choose which URLs to include in the XML sitemaps. The pages remain accessible at their URLs.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Sitemap">
          <Select value={group.file} onChange={(event) => { setFile(event.target.value); setPage(0); }}>
            {groups.map((item) => <option key={item.file} value={item.file}>{item.file} ({item.urls.length})</option>)}
          </Select>
        </Field>
        <Field label="Search URLs">
          <Input type="search" value={search} onChange={(event) => { setSearch(event.target.value); setPage(0); }} />
        </Field>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" checked={!hidden.has(group.url)} onChange={(event) => toggle(group.url, event.target.checked)} />
          Include this sitemap in the index
        </label>
        <a className="text-sm text-brand-700 underline" href={`${websiteOrigin}/${group.file}`} target="_blank" rel="noreferrer">View XML</a>
      </div>
      <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
        {matching.slice(currentPage * pageSize, (currentPage + 1) * pageSize).map((url) => (
          <li key={url}>
            <label className="flex cursor-pointer items-start gap-3 p-3 text-sm">
              <input className="mt-1" type="checkbox" checked={!hidden.has(url)} onChange={(event) => toggle(url, event.target.checked)} />
              <span className="min-w-0 flex-1 break-all">{url}</span>
              <span className="text-xs text-slate-500">{hidden.has(url) ? "Hidden" : "Shown"}</span>
            </label>
          </li>
        ))}
        {matching.length === 0 && <li className="p-3 text-sm text-slate-500">No matching URLs.</li>}
      </ul>
      <div className="flex items-center gap-3">
        <Button type="button" variant="secondary" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Previous</Button>
        <span className="text-sm text-slate-500">Page {currentPage + 1} of {lastPage + 1}</span>
        <Button type="button" variant="secondary" disabled={currentPage === lastPage} onClick={() => setPage(currentPage + 1)}>Next</Button>
      </div>
    </div>
  );
}
