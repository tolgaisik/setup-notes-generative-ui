"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { parseAgentEvent, type AgentEvent } from "@/lib/generative-ui";
import { isFrameToParentMessage } from "@/lib/protocol";
import { createSandboxedDocument } from "@/lib/sandbox";
import type { Generation } from "@/lib/types";

const COMPOSER_BOTTOM_GAP = 32;

type GeneratedInterfaceFrameProps = {
  generations: Generation[];
  composerHeight: number;
  isLoading: boolean;
  onSubmitAgentEvent: (event: AgentEvent) => void;
};

export function GeneratedInterfaceFrame({
  generations,
  composerHeight,
  isLoading,
  onSubmitAgentEvent,
}: GeneratedInterfaceFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isFrameReady, setIsFrameReady] = useState(false);
  const deliveredCountRef = useRef(1);

  const sendClearance = useCallback(() => {
    iframeRef.current?.contentWindow?.postMessage(
      { kind: "generative-ui-clearance", bottom: composerHeight + COMPOSER_BOTTOM_GAP },
      "*",
    );
  }, [composerHeight]);

  useEffect(() => {
    sendClearance();
  }, [sendClearance]);

  useEffect(() => {
    function handleFrameMessage(message: MessageEvent<unknown>) {
      if (!isFrameToParentMessage(message.data)) {
        return;
      }
      const frame = iframeRef.current;
      if (!frame?.contentWindow || message.source !== frame.contentWindow) {
        return;
      }

      if (message.data.kind === "generative-ui-ready") {
        setIsFrameReady(true);
        return;
      }
      if (message.data.kind !== "generative-ui-event") {
        return;
      }
      const agentEvent = parseAgentEvent(message.data.event);
      if (agentEvent) {
        onSubmitAgentEvent(agentEvent);
      }
    }

    window.addEventListener("message", handleFrameMessage);
    return () => {
      window.removeEventListener("message", handleFrameMessage);
    };
  }, [onSubmitAgentEvent]);

  useEffect(() => {
    if (!isFrameReady) {
      return;
    }
    const frame = iframeRef.current;
    if (!frame?.contentWindow) {
      return;
    }
    for (let index = deliveredCountRef.current; index < generations.length; index++) {
      frame.contentWindow.postMessage(
        { kind: "generative-ui-append", html: generations[index].html },
        "*",
      );
    }
    deliveredCountRef.current = generations.length;
  }, [generations, isFrameReady]);

  return (
    <iframe
      id="generated-ui"
      ref={iframeRef}
      className="z-[1] block h-dvh w-full border-0 bg-transparent"
      title="Generated interactive interface"
      sandbox="allow-forms allow-scripts allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="no-referrer"
      aria-busy={isLoading}
      onLoad={sendClearance}
      srcDoc={createSandboxedDocument(generations[0]?.html ?? "")}
    />
  );
}
