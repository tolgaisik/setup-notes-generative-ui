const DEFAULT_OPENAI_BASE_URL = "https://api.openai.com/v1";
const DEFAULT_OPENAI_MODEL = "gpt-4.1-mini";

function validateBaseURL(value: string, name: string) {
  const baseURL = value.replace(/\/+$/, "");
  let parsedURL: URL;

  try {
    parsedURL = new URL(baseURL);
  } catch {
    throw new Error(`${name} must be a valid HTTP or HTTPS URL.`);
  }

  if (
    !["http:", "https:"].includes(parsedURL.protocol) ||
    parsedURL.username ||
    parsedURL.password ||
    parsedURL.search ||
    parsedURL.hash
  ) {
    throw new Error(
      `${name} must be an HTTP or HTTPS base URL without credentials, query, or fragment.`,
    );
  }

  return baseURL;
}

export function getOpenAISettings() {
  const baseURL = validateBaseURL(
    process.env.OPENAI_BASE_URL?.trim() || DEFAULT_OPENAI_BASE_URL,
    "OPENAI_BASE_URL",
  );
  const apiKey = process.env.OPENAI_API_KEY?.trim();

  if (!apiKey && new URL(baseURL).hostname === "api.openai.com") {
    throw new Error(
      "OPENAI_API_KEY is required. Set it in .env.local and restart the app.",
    );
  }

  return {
    baseURL,
    apiKey: apiKey || "openai-compatible",
    defaultModel: process.env.OPENAI_MODEL?.trim() || DEFAULT_OPENAI_MODEL,
  };
}
