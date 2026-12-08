import { useCallback, useRef, type ReactNode } from "react";
import { HUB_URL } from "../api";
import { SharedHubProvider } from "./SharedHubProvider";

interface ChatHubConnectionProps {
  accessToken: string | null | undefined;
  userKey: string | null | undefined;
  onLeaderChange?: (isLeader: boolean) => void;
  children: ReactNode;
}

/**
 * PingMe wiring wrapper around SharedHubProvider for `/hubs/chat`.
 * Keeps the latest accessToken in a ref so token refreshes never tear down
 * the shared WebSocket or trigger unnecessary re-elections.
 */
export function ChatHubConnection({
  accessToken,
  userKey,
  onLeaderChange,
  children,
}: ChatHubConnectionProps) {
  const tokenRef = useRef<string | null | undefined>(accessToken);
  tokenRef.current = accessToken;

  const accessTokenFactory = useCallback(() => tokenRef.current || "", []);

  return (
    <SharedHubProvider
      hubUrl={HUB_URL}
      userKey={userKey && accessToken ? userKey : undefined}
      accessTokenFactory={accessTokenFactory}
      headers={{ "ngrok-skip-browser-warning": "true" }}
      onLeaderChange={onLeaderChange}
    >
      {children}
    </SharedHubProvider>
  );
}
