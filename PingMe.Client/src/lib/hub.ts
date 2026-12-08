import type { HubStatus } from "./sharedHub/Protocol";
import { SharedHubConnection } from "./sharedHub/SharedHubConnection";

export type ConnStatus = "connected" | "connecting" | "disconnected";
export type { HubStatus };
export { SharedHubConnection as ChatHub };
