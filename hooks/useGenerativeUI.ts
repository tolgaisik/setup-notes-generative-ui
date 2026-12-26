"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { type AgentEvent } from "@/lib/generative-ui";
import {
  isRecord,
  modelKey,
  type Generation,
  type GenerationResponse,
  type ModelResponse,
  type ProviderModel,
} from "@/lib/types";

export function useGenerativeUI() {
  const [composerValue, setComposerValue] = useState("");
  const [isDocked, setIsDocked] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [models, setModels] = useState<ProviderModel[]>([]);
  const [selectedModel, setSelectedModel] = useState<ProviderModel | null>(null);
  const [modelError, setModelError] = useState("");
  const [generationError, setGenerationError] = useState("");
  const [generations, setGenerations] = useState<Generation[]>([]);

  const isDockedRef = useRef(false);
  const isLoadingRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const previousResponseIdRef = useRef<string | undefined>(undefined);
  const originalPromptRef = useRef("");
  const selectedModelRef = useRef<ProviderModel | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadModels() {
      try {
        const response = await fetch("/api/models", { cache: "no-store" });
        const payload: unknown = await response.json();

        if (!isRecord(payload)) {
          throw new Error("The model service returned an invalid response.");
        }
        if (!response.ok) {
          throw new Error(
            typeof payload.error === "string"
              ? payload.error
              : "Could not load models.",
          );
        }

        const modelResponse = payload as ModelResponse;
        if (
          !Array.isArray(modelResponse.models) ||
          !modelResponse.models.every(
            (model) =>
              isRecord(model) &&
              typeof model.id === "string" &&
              model.provider === "openai",
          ) ||
          !isRecord(modelResponse.defaultModel) ||
          typeof modelResponse.defaultModel.id !== "string" ||
          modelResponse.defaultModel.provider !== "openai"
        ) {
          throw new Error("The model service returned an invalid response.");
        }
        if (modelResponse.models.length === 0) {
          throw new Error("The configured provider returned no models.");
        }

        if (!cancelled) {
          setModels(modelResponse.models);
          if (
            modelResponse.models.some(
              (model) => modelKey(model) === modelKey(modelResponse.defaultModel),
            )
          ) {
            setSelectedModel(modelResponse.defaultModel);
            selectedModelRef.current = modelResponse.defaultModel;
          } else {
            setModelError(
              "The configured default model is unavailable. Choose a model to continue.",
            );
          }
        }
      } catch (error) {
        if (!cancelled) {
          setModelError(
            error instanceof Error ? error.message : "Could not load models.",
          );
        }
      }
    }

    void loadModels();
    return () => {
      cancelled = true;
    };
  }, []);

  const submitGeneration = useCallback(
    async (prompt: string, model: ProviderModel, event?: AgentEvent) => {
      if (isLoadingRef.current) {
        return;
      }

      const abortController = new AbortController();
      abortControllerRef.current = abortController;
      isLoadingRef.current = true;
      setIsLoading(true);
      setGenerationError("");

      try {
        const response = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: abortController.signal,
          body: JSON.stringify({
            prompt,
            model: model.id,
            provider: model.provider,
            ...(previousResponseIdRef.current
              ? { previousResponseId: previousResponseIdRef.current }
              : {}),
            ...(event
              ? { event }
              : {}),
          }),
        });
        const payload: unknown = await response.json();

        if (!isRecord(payload)) {
          throw new Error("The generation service returned an invalid response.");
        }
        if (!response.ok) {
          throw new Error(
            typeof payload.error === "string"
              ? payload.error
              : "Interface generation failed.",
          );
        }
        const generation = payload as GenerationResponse;
        if (
          typeof generation.html !== "string" ||
          typeof generation.responseId !== "string"
        ) {
          throw new Error("The generation service returned an invalid response.");
        }

        previousResponseIdRef.current = generation.responseId;
        setGenerations((previous) => [
          ...previous,
          {
            html: generation.html,
            responseId: generation.responseId,
          },
        ]);
        if (!event) {
          originalPromptRef.current = prompt;
          setComposerValue("");
        }
      } catch (error) {
        if (abortController.signal.aborted) {
          return;
        }
        setGenerationError(
          error instanceof Error ? error.message : "Interface generation failed.",
        );
      } finally {
        if (abortControllerRef.current === abortController) {
          abortControllerRef.current = null;
        }
        isLoadingRef.current = false;
        setIsLoading(false);
      }
    },
    [],
  );

  const submit = useCallback(
    (prompt: string) => {
      const trimmed = prompt.trim();
      const model = selectedModelRef.current;
      if (!trimmed || !model || isLoadingRef.current) {
        return;
      }
      void submitGeneration(trimmed, model);
    },
    [submitGeneration],
  );

  const submitAgentEvent = useCallback(
    (event: AgentEvent) => {
      const prompt = originalPromptRef.current;
      const model = selectedModelRef.current;
      if (prompt && model) {
        void submitGeneration(prompt, model, event);
      }
    },
    [submitGeneration],
  );

  const cancel = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  const startOver = useCallback(() => {
    abortControllerRef.current?.abort();
    previousResponseIdRef.current = undefined;
    originalPromptRef.current = "";
    setGenerations([]);
    setGenerationError("");
    setComposerValue("");
    setIsDocked(false);
  }, []);

  const selectModel = useCallback((value: string) => {
    const model = models.find((option) => modelKey(option) === value) ?? null;
    setSelectedModel(model);
    selectedModelRef.current = model;
    setModelError("");
  }, [models]);

  useEffect(() => {
    isDockedRef.current = isDocked;
  }, [isDocked]);

  return {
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
  };
}
