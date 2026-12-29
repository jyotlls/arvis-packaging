import { preloadScreenFor } from "./screens";

// Loaded by index.html next to main.tsx, so this runs while the main bundle is still downloading.
preloadScreenFor(window.location.pathname);
