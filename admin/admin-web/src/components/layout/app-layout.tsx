import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigation } from "react-router";
import { Menu, Search } from "lucide-react";
import { CommandPalette } from "./command-palette";
import { Sidebar } from "./sidebar";

export function AppLayout() {
  const [open, setOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const location = useLocation();
  const navigating = useNavigation().state === "loading";
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        e.key.toLowerCase() === "k"
      ) {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex h-full">
      <a
        href="#main"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          main.current?.focus();
          main.current?.scrollIntoView();
        }}
      >
        Skip to content
      </a>
      <Sidebar
        open={open}
        onClose={() => setOpen(false)}
        onSearch={() => {
          setOpen(false);
          setPaletteOpen(true);
        }}
      />
      {open && (
        <div
          className="fixed inset-0 z-20 bg-slate-900/30 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Slow screen code (first visit): a thin bar shows something is on its way while the old screen stays. */}
        {navigating && (
          <div
            aria-hidden="true"
            className="nav-progress absolute inset-x-0 top-0 z-20 h-0.5 bg-brand-500"
          />
        )}
        <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <button
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="-m-2 rounded-md p-2 text-slate-700 hover:bg-slate-100"
          >
            <Menu className="h-5 w-5" />
          </button>
          <button
            onClick={() => setPaletteOpen(true)}
            aria-label="Search"
            className="-m-2 rounded-md p-2 text-slate-700 hover:bg-slate-100"
          >
            <Search className="h-5 w-5" />
          </button>
        </header>
        <main
          id="main"
          ref={main}
          tabIndex={-1}
          className="flex-1 overflow-y-auto p-4 focus:outline-none sm:p-8"
        >
          {/* Keyed by path so each screen fades in. */}
          <div key={location.pathname} className="route-in">
            <Outlet />
          </div>
        </main>
      </div>
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />
    </div>
  );
}
