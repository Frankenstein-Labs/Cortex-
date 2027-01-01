export const MODEL_PROVIDERS = [
  { id: "openai", label: "OpenAI" },
  { id: "anthropic", label: "Anthropic" },
  { id: "google", label: "Google" },
  { id: "mistral", label: "Mistral" },
  { id: "groq", label: "Groq" },
  { id: "openrouter", label: "OpenRouter" },
  { id: "azure", label: "Azure OpenAI" },
  { id: "ollama", label: "Ollama (self-hosted)" },
  { id: "custom", label: "Custom endpoint" },
] as const;

export const MODEL_PROVIDER_IDS: Set<string> = new Set(
  MODEL_PROVIDERS.map((provider) => provider.id),
);
