"use client";

import { Client, type IMessage } from "@stomp/stompjs";
import { useEffect, useRef, useState } from "react";

type UseChatSocketOptions = {
  destination: string;
  onMessage: (message: IMessage) => void;
  enabled?: boolean;
};

/**
 * Подключается к STOMP-эндпоинту `/ws` через тот же origin.
 * nginx проксирует `/ws` на Spring с пробросом Upgrade (см. deploy/nginx),
 * поэтому браузер автоматически отправляет httpOnly-cookie `access_token`.
 */
function resolveBrokerUrl(): string {
  const configured = process.env.NEXT_PUBLIC_WS_URL?.trim();
  if (configured) return configured;

  const hostname = window.location.hostname;
  if (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "[::1]"
  ) {
    return `ws://${hostname}:8080/ws`;
  }

  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  return `${protocol}//${window.location.host}/ws`;
}

export function useChatSocket({
  destination,
  onMessage,
  enabled = true,
}: UseChatSocketOptions) {
  const clientRef = useRef<Client | null>(null);
  const onMessageRef = useRef(onMessage);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    if (!enabled) return;

    const client = new Client({
      brokerURL: resolveBrokerUrl(),
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      debug: () => {},
    });

    client.onConnect = () => {
      setConnectionError(null);
      setIsConnected(true);
      client.subscribe(destination, (message) => {
        onMessageRef.current(message);
      });
    };

    client.onWebSocketClose = () => {
      setIsConnected(false);
    };

    client.onStompError = (frame) => {
      console.error("STOMP error occurred.", frame);
      setConnectionError(
        frame.headers.message || "Не удалось подключиться к чату.",
      );
      setIsConnected(false);
    };

    client.onWebSocketError = () => {
      console.error("WebSocket error occurred.");
      setConnectionError("Не удалось подключиться к чату.");
      setIsConnected(false);
    };

    clientRef.current = client;
    client.activate();

    return () => {
      clientRef.current = null;
      setIsConnected(false);
      void client.deactivate();
    };
  }, [destination, enabled]);

  function publish(destinationPath: string, body: unknown): boolean {
    const client = clientRef.current;
    if (!client?.connected) return false;

    client.publish({
      destination: destinationPath,
      body: JSON.stringify(body),
    });

    return true;
  }

  return { isConnected, connectionError, publish };
}
