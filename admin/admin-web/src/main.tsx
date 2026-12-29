/* eslint-disable react-refresh/only-export-components */
import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { ApiError } from "@/lib/api";
import { mediaSrc } from "@/lib/media";
import { usePublicCompany } from "@/lib/public-company";
import App from "./App";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Don't retry client errors (401/403/404); retry transient failures once.
      retry: (count, err) =>
        !(err instanceof ApiError && err.status < 500) && count < 1,
    },
  },
});

function AdminFavicon() {
  const favicon = usePublicCompany()?.favicon;
  useEffect(() => {
    document.getElementById("admin-favicon")?.setAttribute("href", mediaSrc(favicon) || "/favicon.svg");
  }, [favicon]);
  return null;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AdminFavicon />
      <App />
      {/* Bottom-right: the top-right corner is where every editor's Save button sits. */}
      <Toaster richColors position="bottom-right" />
    </QueryClientProvider>
  </StrictMode>,
);
