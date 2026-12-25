import { expect, it, vi } from "vitest";

import { sendWorkspaceGetRequest } from "@/shared/http/workspace-get-request.js";

/**
 * Endpoint used to inspect workspace-scoped GET requests.
 *
 * @remarks Fetch is mocked, so no network request reaches this address.
 *
 */
const ENVELOPES_URL = "http://localhost:5173/api/v1/envelopes";

it("sends a workspace header and returns response metadata and text", async () => {
  const workspaceId = "workspace-a";
  const responseText = '{"items":[]}';
  const response = new Response(responseText, {
    headers: { ["Content-Type"]: "application/json" },
  });
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);

  try {
    const requestUrl = new URL(ENVELOPES_URL);
    const result = await sendWorkspaceGetRequest(
      requestUrl,
      workspaceId,
      new AbortController().signal,
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(requestUrl);
    expect(options?.headers).toEqual({ ["X-Workspace-Id"]: workspaceId });
    expect(options?.method).toBe("GET");
    expect(options?.signal).toBeInstanceOf(AbortSignal);
    expect(result.response).toBe(response);
    expect(result.responseText).toBe(responseText);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("omits the workspace header when no workspace identity is configured", async () => {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response("{}"));
  vi.stubGlobal("fetch", fetchMock);

  try {
    const requestUrl = new URL(ENVELOPES_URL);
    await sendWorkspaceGetRequest(
      requestUrl,
      undefined,
      new AbortController().signal,
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, options] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe(requestUrl);
    expect(options?.headers).toEqual({});
    expect(options?.method).toBe("GET");
    expect(options?.signal).toBeInstanceOf(AbortSignal);
  } finally {
    vi.unstubAllGlobals();
  }
});
