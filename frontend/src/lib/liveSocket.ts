import { Client, type IMessage } from "@stomp/stompjs";
import { getLiveWsUrl } from "@/api";
import type {
  LiveAnswerPayload,
  LiveLobby,
  LiveProgress,
  LiveQuestion,
  LiveResults,
} from "@/types";

export type LiveConnectionState =
  | "connecting"
  | "connected"
  | "disconnected"
  | "error";

interface LiveRoomHandlers {
  onLobby?: (lobby: LiveLobby) => void;
  onQuestion?: (question: LiveQuestion) => void;
  onProgress?: (progress: LiveProgress) => void;
  onResults?: (results: LiveResults) => void;
  onConnectionChange?: (state: LiveConnectionState) => void;
  onError?: (message: string) => void;
}

export interface LiveRoomConnection {
  sendAnswer: (payload: LiveAnswerPayload) => boolean;
  disconnect: () => void;
}

function parseBody<T>(message: IMessage): T | null {
  try {
    return JSON.parse(message.body) as T;
  } catch {
    return null;
  }
}

export function connectLiveRoom(
  rawCode: string,
  handlers: LiveRoomHandlers
): LiveRoomConnection {
  const code = rawCode.trim().toUpperCase();
  let disposed = false;

  handlers.onConnectionChange?.("connecting");

  const client = new Client({
    brokerURL: getLiveWsUrl(),
    reconnectDelay: 3000,
    onConnect: () => {
      if (disposed) return;
      handlers.onConnectionChange?.("connected");

      client.subscribe(`/topic/live/${code}/lobby`, (msg) => {
        if (disposed) return;
        const data = parseBody<LiveLobby>(msg);
        if (data) handlers.onLobby?.(data);
      });

      client.subscribe(`/topic/live/${code}/question`, (msg) => {
        if (disposed) return;
        const data = parseBody<LiveQuestion>(msg);
        if (data) handlers.onQuestion?.(data);
      });

      client.subscribe(`/topic/live/${code}/progress`, (msg) => {
        if (disposed) return;
        const data = parseBody<LiveProgress>(msg);
        if (data) handlers.onProgress?.(data);
      });

      client.subscribe(`/topic/live/${code}/results`, (msg) => {
        if (disposed) return;
        const data = parseBody<LiveResults>(msg);
        if (data) handlers.onResults?.(data);
      });
    },
    onWebSocketClose: () => {
      if (disposed) return;
      handlers.onConnectionChange?.("disconnected");
    },
    onWebSocketError: () => {
      if (disposed) return;
      handlers.onConnectionChange?.("error");
      handlers.onError?.(
        "Nie udało się połączyć z serwerem WebSocket. Sprawdź, czy backend działa."
      );
    },
    onStompError: (frame) => {
      if (disposed) return;
      handlers.onConnectionChange?.("error");
      handlers.onError?.(
        frame.headers["message"] || "Błąd połączenia STOMP w pokoju na żywo."
      );
    },
  });

  client.activate();

  return {
    sendAnswer(payload: LiveAnswerPayload): boolean {
      if (disposed || !client.connected) {
        return false;
      }
      client.publish({
        destination: `/app/live/${code}/answer`,
        body: JSON.stringify(payload),
      });
      return true;
    },
    disconnect() {
      disposed = true;
      void client.deactivate();
    },
  };
}
