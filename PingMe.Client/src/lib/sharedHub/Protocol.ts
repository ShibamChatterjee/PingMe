export const PROTOCOL_VERSION = 2;

export type HubStatus =
  | "disconnected"
  | "connecting"
  | "connected"
  | "reconnecting";

export type ChannelMessage =
  | {
      type: "leader";
      tabId: string;
      status: HubStatus;
      connectionId: string | null;
    }
  | {
      type: "tab-state";
      tabId: string;
      events: string[];
      groups: string[];
    }
  | {
      type: "tab-closed";
      tabId: string;
    }
  | {
      type: "status";
      tabId: string;
      status: HubStatus;
      connectionId: string | null;
    }
  | {
      type: "event";
      tabId: string;
      event: string;
      args: unknown[];
    }
  | {
      type: "peer-event";
      originTabId: string;
      event: string;
      args: unknown[];
    }
  | {
      type: "ping";
      tabId: string;
      nonce: string;
    }
  | {
      type: "pong";
      tabId: string;
      nonce: string;
    }
  | {
      type: "invoke";
      id: string;
      tabId: string;
      method: string;
      args: unknown[];
      fireAndForget: boolean;
    }
  | {
      type: "invoke-result";
      id: string;
      targetTabId: string;
      ok: boolean;
      result?: unknown;
      error?: string;
    };
