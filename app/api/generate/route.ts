import { createOpenAI } from "@ai-sdk/openai";
import { ToolLoopAgent } from "ai";
import sanitizeHtml from "sanitize-html";
import { SANITIZE_GENERATED_HTML } from "@/lib/config";
import {
  buildGenerationPrompt,
  GENERATIVE_UI_SYSTEM_PROMPT,
  parseAgentEvent,
  TAILWIND_LAYOUT_CLASSES,
  validateGeneratedHtml,
} from "@/lib/generative-ui";
import { getOpenAISettings } from "@/lib/openai-compatible";

const MAX_PROMPT_LENGTH = 8000;
const MAX_HTML_LENGTH = 30000;
const MAX_RESPONSE_ID_LENGTH = 200;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function sanitizeGeneratedHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: [
      "a",
      "article",
      "aside",
      "b",
      "blockquote",
      "br",
      "button",
      "caption",
      "code",
      "dd",
      "details",
      "dialog",
      "div",
      "dl",
      "dt",
      "em",
      "fieldset",
      "figcaption",
      "figure",
      "footer",
      "form",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "header",
      "hr",
      "img",
      "input",
      "label",
      "legend",
      "li",
      "main",
      "nav",
      "ol",
      "option",
      "output",
      "p",
      "section",
      "select",
      "small",
      "span",
      "strong",
      "summary",
      "table",
      "tbody",
      "td",
      "textarea",
      "tfoot",
      "th",
      "thead",
      "time",
      "tr",
      "ul",
    ],
    allowedAttributes: {
      "*": [
        "class",
        "id",
        "role",
        "title",
        "data-agent-event",
        "aria-label",
        "aria-labelledby",
        "aria-describedby",
        "aria-hidden",
        "aria-live",
        "aria-expanded",
        "aria-controls",
        "aria-pressed",
        "aria-current",
        "aria-valuenow",
      ],
      a: ["href", "rel", "target"],
      button: ["disabled", "name", "type", "value"],
      form: ["name"],
      img: ["alt", "height", "loading", "src", "width"],
      input: [
        "checked",
        "disabled",
        "max",
        "min",
        "name",
        "placeholder",
        "required",
        "type",
        "value",
      ],
      label: ["for"],
      option: ["disabled", "selected", "value"],
      select: ["disabled", "multiple", "name", "required"],
      textarea: ["disabled", "name", "placeholder", "required", "rows"],
      th: ["colspan", "scope"],
      td: ["colspan"],
    },
    allowedClasses: { "*": [...TAILWIND_LAYOUT_CLASSES] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["http", "https"] },
    allowedSchemesAppliedToAttributes: ["href", "src"],
    transformTags: {
      a: (tagName, attribs) => ({
        tagName,
        attribs: {
          ...attribs,
          target: "_blank",
          rel: "noopener noreferrer",
        },
      }),
    },
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  if (!isRecord(body)) {
    return Response.json({ error: "Request body must be an object." }, { status: 400 });
  }

  const prompt = body.prompt;
  const model = body.model;
  const provider = body.provider;
  const previousResponseId = body.previousResponseId;
  const event = body.event === undefined ? undefined : parseAgentEvent(body.event);

  if (
    typeof prompt !== "string" ||
    prompt.trim().length === 0 ||
    prompt.length > MAX_PROMPT_LENGTH
  ) {
    return Response.json(
      { error: `Prompt must contain 1 to ${MAX_PROMPT_LENGTH} characters.` },
      { status: 400 },
    );
  }
  if (
    typeof model !== "string" ||
    model.trim().length === 0 ||
    model.length > 200 ||
    /[\u0000-\u001f]/.test(model)
  ) {
    return Response.json({ error: "A valid model ID is required." }, { status: 400 });
  }
  if (provider !== "openai") {
    return Response.json(
      { error: "Provider must be openai." },
      { status: 400 },
    );
  }
  if (
    previousResponseId !== undefined &&
    (typeof previousResponseId !== "string" ||
      previousResponseId.trim().length === 0 ||
      previousResponseId.length > MAX_RESPONSE_ID_LENGTH ||
      /[\u0000-\u001f]/.test(previousResponseId))
  ) {
    return Response.json(
      { error: "A valid previous response ID is required." },
      { status: 400 },
    );
  }
  if (body.event !== undefined && !event) {
    return Response.json({ error: "The agent interaction is invalid." }, { status: 400 });
  }

  try {
    const settings = getOpenAISettings();
    const openai = createOpenAI({
      baseURL: settings.baseURL,
      apiKey: settings.apiKey,
    });
    const agent = new ToolLoopAgent({
      model: openai(model),
      instructions: GENERATIVE_UI_SYSTEM_PROMPT,
      tools: {
        web_search: openai.tools.webSearch({
          searchContentTypes: ["image", "text"],
          imageSettings: {
            maxResults: 6,
            caption: true,
          },
        }),
      },
      ...(previousResponseId
        ? { providerOptions: { openai: { previousResponseId } } }
        : {}),
      maxOutputTokens: 3000,
    });

    const result = await agent.generate({
      prompt: buildGenerationPrompt({
        prompt: prompt.trim(),
        event,
      }),
      abortSignal: request.signal,
    });

    const html = validateGeneratedHtml(result.text);
    if (html.length > MAX_HTML_LENGTH) {
      return Response.json(
        { error: "The generated interface exceeded the maximum allowed size." },
        { status: 502 },
      );
    }

    return Response.json({
      html: SANITIZE_GENERATED_HTML ? sanitizeGeneratedHtml(html) : html,
      responseId: result.finalStep.response.id,
    });
  } catch (error) {
    if (request.signal.aborted) {
      return new Response(null, { status: 499 });
    }
    console.error("Interface generation failed:", error);
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Interface generation failed unexpectedly.",
      },
      { status: 502 },
    );
  }
}
