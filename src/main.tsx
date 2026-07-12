import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

// Fonts bundled locally so the app works fully offline.
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/jetbrains-mono";

import "./styles/tokens.css";
import "./styles/base.css";
import { App } from "./App";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Root element #root not found in index.html");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
