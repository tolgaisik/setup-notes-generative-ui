"use client";

import { useEffect, useRef } from "react";
import { modelKey, type ProviderModel } from "@/lib/types";

type ComposerProps = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isLoading: boolean;
  onCancel: () => void;
  models: ProviderModel[];
  selectedModel: ProviderModel | null;
  onModelChange: (value: string) => void;
  modelError: string;
  generationError: string;
  isDocked: boolean;
  onHeightChange: (height: number) => void;
};

export function Composer({
  value,
  onChange,
  onSubmit,
  isLoading,
  onCancel,
  models,
  selectedModel,
  onModelChange,
  modelError,
  generationError,
  isDocked,
  onHeightChange,
}: ComposerProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const onHeightChangeRef = useRef(onHeightChange);

  useEffect(() => {
    onHeightChangeRef.current = onHeightChange;
  }, [onHeightChange]);

  useEffect(() => {
    if (value === "" && inputRef.current) {
      inputRef.current.style.height = "42px";
    }
  }, [value]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) {
      return;
    }
    const observer = new ResizeObserver(() => {
      onHeightChangeRef.current(wrap.getBoundingClientRect().height);
    });
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  function handleChange(nextValue: string) {
    onChange(nextValue);
    const input = inputRef.current;
    if (input) {
      input.style.height = "auto";
      input.style.height = `${Math.min(input.scrollHeight, 150)}px`;
    }
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <div
      ref={wrapRef}
      className={`w-full max-w-[820px] ${
        isDocked ? "fixed right-0 bottom-4 left-0 z-[6] mx-auto" : ""
      }`}
    >
      <form
        className={`flex w-full rounded-3xl border border-border/85 bg-surface/90 px-5 pt-[18px] pb-[14px] shadow-[0_22px_64px_rgba(0,0,0,0.08),0_2px_8px_rgba(0,0,0,0.04)] backdrop-blur-[24px] transition-[border-color,box-shadow,border-radius] duration-200 focus-within:border-accent/35 focus-within:shadow-[0_24px_70px_rgba(0,0,0,0.11),0_2px_8px_rgba(0,0,0,0.04)] max-[640px]:gap-3 max-[640px]:rounded-[20px] max-[640px]:px-[15px] max-[640px]:pt-[15px] max-[640px]:pb-3 ${
          isLoading ? "composer-loading" : ""
        } ${
          isDocked ? "flex-row items-end gap-3" : "flex-col gap-4"
        }`}
        onSubmit={handleSubmit}
        aria-label="Generate an interface"
      >
        <label className="sr-only" htmlFor="interface-prompt">
          Describe the interface to generate
        </label>
        <textarea
          id="interface-prompt"
          ref={inputRef}
          className={`max-h-[150px] min-h-[42px] resize-none overflow-y-auto border-0 bg-transparent px-0.5 py-[9px] text-base leading-6 text-foreground placeholder:text-muted focus:outline-none disabled:opacity-60 ${
            isDocked ? "min-w-0 flex-1" : "w-full"
          }`}
          placeholder="Describe an interface..."
          rows={1}
          value={value}
          onChange={(event) => handleChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          disabled={isLoading}
        />
        <div
          className={`flex items-center gap-3 ${
            isDocked ? "justify-end" : "justify-between"
          }`}
        >
          {!isDocked && (
            <div className="min-w-0">
              <label className="sr-only" htmlFor="model-select">
                Model
              </label>
              <select
                id="model-select"
                className="max-w-[min(56vw,280px)] rounded-[10px] border border-border bg-surface-soft py-2 pr-8 pl-[11px] text-[13px] text-foreground disabled:text-muted disabled:opacity-75"
                value={selectedModel ? modelKey(selectedModel) : ""}
                onChange={(event) => onModelChange(event.target.value)}
                disabled={models.length === 0 || isLoading}
                aria-describedby={modelError ? "model-error" : undefined}
              >
                {!selectedModel && (
                  <option value="" disabled>
                    Select a model
                  </option>
                )}
                <optgroup label="OpenAI">
                  {models.map((model) => (
                    <option key={modelKey(model)} value={modelKey(model)}>
                      {model.id}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          )}
          <button
            className={`relative grid h-[42px] w-[42px] shrink-0 place-items-center bg-accent text-accent-foreground transition-[background,transform,opacity] duration-150 hover:-translate-y-px hover:bg-accent-hover active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-45 ${
              isLoading ? "rounded-full" : "rounded-[14px]"
            }`}
            type={isLoading ? "button" : "submit"}
            onClick={isLoading ? onCancel : undefined}
            aria-label={isLoading ? "Cancel generation" : "Generate interface"}
            title={isLoading ? "Cancel generation" : "Generate interface"}
            disabled={!isLoading && (!value.trim() || !selectedModel)}
          >
            {isLoading && (
              <span
                className="pointer-events-none absolute -inset-[5px] animate-spin rounded-full border-2 border-accent/25 border-t-accent"
                aria-hidden="true"
              />
            )}
            {isLoading ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
              >
                <path
                  d="M8 8h8v8H8z"
                  fill="currentColor"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                className="h-5 w-5"
              >
                <path
                  d="M12 19V5m0 0 6 6m-6-6-6 6"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        </div>
      </form>
      {modelError && (
        <p
          className="mx-auto mt-2.5 w-full max-w-[780px] rounded-xl border border-border bg-surface-soft px-3.5 py-2.5 text-[13px] leading-[1.45] text-foreground"
          id="model-error"
          role="alert"
        >
          {modelError}
        </p>
      )}
      {generationError && (
        <p
          className="mx-auto my-64 mt-2.5 w-full max-w-[780px] rounded-xl border border-border bg-surface-soft px-3.5 py-2.5 text-[13px] leading-[1.45] text-foreground"
          role="alert"
        >
          {generationError}
        </p>
      )}
    </div>
  );
}
