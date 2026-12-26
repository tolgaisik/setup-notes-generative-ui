import { getOpenAISettings } from "@/lib/openai-compatible";

type ProviderModel = {
  id: string;
  provider: "openai";
};

async function getOpenAIModels() {
  const settings = getOpenAISettings();
  const response = await fetch(`${settings.baseURL}/models`, {
    headers: { Authorization: `Bearer ${settings.apiKey}` },
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`OpenAI model discovery returned ${response.status}.`);
  }

  const payload: unknown = await response.json();
  if (
    typeof payload !== "object" ||
    payload === null ||
    !("data" in payload) ||
    !Array.isArray(payload.data)
  ) {
    throw new Error("OpenAI returned an invalid model list.");
  }

  const models: ProviderModel[] = payload.data
    .filter(
      (model): model is { id: string } =>
        typeof model === "object" &&
        model !== null &&
        "id" in model &&
        typeof model.id === "string",
    )
    .map(({ id }) => ({ id, provider: "openai" as const }))
    .sort((left, right) => left.id.localeCompare(right.id));

  return { models, defaultModelId: settings.defaultModel };
}

export async function GET(request: Request) {
  const accept = request.headers.get("accept");
  if (accept && !accept.includes("application/json") && !accept.includes("*/*")) {
    return Response.json(
      { error: "This endpoint returns JSON." },
      { status: 406 },
    );
  }

  try {
    const { models, defaultModelId } = await getOpenAIModels();
    if (models.length === 0) {
      return Response.json(
        { error: "OpenAI returned no models." },
        { status: 502 },
      );
    }

    const defaultModel =
      models.find((model) => model.id === defaultModelId) ?? models[0];
    return Response.json({ models, defaultModel });
  } catch (error) {
    console.error("OpenAI model discovery failed:", error);
    return Response.json(
      {
        error:
          error instanceof Error
            ? `Could not load OpenAI models. ${error.message}`
            : "Could not load OpenAI models.",
      },
      { status: 502 },
    );
  }
}
