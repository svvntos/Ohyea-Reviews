import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { MotionConfig } from "motion/react";
import App from "./App.jsx";
import "./index.css";
import { registerWebMcpTools } from "./webmcp.js";

registerWebMcpTools();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {/* Follow the device's "reduce motion" setting in every animation. */}
    <MotionConfig reducedMotion="user">
      <App />
    </MotionConfig>
  </StrictMode>,
);
