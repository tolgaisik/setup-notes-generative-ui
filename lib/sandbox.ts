const EVENT_BRIDGE_SCRIPT = String.raw`(() => {
  const allowedEvents = ["click", "change", "submit"];

  function dispatchAgentEvent(event) {
    if (!(event.target instanceof Element)) return;
    const target = event.target;

    let marked = target.closest("[data-agent-event]");
    if (!marked && event.type === "submit" && target instanceof HTMLFormElement) {
      const submitter = event.submitter;
      if (submitter instanceof Element) {
        marked = submitter.closest("[data-agent-event]");
      }
    }
    if (!marked) return;

    const latestGeneration = document.querySelector(
      ".generated-content > .generation:last-child",
    );
    if (latestGeneration && marked.closest(".generation") !== latestGeneration) {
      return;
    }

    const action = marked.getAttribute("data-agent-event") || "";
    if (!action.trim().split(/\s+/).includes(event.type)) return;

    const isFormSubmit = event.type === "submit" && target instanceof HTMLFormElement;
    if (isFormSubmit) {
      event.preventDefault();
    }

    const source = isFormSubmit ? target : marked;
    const payload = {
      type: event.type,
      action,
      tagName: source.tagName.toLowerCase()
    };
    if (source instanceof HTMLInputElement) {
      payload.name = source.name;
      payload.checked = source.checked;
      if (source.type !== "password") payload.value = source.value.slice(0, 1000);
    } else if (source instanceof HTMLTextAreaElement || source instanceof HTMLSelectElement) {
      payload.name = source.name;
      payload.value = source.value.slice(0, 1000);
    } else if (!isFormSubmit) {
      payload.text = (source.textContent || "").trim().slice(0, 200);
    }

    if (isFormSubmit) {
      payload.fields = Array.from(new FormData(target).entries())
        .filter(([name, value]) =>
          typeof value === "string" &&
          name.length > 0 &&
          !/password|secret|token|api[-_]?key/i.test(name)
        )
        .slice(0, 20)
        .map(([name, value]) => ({ name, value: value.slice(0, 1000) }));
    }

    window.parent.postMessage({ kind: "generative-ui-event", event: payload }, "*");
  }

  for (const eventName of allowedEvents) {
    document.addEventListener(eventName, dispatchAgentEvent, true);
  }
})();`;

const REVEAL_SCRIPT = String.raw`(() => {
  const CARD_TAGS = new Set([
    "ARTICLE", "ASIDE", "SECTION", "DIALOG", "FIELDSET", "FORM",
    "HEADER", "FOOTER", "NAV",
  ]);

  const hasDirectText = (el) =>
    Array.from(el.childNodes).some(
      (node) =>
        node.nodeType === Node.TEXT_NODE &&
        (node.textContent || "").trim().length > 0
    );

  const isContentElement = (el) =>
    el instanceof HTMLImageElement ||
    el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement ||
    el instanceof HTMLButtonElement;

  const isContainer = (el) =>
    el.children.length > 0 &&
    !hasDirectText(el) &&
    !CARD_TAGS.has(el.tagName) &&
    !isContentElement(el);

  const isIgnored = (el) =>
    el.hidden ||
    el.tagName === "SCRIPT" ||
    el.tagName === "STYLE" ||
    el.tagName === "TEMPLATE" ||
    getComputedStyle(el).display === "none";

  function reveal(root) {
    if (!root) return;

    const targets = [];
    const queue = Array.from(root.children);
    while (queue.length) {
      const el = queue.shift();
      if (isIgnored(el)) continue;
      if (isContainer(el)) {
        queue.unshift(...Array.from(el.children));
      } else {
        targets.push(el);
      }
    }

    if (targets.length === 0) return;

    const step =
      targets.length > 1 ? Math.min(55, 900 / (targets.length - 1)) : 0;

    targets.forEach((el, index) => {
      el.setAttribute("data-reveal", "");
      el.style.setProperty("--reveal-delay", Math.round(index * step) + "ms");
    });
  }

  window.revealGeneratedContent = reveal;
  reveal(document.querySelector(".generated-content"));
})();`;

const APPEND_SCRIPT = String.raw`(() => {
  const root = document.querySelector(".generated-content");
  if (!root) return;

  function appendGeneration(html) {
    const wrapper = document.createElement("div");
    wrapper.className = "generation";
    wrapper.innerHTML = html;
    root.appendChild(wrapper);
    if (typeof window.revealGeneratedContent === "function") {
      window.revealGeneratedContent(wrapper);
    }
  }

  window.addEventListener("message", (message) => {
    const data = message.data;
    if (!data) return;
    if (data.kind === "generative-ui-clearance") {
      document.documentElement.style.paddingBottom =
        typeof data.bottom === "number" && data.bottom > 0
          ? data.bottom + "px"
          : "";
      return;
    }
    if (data.kind !== "generative-ui-append") return;
    if (typeof data.html !== "string" || data.html.length === 0) return;
    appendGeneration(data.html);
    window.scrollTo(0, document.documentElement.scrollHeight);
  });

  window.parent.postMessage({ kind: "generative-ui-ready" }, "*");
})();`;

export function createSandboxedDocument(html: string) {
  const policy = [
    "default-src 'none'",
    "base-uri 'none'",
    "object-src 'none'",
    "form-action 'none'",
    "script-src 'unsafe-inline' 'unsafe-eval' http: https:",
    "script-src-attr 'none'",
    `style-src ${window.location.origin} 'unsafe-inline'`,
    "img-src data: blob: http: https:",
    "font-src data: blob: http: https:",
    "media-src data: blob: http: https:",
    "connect-src http: https: ws: wss:",
    "frame-src http: https:",
  ].join("; ");
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <base target="_blank">
    <meta http-equiv="Content-Security-Policy" content="${policy}">
    <link rel="stylesheet" href="/theme.css">
    <link rel="stylesheet" href="/generated-content.css">
    <style>
      html, body { background: transparent !important; }
      .generated-content { background: transparent !important; }
      .generation:not(:last-child) { pointer-events: none; }
      .generation + .generation { margin-top: 3rem; }
    </style>
  </head>
  <body>
    <main class="generated-content">
      <div class="generation">${html}</div>
    </main>
    <script>${REVEAL_SCRIPT}</script>
    <script>${APPEND_SCRIPT}</script>
    <script>${EVENT_BRIDGE_SCRIPT}</script>
  </body>
</html>`;
}
