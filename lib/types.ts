export type ProviderModel = {
  id: string;
  provider: "openai";
};

export type ModelResponse = {
  models: ProviderModel[];
  defaultModel: ProviderModel;
};

export type GenerationResponse = {
  html: string;
  responseId: string;
};

export type Generation = {
  html: string;
  responseId: string;
};

export function modelKey(model: ProviderModel) {
  return `${model.provider}:${encodeURIComponent(model.id)}`;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
