# Generative UI

A single-prompt interface that generates an HTML fragment, displays it in place, and sends only agent-marked interactions back to the model for a replacement interface. It does not show a chat transcript or stream model output. During generation, the animated gradient stays behind the composer, and the request can be canceled.

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

OpenAI uses these settings in `.env.local`:

- `OPENAI_BASE_URL` defaults to `https://api.openai.com/v1`.
- `OPENAI_API_KEY` is your OpenAI API key.
- `OPENAI_MODEL` defaults to `gpt-4.1-mini`.

The composer discovers available models from the configured OpenAI-compatible `/v1/models` endpoint and selects `OPENAI_MODEL` when available, falling back to the first model returned. Keep `.env.local` private.

## Web search

The generation agent has access to OpenAI's hosted web search tool, so it can look up current or factual information when a request calls for it. Web search runs through the OpenAI Responses API and requires a model that supports it (the default `gpt-4.1-mini` does). To use it, the model calls the tool on its own when the request needs up-to-date information; no extra configuration is required.

## Generated HTML and interactions

The model returns an HTML fragment using semantic markup and the curated Tailwind layout utility classes in `lib/generative-ui.ts`; those classes are present in the production CSS build. Semantic tags receive light/dark theme styles through CSS variables in `app/globals.css`. Generated CSS remains prohibited.

Generated HTML and JavaScript run inside a sandboxed iframe with no same-origin access to the application or permission to navigate the top-level page. Inline and external scripts, and network requests, are permitted inside that frame. Do not enter sensitive information into generated interfaces; sandboxing limits access to the host app but does not make generated code trustworthy.

To request another generation from the generated interface, the model marks relevant elements with `data-agent-event="click"`, `data-agent-event="change"`, or `data-agent-event="submit"`. The iframe bridge forwards only matching click, committed change, and form-submit events, and the host accepts messages only from its active frame. The request contains the original prompt, current interface, and bounded event/control data; the response replaces the current interface.

HTML sanitization is controlled by `SANITIZE_GENERATED_HTML` in `lib/config.ts` and is **disabled by default**. When enabled, HTML is sanitized to an allowlist of elements, attributes, URL protocols, and layout classes; generated scripts are removed by that allowlist, so JavaScript interactions will not work. With sanitization disabled, generated HTML and scripts remain untrusted; review this choice before exposing the app to untrusted prompts or users.

## Checks

```bash
npm run lint
npm run build
```
