import { fileURLToPath, URL } from "node:url";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // loadEnv reads the .env files and also picks up VITE_* values that are only
  // exported in the shell, so both work:
  //   VITE_BASE_PATH=/admin/ npm run build
  //   VITE_BASE_PATH=/admin/  (written in .env)
  const env = loadEnv(mode, process.cwd(), "");
  // Public base path of the built panel.
  //   "/"       -> the panel is served at https://domain/
  //   "/admin/" -> the panel is served at https://domain/admin/
  // The React Router basename in src/App.tsx reads the same variable, otherwise
  // the router matches no route and the panel shows "Page not found".
  const base = env.VITE_BASE_PATH || "/";
  return {
    base,
    plugins: [
      react(),
      babel({ presets: [reactCompilerPreset()] }),
      tailwindcss(),
    ],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    build: {
      rolldownOptions: {
        output: {
          // Long-lived vendor chunks: they cache across deploys and keep the app entry small.
          codeSplitting: {
            groups: [
              {
                name: "vendor-react",
                test: /node_modules[/\\](react|react-dom|scheduler)[/\\]/,
              },
              {
                name: "vendor-router",
                test: /node_modules[/\\]react-router[/\\]/,
              },
              {
                name: "vendor-forms",
                test: /node_modules[/\\](zod|react-hook-form|@hookform)[/\\]/,
              },
              { name: "vendor-dnd", test: /node_modules[/\\]@dnd-kit[/\\]/ },
              {
                name: "vendor-data",
                test: /node_modules[/\\](@tanstack|sonner|tailwind-merge|clsx)[/\\]/,
              },
            ],
          },
        },
      },
    },
    server: {
      port: 5173,
      // Same-origin in dev: the refresh cookie (SameSite=Strict) works and no CORS is needed.
      proxy: {
        "/api": {
          target: "http://127.0.0.1:4000",
          changeOrigin: true,
          configure(proxy) {
            proxy.on("proxyReq", (outgoing, incoming) => {
              // The API uses this address for trusted-IP sign-in.
              outgoing.removeHeader("x-forwarded-for");
              const ip = incoming.socket.remoteAddress;
              if (ip) outgoing.setHeader("x-forwarded-for", ip);
            });
          },
        },
        // Only file paths go to the backend. The Media Library uses /media and /media/.
        "^/media/[^/?]": { target: "http://127.0.0.1:4000", changeOrigin: true },
      },
    },
  };
});
