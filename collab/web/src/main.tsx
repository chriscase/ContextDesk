import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.js";
import "./styles/tokens.css";
import "./styles/shell.css";
import "./styles/login.css";
import "./styles/cases.css";
import "./styles/triage-workspace.css";
import "./styles/log-workbench.css";
import "./styles/workstreams.css";
import "./styles/catalog.css";
import "./styles/export.css";
import "./styles/experiment-lab.css";
import "./styles/administration.css";
import "./styles/admin-people.css";
import "./styles/self-profile.css";
import "./styles/polish.css";
import "./styles/investigation-first.css";
import "./styles/investigation-strategy-shared.css";
import "./styles/operations.css";
import "./styles/keystone.css";
import "./styles/beacon.css";
import "./styles/collection-discovery.css";
import "./styles/label-search.css";
import "./styles/incident.css";

const root = document.getElementById("root");
if (!root) {
  throw new Error("missing #root");
}
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
