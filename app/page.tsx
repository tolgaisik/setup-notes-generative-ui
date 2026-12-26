"use client";

import { useState } from "react";
import { Composer } from "@/components/Composer";
import { GeneratedInterfaceFrame } from "@/components/GeneratedInterfaceFrame";
import { Header } from "@/components/Header";
import { NotesSidebar } from "@/components/NotesSidebar";
import { useGenerativeUI } from "@/hooks/useGenerativeUI";

export default function Home() {
  const [composerHeight, setComposerHeight] = useState(0);
  const {
    composerValue,
    setComposerValue,
    isDocked,
    setIsDocked,
    isLoading,
    models,
    selectedModel,
    modelError,
    generationError,
    generations,
    submit,
    submitAgentEvent,
    cancel,
    startOver,
    selectModel,
  } = useGenerativeUI();

  function handleComposerChange(value: string) {
    setComposerValue(value);
    if (value.trim().length > 0) {
      setIsDocked(true);
    }
  }

  return (
    <div
      className={`relative isolate min-h-dvh bg-[radial-gradient(ellipse_at_50%_0%,color-mix(in_srgb,var(--accent)_5%,transparent),transparent_48%),var(--background)] ${
        isDocked ? "" : "grid place-items-center"
      }`}
    >
      <div
        className={`pointer-events-none fixed inset-0 -z-10 transition-opacity duration-[350ms] ${
          isLoading ? "opacity-100" : "opacity-0"
        }`}
        aria-hidden="true"
      >
        <div className="absolute top-[18%] left-1/2 aspect-square w-[min(72vw,760px)] -translate-x-1/2 animate-pulse rounded-full bg-[conic-gradient(from_25deg,#e5e7eb,#ffffff,#9ca3af,#f3f4f6,#e5e7eb)] opacity-40 blur-[100px]" />
      </div>

      {isDocked && generations.length > 0 && (
        <GeneratedInterfaceFrame
          generations={generations}
          composerHeight={composerHeight}
          isLoading={isLoading}
          onSubmitAgentEvent={submitAgentEvent}
        />
      )}

      <Header
        onStartOver={startOver}
        showStartOver={generations.length > 0}
      />

      <NotesSidebar />

      <Composer
        value={composerValue}
        onChange={handleComposerChange}
        onSubmit={() => submit(composerValue)}
        isLoading={isLoading}
        onCancel={cancel}
        models={models}
        selectedModel={selectedModel}
        onModelChange={selectModel}
        modelError={modelError}
        generationError={generationError}
        isDocked={isDocked}
        onHeightChange={setComposerHeight}
      />

      <span className="sr-only" role="status" aria-live="polite">
        {isLoading ? "Generating interface" : ""}
      </span>
    </div>
  );
}
