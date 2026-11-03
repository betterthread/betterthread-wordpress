import type { ScoreResponse } from "./view.ts";

export type ScoreRequestBody = {
  commentText: string;
  contextId: string;
  token?: string;
};

export type HostError = {
  code?: string;
  message?: string;
};

export type CheckResult =
  | { ok: true; response: ScoreResponse }
  | { ok: false; error?: HostError };

const SCORE_TIMEOUT_MS = 8_000;

export async function postScore(input: {
  scoreUrl: string;
  body: ScoreRequestBody;
  fetch?: typeof fetch;
  signal?: AbortSignal;
}): Promise<CheckResult> {
  const fetchImpl = input.fetch ?? globalThis.fetch.bind(globalThis);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), SCORE_TIMEOUT_MS);
  const onAbort = (): void => controller.abort();
  input.signal?.addEventListener("abort", onAbort);

  try {
    const response = await fetchImpl(input.scoreUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input.body),
      signal: controller.signal,
    });
    const data: unknown = await response.json().catch(() => undefined);
    if (!response.ok) {
      return { ok: false, error: readHostError(data) };
    }
    if (!isScoreResponse(data)) {
      return { ok: false };
    }
    return { ok: true, response: data };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timeout);
    input.signal?.removeEventListener("abort", onAbort);
  }
}

function readHostError(data: unknown): HostError | undefined {
  if (!data || typeof data !== "object") {
    return undefined;
  }
  const body = data as Record<string, unknown>;
  const error: HostError = {};
  if (typeof body.code === "string") {
    error.code = body.code;
  }
  if (typeof body.message === "string") {
    error.message = body.message;
  }
  return error.code !== undefined || error.message !== undefined ? error : undefined;
}

function isScoreResponse(data: unknown): data is ScoreResponse {
  if (!data || typeof data !== "object") {
    return false;
  }
  const body = data as Record<string, unknown>;
  if (
    body.outcome !== "passed" &&
    body.outcome !== "warning" &&
    body.outcome !== "failed"
  ) {
    return false;
  }
  if (body.enforcement !== "shadow" && body.enforcement !== "enforce") {
    return false;
  }
  return Array.isArray(body.criteria);
}
