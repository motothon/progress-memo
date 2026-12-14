import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Repository } from "@/app/repository";
import { createRuntimeRepository } from "@/infra/runtime";
import { AppShell } from "@/ui/AppShell";
import type { ScreenId } from "@/ui/screens";

function Root() {
  const [repository, setRepository] = useState<Repository | null>(null);
  const [screen, setScreen] = useState<ScreenId>("today");

  useEffect(() => {
    void createRuntimeRepository().then(setRepository);
  }, []);

  if (!repository) {
    return <p>読み込み中…</p>;
  }

  return <AppShell active={screen} onNavigate={setScreen} repository={repository} />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);