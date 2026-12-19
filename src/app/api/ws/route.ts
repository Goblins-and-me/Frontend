import { upgradeWebSocket } from "@vercel/functions";
import { getBackendUrl } from "@/lib/backendUrl";
import WebSocket from "ws";

const MAX_PAYLOAD_BYTES = 256 * 1024;
const UPSTREAM_CONNECT_TIMEOUT_MS = 60_000;

export const runtime = "nodejs";

class UpstreamHandshakeError extends Error {
  constructor(readonly statusCode: number) {
    super(`Backend rejected WebSocket handshake with status ${statusCode}.`);
  }
}

function getUpstreamUrl(requestUrl: string): URL {
  const upstreamUrl = new URL(getBackendUrl());

  if (upstreamUrl.protocol === "https:") {
    upstreamUrl.protocol = "wss:";
  } else if (upstreamUrl.protocol === "http:") {
    upstreamUrl.protocol = "ws:";
  } else {
    throw new Error("BACKEND_URL must use HTTP or HTTPS.");
  }

  upstreamUrl.pathname = `${upstreamUrl.pathname.replace(/\/+$/, "")}/ws`;
  upstreamUrl.search = new URL(requestUrl).search;
  upstreamUrl.hash = "";

  return upstreamUrl;
}

function isSameOrigin(origin: string | null, requestUrl: string): origin is string {
  if (!origin) return false;

  try {
    return new URL(origin).origin === new URL(requestUrl).origin;
  } catch {
    return false;
  }
}

function waitForUpstreamOpen(socket: WebSocket): Promise<void> {
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timeout);
      socket.off("open", onOpen);
      socket.off("error", onError);
      socket.off("unexpected-response", onUnexpectedResponse);
    };

    const finish = (error?: Error) => {
      cleanup();
      if (error) reject(error);
      else resolve();
    };

    const onOpen = () => finish();
    const onError = (error: Error) => finish(error);
    const onUnexpectedResponse = (
      _request: unknown,
      response: { statusCode?: number; resume: () => void },
    ) => {
      response.resume();
      finish(new UpstreamHandshakeError(response.statusCode ?? 502));
    };

    const timeout = setTimeout(() => {
      finish(new Error("Timed out connecting to backend WebSocket."));
      socket.terminate();
    }, UPSTREAM_CONNECT_TIMEOUT_MS);

    socket.once("open", onOpen);
    socket.once("error", onError);
    socket.once("unexpected-response", onUnexpectedResponse);
  });
}

function bridgeWebSockets(client: WebSocket, upstream: WebSocket): void {
  client.on("message", (data, isBinary) => {
    if (upstream.readyState !== WebSocket.OPEN) {
      client.close(1011, "Backend WebSocket is unavailable.");
      return;
    }

    upstream.send(data, { binary: isBinary }, (error) => {
      if (!error) return;
      console.error("Failed to forward WebSocket data to backend.", error);
      client.close(1011, "Backend WebSocket error.");
      upstream.terminate();
    });
  });

  upstream.on("message", (data, isBinary) => {
    if (client.readyState !== WebSocket.OPEN) {
      upstream.close();
      return;
    }

    client.send(data, { binary: isBinary }, (error) => {
      if (!error) return;
      console.error("Failed to forward WebSocket data to client.", error);
      upstream.terminate();
    });
  });

  client.once("close", () => {
    if (upstream.readyState === WebSocket.OPEN) upstream.close();
    else if (upstream.readyState === WebSocket.CONNECTING) upstream.terminate();
  });

  upstream.once("close", () => {
    if (client.readyState === WebSocket.OPEN) client.close();
  });

  client.on("error", (error) => {
    console.error("Client WebSocket error.", error);
    upstream.terminate();
  });

  upstream.on("error", (error) => {
    console.error("Backend WebSocket error.", error);
    if (client.readyState === WebSocket.OPEN) {
      client.close(1011, "Backend WebSocket error.");
    }
  });
}

export async function GET(request: Request): Promise<Response> {
  const origin = request.headers.get("origin");
  if (!isSameOrigin(origin, request.url)) {
    return new Response("Cross-origin WebSocket request denied.", {
      status: 403,
    });
  }

  const cookie = request.headers.get("cookie");
  if (!cookie || !/(?:^|;\s*)access_token=[^;]+/.test(cookie)) {
    return new Response("Authentication required.", { status: 401 });
  }

  const headers: Record<string, string> = { cookie };
  headers.origin = origin;

  const upstream = new WebSocket(getUpstreamUrl(request.url), { headers });

  try {
    await waitForUpstreamOpen(upstream);
  } catch (error) {
    console.error("Backend WebSocket handshake failed.", error);
    upstream.terminate();

    const status =
      error instanceof UpstreamHandshakeError ? error.statusCode : 502;
    return new Response("Backend WebSocket handshake failed.", { status });
  }

  return upgradeWebSocket(
    (client) => bridgeWebSockets(client, upstream),
    { maxPayload: MAX_PAYLOAD_BYTES },
  );
}
