import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserStudioTransport } from "@/api/browser-studio-transport";
import { setStudioTransport } from "@/api/client";
import { migrateLegacyStorage, STORAGE_PREFIX } from "@/domain/storage";
import { initAppearance } from "@/stores/appearance-store";
import "@/styles/index.css";
import { App } from "./App";

migrateLegacyStorage();
initAppearance();

try {
  const key = `${STORAGE_PREFIX}browserSound`;
  if (window.localStorage.getItem(key) === null) {
    window.localStorage.setItem(key, "1");
  }
} catch {
  // Ignore storage restrictions.
}

setStudioTransport(createBrowserStudioTransport());

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
