import { isRecord } from "@/lib/types";

export type ParentToFrameMessage =
  | { kind: "generative-ui-append"; html: string }
  | { kind: "generative-ui-clearance"; bottom: number };

export type FrameToParentMessage =
  | { kind: "generative-ui-ready" }
  | { kind: "generative-ui-event"; event: unknown };

export function isFrameToParentMessage(
  value: unknown,
): value is FrameToParentMessage {
  return isRecord(value) && typeof value.kind === "string";
}
