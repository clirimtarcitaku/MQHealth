import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "./api/queryClient";
import App from "./App";

import "./index.css";
import "./shared/styles/responsive.css";
import "./shared/styles/kpi.css";
import "./shared/styles/theme-toggle.css";
import "./shared/store/themeStore";

createRoot(document.getElementById("root")!).render(
    <QueryClientProvider client={queryClient}>
        <BrowserRouter>
            <App />
        </BrowserRouter>
    </QueryClientProvider>
);