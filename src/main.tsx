import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { applyMotionTokens } from "./lib/motion";
import "./styles/globals.css";

// Publish the shared timings before the first frame so no transition ever
// starts from an unresolved custom property.
applyMotionTokens();

const container = document.getElementById("root");

if (!container) throw new Error("Root element not found");

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
