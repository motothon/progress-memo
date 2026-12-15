import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { getTodayLocalDate } from "@/app/localDate";
import { createRuntimeRepository } from "@/infra/runtime";
import { ProgressMemoApp } from "@/ui/ProgressMemoApp";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ProgressMemoApp createRepository={createRuntimeRepository} today={getTodayLocalDate()} />
  </StrictMode>,
);