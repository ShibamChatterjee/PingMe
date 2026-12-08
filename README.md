# PingMe — System Architecture & Engineering Documentation

> This document describes the repository's **internal structure, architectural boundaries, runtime communication, shared SignalR connection design, Redis integration, and container topology**. It is intentionally focused on how the system is organized and how its components communicate, rather than on product or feature descriptions.

---

## 1. Architecture at a Glance

PingMe is organized as a three-project .NET backend and a React client. The backend separates HTTP/real-time hosting, application contracts and domain models, and infrastructure implementations. The browser client uses REST for request/response operations and a custom Shared Hub layer for real-time communication.

```mermaid
flowchart TB
    subgraph Browser["Browser"]
        UI["React + TypeScript"]
        Hooks["React hooks / context"]
        Shared["SharedHubConnection"]
        Locks["Web Locks API"]
        BC["BroadcastChannel"]
        UI --> Hooks --> Shared
        Shared <--> Locks
        Shared <--> BC
    end

    subgraph Backend["ASP.NET Core / .NET 8"]
        API["Controllers / REST API"]
        Hub["ChatHub / SignalR"]
        Core["PingMe.Core"]
        Infra["PingMe.Infrastructure"]
        API --> Core
        Hub --> Core
        Core --> Infra
    end

    Mongo[("MongoDB")]
    Redis[("Redis")]
    External["External integrations"]

    UI -->|"HTTPS / REST"| API
    Shared -->|"WebSocket / SignalR"| Hub
    Infra --> Mongo
    Infra --> Redis
    Hub <--> Redis
    Infra --> External
```

### Main architectural responsibilities

| Component | Responsibility |
|---|---|
| `PingMe.Client` | Browser UI, REST client, SignalR client integration, tab coordination |
| `PingMe.Api` | HTTP entry point, controllers, authentication pipeline, SignalR hub and hosted services |
| `PingMe.Core` | Domain models, DTOs, enums, interfaces and application contracts |
| `PingMe.Infrastructure` | MongoDB access, repositories, service implementations, Redis and external integrations |
| MongoDB | Durable application data |
| Redis | Cross-instance SignalR backplane, presence state, unread counters and notification Pub/Sub |
| Docker Compose | Local multi-container runtime |
| Nginx | Static frontend hosting and SPA fallback |

---

## 2. Repository / Solution Structure

```text
PingMe/
│
├── PingMe.Api/
│   ├── BackgroundServices/
│   │   └── NotificationSubscriberService.cs
│   ├── Controllers/
│   │   ├── AuthController.cs
│   │   ├── DirectChatsController.cs
│   │   ├── GroupsController.cs
│   │   ├── MessagesController.cs
│   │   ├── NotesController.cs
│   │   ├── NotificationsController.cs
│   │   ├── OrganizationsController.cs
│   │   ├── TicketsController.cs
│   │   ├── TurnController.cs
│   │   └── UsersController.cs
│   ├── Filters/
│   │   └── RequireOrgMembershipAttribute.cs
│   ├── Hubs/
│   │   └── ChatHub.cs
│   ├── Properties/
│   ├── Dockerfile
│   ├── Program.cs
│   └── appsettings*.json
│
├── PingMe.Core/
│   ├── DTOs/
│   ├── Enums/
│   ├── Interfaces/
│   ├── Models/
│   └── PingMe.Core.csproj
│
├── PingMe.Infrastructure/
│   ├── Data/
│   │   └── MongoDbContext.cs
│   ├── Repositories/
│   ├── Services/
│   │   ├── RedisService.cs
│   │   ├── PresenceService.cs
│   │   ├── NotificationService.cs
│   │   ├── MessageService.cs
│   │   └── ...
│   └── PingMe.Infrastructure.csproj
│
├── PingMe.Client/
│   ├── src/
│   │   ├── components/
│   │   ├── lib/
│   │   │   └── sharedHub/
│   │   │       ├── SharedHubConnection.ts
│   │   │       ├── SharedHubProvider.tsx
│   │   │       ├── ChatHubConnection.tsx
│   │   │       └── Protocol.ts
│   │   └── ...
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   └── vite.config.ts
│
└── docker-compose.yml
```

The key dependency direction is:

```text
PingMe.Api ───────────────┐
                          ├──> PingMe.Core
PingMe.Infrastructure ────┘

PingMe.Api ────────────────> PingMe.Infrastructure
```

- **Core** contains contracts and types and should not depend on API hosting or infrastructure implementations.
- **Infrastructure** implements Core interfaces and owns persistence/integration details.
- **API** composes the application through dependency injection and exposes HTTP and SignalR entry points.
- **Client** is an independent frontend application that communicates with the API over HTTP and SignalR.

---

## 3. Backend Layering

### 3.1 `PingMe.Api` — Delivery / Host Layer

The API project is the executable ASP.NET Core host.

Its responsibilities include:

- Registering controllers and HTTP middleware.
- Configuring JWT bearer authentication and authorization.
- Mapping the SignalR hub at `/hubs/chat`.
- Registering MongoDB, Redis, repositories and application services.
- Registering the Redis notification subscriber as a hosted service.
- Configuring Swagger/OpenAPI.
- Configuring CORS and request upload limits.
- Starting and managing the application lifecycle.

`Program.cs` is the composition root: it wires interfaces to concrete implementations.

Representative dependency-injection registrations:

```csharp
builder.Services.AddSingleton<MongoDbContext>();

builder.Services.AddSingleton<IConnectionMultiplexer>(
    ConnectionMultiplexer.Connect(
        builder.Configuration["Redis:ConnectionString"]!));

builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IMessageService, MessageService>();

builder.Services.AddSingleton<IRedisService, RedisService>();
builder.Services.AddSingleton<IPresenceService, PresenceService>();

builder.Services.AddSignalR()
    .AddStackExchangeRedis(
        builder.Configuration["Redis:ConnectionString"]!);

builder.Services.AddHostedService<NotificationSubscriberService>();
```

The API exposes two delivery mechanisms:

| Delivery mechanism | Endpoint / entry point | Used for |
|---|---|---|
| REST | `/api/...` controller routes | Request/response operations |
| SignalR | `/hubs/chat` | Persistent real-time connection and hub methods/events |

### 3.2 `PingMe.Core` — Contracts and Domain Types

Core is the shared contract layer.

It contains:

- Domain models.
- Request/response DTOs.
- Enums and shared types.
- Repository interfaces.
- Service interfaces.

Examples of contracts used by the other layers include `IMessageService`, `IUserRepository`, `IPresenceService`, `IRedisService` and `INotificationService`.

The purpose of this layer is to keep API endpoints and business services dependent on abstractions rather than directly coupling them to MongoDB, Redis or third-party SDKs.

### 3.3 `PingMe.Infrastructure` — Implementation Layer

Infrastructure implements the contracts declared in Core.

It contains:

- `MongoDbContext` and MongoDB collection/index setup.
- Repository implementations.
- Service implementations.
- Redis access through `StackExchange.Redis`.
- Cloudinary file-upload integration.
- Resend email integration.
- Google authentication integration.
- Password hashing/token-related implementation details.

Example data access path:

```text
Controller or SignalR Hub
          |
          v
     Core interface
          |
          v
Infrastructure service
          |
          v
Infrastructure repository
          |
          v
      MongoDB
```

The API should call service interfaces rather than embedding MongoDB queries in controllers or hub methods. Repository implementations encapsulate collection-level persistence operations.

---

## 4. Frontend Architecture

The frontend is a React 18 + TypeScript application built with Vite.

### Main technical responsibilities

- React components render the interface.
- Hooks and context share application/client state.
- Axios is used for REST API communication.
- `@microsoft/signalr` provides the underlying SignalR client.
- `sharedHub/` coordinates real-time connections across browser tabs.
- Vite handles development serving and production bundling.
- Nginx serves the compiled static application in the production container.

### Frontend communication boundaries

```text
React Components
      |
      +--------------------+
      |                    |
      v                    v
 Axios API client     SharedHub React hooks
      |                    |
      v                    v
 REST controllers     SharedHubConnection
                           |
                           v
                    SignalR ChatHub
```

The REST client and SignalR connection are separate transport paths. The Shared Hub does not replace Axios and does not turn REST calls into SignalR calls.

---

## 5. Shared SignalR Hub — Cross-Tab Connection Architecture

The custom Shared Hub is implemented in:

```text
PingMe.Client/src/lib/sharedHub/
├── SharedHubConnection.ts
├── SharedHubProvider.tsx
├── ChatHubConnection.tsx
└── Protocol.ts
```

Its purpose is to coordinate SignalR connections between multiple tabs belonging to the same user in the same browser context.

Without this coordination, each tab that independently creates a SignalR connection can open its own WebSocket/transport connection. The Shared Hub elects one tab as the connection owner and lets sibling tabs use that connection indirectly.

**Scope:** this is browser-context/tab sharing. It does not share a connection between different browsers, devices, browser profiles or users.

### 5.1 Component responsibilities

| File | Responsibility |
|---|---|
| `SharedHubConnection.ts` | Core connection engine: lock ownership, leader lifecycle, SignalR connection, cross-tab protocol, RPC proxying, event fan-out, group aggregation, liveness and reconnection |
| `SharedHubProvider.tsx` | React context/provider, lifecycle management, subscription buffering and exported hooks |
| `ChatHubConnection.tsx` | PingMe-specific wrapper supplying `/hubs/chat`, user scope and the latest access token |
| `Protocol.ts` | Versioned TypeScript union defining messages exchanged over BroadcastChannel |

### 5.2 Shared connection scope

Each instance builds a scope from:

```ts
this.scope = `signalr:v${PROTOCOL_VERSION}:${opts.hubUrl}:${opts.userKey}`;
```

The scope includes:

- Protocol version.
- Hub URL.
- User key.

This isolates tab coordination between different users and different hub configurations. Tabs using the same scope participate in the same BroadcastChannel and lock namespace.

`PROTOCOL_VERSION` is currently `2`. It is part of the scope so incompatible protocol generations do not accidentally coordinate through the same channel/lock names.

### 5.3 Browser primitives

The implementation uses two browser APIs:

| Browser API | Role |
|---|---|
| Web Locks API (`navigator.locks`) | Coordinates tab ownership and elects one leader |
| BroadcastChannel | Exchanges state, events, heartbeats and invocation messages between tabs |

Sharing is enabled only when `BroadcastChannel`, `navigator.locks.request` and `navigator.locks.query` are available. Otherwise, the implementation falls back to a local single-tab connection.

### 5.4 Two-lock architecture

The implementation uses two distinct lock names for each tab scope:

```text
<scope>:tab:<tabId>
<scope>:leader
```

**Tab lock**

- Each participating tab requests its own tab lock.
- The lock remains held while that tab is alive and participating.
- The leader can query held locks to identify tab IDs that are no longer active.
- The leader prunes stale tab subscription state after a grace period.

**Leader lock**

- All tabs compete for the same leader lock.
- Only the tab holding this lock owns the actual SignalR connection.
- The leader keeps the lock for the lifetime of its leadership.
- Releasing or losing the lock allows another tab to become leader.
- A tab can request leadership with lock stealing when the current leader is unresponsive.

Conceptually:

```text
Browser tabs in one user/hub scope

Tab A ── owns tab lock A ──┐
Tab B ── owns tab lock B ──┼── compete for one leader lock
Tab C ── owns tab lock C ──┘

                         Tab B wins
                             |
                             v
                    SignalR connection
                             |
                       /hubs/chat
```

The tab lock tracks participant lifetime; the leader lock controls connection ownership. They are not interchangeable.

### 5.5 Leader and follower responsibilities

**Leader tab**

- Owns the physical SignalR `HubConnection`.
- Starts and reconnects the SignalR transport.
- Registers the union of event subscriptions requested by participating tabs.
- Aggregates group subscriptions from all tabs.
- Handles follower invocation requests.
- Broadcasts SignalR events and connection status.
- Periodically checks for dead tabs and removes stale state.

**Follower tab**

- Does not create its own SignalR connection while sharing is active.
- Publishes its desired events and groups to the leader.
- Sends hub method requests through BroadcastChannel.
- Receives invocation results from the leader.
- Receives SignalR events and connection status forwarded by the leader.
- Monitors leader liveness and attempts recovery if the leader stops responding.

### 5.6 BroadcastChannel protocol

`Protocol.ts` defines the messages exchanged between tabs.

| Message type | Purpose |
|---|---|
| `leader` | Announces leader identity, connection status and connection ID |
| `tab-state` | Publishes a tab's desired event subscriptions and groups |
| `tab-closed` | Announces that a tab is disposing/closing |
| `status` | Shares connection status changes |
| `event` | Fans a SignalR event out from the leader to followers |
| `peer-event` | Sends an application event between sibling tabs |
| `ping` / `pong` | Checks whether the leader is responsive |
| `invoke` | Requests a hub method invocation through the leader |
| `invoke-result` | Returns the invocation result or error to the requesting tab |

Invocation messages contain an ID and the requesting tab ID. This allows the leader to return the result to the correct follower and lets the follower match the result to its pending Promise.

### 5.7 Connection lifecycle

The high-level lifecycle is:

```mermaid
flowchart TD
    A["Tab initializes SharedHubConnection"] --> B{"Browser sharing APIs available?"}
    B -->|No| C["Use local single-tab leader"]
    B -->|Yes| D["Open BroadcastChannel"]
    D --> E["Acquire per-tab lock"]
    E --> F["Request shared leader lock"]
    F --> G{"Leader lock acquired?"}
    G -->|Yes| H["Become leader"]
    H --> I["Create SignalR HubConnection"]
    I --> J["Connect to /hubs/chat"]
    J --> K["Register events and synchronize groups"]
    G -->|No| L["Remain follower"]
    L --> M["Publish tab state and proxy invocations"]
    M --> N["Monitor leader with ping/pong"]
    N --> O{"Leader responsive?"}
    O -->|Yes| M
    O -->|No| P["Request leadership with lock stealing"]
    P --> F
    K --> Q["Leader broadcasts events/status"]
    Q --> M
```

On disposal, the connection engine:

1. Marks itself disposed.
2. Removes page/network/visibility listeners.
3. Clears pruning and monitoring timers.
4. Rejects pending invocations.
5. Announces `tab-closed` when sharing is enabled.
6. Stops the physical SignalR connection if this tab was leader.
7. Releases its tab lock.
8. Closes its BroadcastChannel.
9. Publishes the disconnected state.

### 5.8 SignalR connection creation and reconnect policy

Only the leader creates the underlying SignalR client:

```ts
const builder = new HubConnectionBuilder()
  .withUrl(this.opts.hubUrl, {
    accessTokenFactory: () => this.opts.accessTokenFactory(),
    headers: this.opts.headers,
    ...(this.opts.transport !== undefined
      ? { transport: this.opts.transport }
      : {}),
    ...(this.opts.skipNegotiation !== undefined
      ? { skipNegotiation: this.opts.skipNegotiation }
      : {}),
  })
  .withAutomaticReconnect(new InfiniteJitterRetryPolicy())
  .withServerTimeout(60_000)
  .withKeepAliveInterval(15_000)
  .configureLogging(LogLevel.Warning);
```

The custom retry policy uses exponential backoff with random jitter:

```ts
const exp = Math.min(retryContext.previousRetryCount, 5);
const maxDelay = Math.min(30_000, 1_000 * Math.pow(2, exp));

return Math.round(maxDelay * (0.5 + Math.random() * 0.5));
```

This spreads reconnect attempts across clients instead of making all clients retry at the same instant after a backend restart.

The implementation also has a connection loop for initial/terminal connection failures, status propagation, and a health check that invokes the hub's `Ping` method when the leader resumes or the browser returns online.

### 5.9 Event subscription aggregation and fan-out

Each tab maintains local event handlers. A follower publishes its desired event names through `tab-state`.

The leader:

1. Maintains a map of participating tabs and their event sets.
2. Builds the union of all desired event names.
3. Registers each required event once on the physical SignalR connection.
4. Delivers the event to its own local handlers.
5. Broadcasts the event to sibling tabs.
6. Each follower dispatches it to its own local handlers.

Event names are normalized to lowercase to keep registration and lookup consistent.

### 5.10 Group membership aggregation

The Shared Hub maintains reference-counted group subscriptions.

- A tab calls `joinGroup(group)` when it needs a group.
- Repeated requests within a tab increment a local reference count.
- A group is removed from that tab's desired state only when its final release callback is called.
- Followers publish their group state to the leader.
- The leader calculates the union of desired groups across tabs.
- The leader calls `UpdateGroups` on the server with groups to join and leave.
- Group changes are debounced and batched in chunks of up to 100.
- Groups rejected by the server are tracked so the client does not repeatedly request a denied join until the desired state changes.

This means a group remains joined at the server while at least one participating tab still needs it.

### 5.11 Invocation proxying

The public API is the same for leader and follower tabs:

```ts
hub.invoke<T>("SendMessage", payload);
hub.send("SomeHubMethod", payload);
```

When called by the leader, the method is executed directly on its SignalR connection.

When called by a follower:

1. The follower waits for the shared connection to be connected.
2. It creates a unique invocation ID.
3. It stores a pending Promise and timeout.
4. It broadcasts an `invoke` message.
5. The leader executes `connection.invoke()` or `connection.send()`.
6. The leader broadcasts `invoke-result`.
7. The follower resolves or rejects the matching Promise.

The default invocation timeout is 30 seconds. Leader changes and disposal reject pending work with explicit errors rather than leaving Promises unresolved.

### 5.12 Liveness, stale-tab cleanup and recovery

The implementation includes several recovery mechanisms:

| Mechanism | Current interval / limit | Purpose |
|---|---:|---|
| Leader ping interval | 20 seconds | Followers periodically check the leader |
| Pong timeout | 4 seconds | Treats a missing pong as unresponsive |
| Tab pruning interval | 30 seconds | Leader checks stale tab lock state |
| Prune grace period | 10 seconds | Avoids pruning newly registered tabs |
| Connection health check timeout | 5 seconds | Detects a half-open connection |
| Group synchronization debounce | 50 ms | Coalesces rapid group changes |
| Maximum groups per call | 100 | Bounds each `UpdateGroups` request |
| Default invoke timeout | 30 seconds | Bounds follower RPC and connection wait |

The follower monitor skips checks while the document is not visible. When the browser becomes visible again, the tab checks the leader; if the leader does not respond, it requests leadership. The leader performs a `Ping` health check after visibility/network restoration and restarts a half-open connection when required.

### 5.13 React integration and token lifecycle

`ChatHubConnection` is the application-specific wrapper:

```tsx
export function ChatHubConnection({
  accessToken,
  userKey,
  onLeaderChange,
  children,
}: ChatHubConnectionProps) {
  const tokenRef = useRef<string | null | undefined>(accessToken);
  tokenRef.current = accessToken;

  const accessTokenFactory = useCallback(
    () => tokenRef.current || "",
    [],
  );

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
```

The token is held in a ref so the SignalR access-token factory always reads the latest token without changing the callback identity. The provider also stores volatile options and callbacks in refs.

The provider creates/recreates the connection based on the hub URL, user key and explicit generation changes—not on every access-token refresh. If there is no valid user/token scope, it does not create the shared connection.

The provider buffers event and group subscriptions registered by child components before its connection instance is created, then attaches those subscriptions before starting the connection.

Exported hooks:

| Hook | Responsibility |
|---|---|
| `useSharedHub()` | Access the shared hub context and operations |
| `useHubEvent(event, handler)` | Subscribe to a hub event |
| `useHubGroup(group)` | Join/release a group for the component lifecycle |
| `useHubStatus()` | Subscribe to connection status through `useSyncExternalStore` |
| `useIsHubLeader()` | Read the current tab's leader state |
| `useHubLeaderChange(handler)` | Subscribe to leader transitions |
| `useHubInvoke()` | Access `invoke` and `send` operations |

The provider also handles the browser back/forward cache lifecycle. A persisted `pagehide` disposes the current connection and a persisted `pageshow` increments a generation counter to create a fresh instance.

---

## 6. SignalR Server Architecture

The server-side hub is:

```text
PingMe.Api/Hubs/ChatHub.cs
```

It is mapped by the API host:

```csharp
app.MapHub<ChatHub>("/hubs/chat");
```

The hub is the real-time server boundary. It receives method calls from SignalR clients, delegates application work to injected services, and sends events to connected clients/groups.

### Authentication

The API uses JWT Bearer authentication. The JWT bearer event reads the `access_token` query parameter for SignalR requests:

```csharp
OnMessageReceived = ctx =>
{
    var token = ctx.Request.Query["access_token"];
    if (!string.IsNullOrEmpty(token))
        ctx.Token = token;

    return Task.CompletedTask;
};
```

This supports browser SignalR transports that send the token in the query string for WebSocket/SSE requests. Production deployments should use HTTPS/WSS because query-string tokens require careful handling in logs and infrastructure.

### Server-side groups

The Shared Hub's group aggregation is coordinated with the server's `UpdateGroups` method. The server remains the authority for whether a connection may join a group. Client-side group requests must not be treated as authorization; the hub must validate user, organization and chat membership before joining.

### SignalR server scaling

A SignalR connection is established to one API instance. When the API is deployed with multiple instances, the Redis backplane distributes SignalR messages between instances so that clients connected to different instances can still receive hub broadcasts.

---

## 7. Redis Architecture

Redis has multiple independent responsibilities in this repository. It is not the same thing as the browser Shared Hub.

### 7.1 Redis connection

The API registers a shared `IConnectionMultiplexer` using `StackExchange.Redis`:

```csharp
builder.Services.AddSingleton<IConnectionMultiplexer>(
    ConnectionMultiplexer.Connect(
        builder.Configuration["Redis:ConnectionString"]!));
```

Infrastructure services obtain Redis database and Pub/Sub access from this multiplexer.

### 7.2 SignalR Redis backplane

SignalR is configured with:

```csharp
builder.Services.AddSignalR()
    .AddStackExchangeRedis(
        builder.Configuration["Redis:ConnectionString"]!);
```

The backplane distributes SignalR messages between backend application instances.

```text
Browser A ── SignalR ──> API instance 1
                            |
                            v
                         Redis
                            ^
                            |
Browser B ── SignalR ──> API instance 2
```

The backplane is useful when the backend is scaled horizontally. It does not merge browser tabs and does not elect a browser-side leader.

### 7.3 Presence state

`PresenceService` stores a user's online connection ID under:

```text
user:online:<userId>
```

The value is set with a 30-second expiry. The service can remove the key when the user goes offline and can enumerate keys matching `user:online:*`.

This is a short-lived presence marker, not a permanent user record.

### 7.4 Notification Pub/Sub

`NotificationService` uses Redis in two ways:

**Unread counters**

Unread counts are stored as a Redis hash per user:

```text
Key: unread:<userId>
Field: <conversationId>
Value: unread message count
```

A new message increments the conversation field. Marking a conversation as read deletes that field. This state is separate from the transient Pub/Sub message.

**Notification channel**

The publisher sends serialized notification payloads to:

```text
pingme:notifications
```

`NotificationSubscriberService` subscribes to that channel and forwards each notification through SignalR:

```csharp
await _hub.Clients.User(notification.RecipientId)
    .SendAsync("ReceiveNotification", notification);
```

Flow:

```mermaid
sequenceDiagram
    participant S as Message/Notification Service
    participant R as Redis
    participant B as NotificationSubscriberService
    participant H as SignalR Hub Context
    participant C as Recipient Client

    S->>R: Increment unread hash
    S->>R: Publish pingme:notifications
    R-->>B: Pub/Sub message
    B->>B: Deserialize notification
    B->>H: Clients.User(recipientId)
    H-->>C: ReceiveNotification
```

### 7.5 Redis responsibility summary

| Redis area | Data / mechanism | Purpose |
|---|---|---|
| SignalR backplane | SignalR-managed Redis channels | Cross-instance SignalR message distribution |
| Presence | `user:online:<userId>` with 30-second TTL | Short-lived online state |
| Unread counts | `unread:<userId>` hash | Per-conversation unread counts |
| Notifications | `pingme:notifications` Pub/Sub channel | Forward notification events to API instances |

**Important:** Redis Pub/Sub is transient. The unread hash is stored separately so unread counts can survive a page refresh/reconnect independently of whether a notification subscriber was online at publish time.

---

## 8. MongoDB Persistence Architecture

MongoDB access is centralized in:

```text
PingMe.Infrastructure/Data/MongoDbContext.cs
```

`MongoDbContext` reads the MongoDB connection string and database name from configuration and exposes typed collections through `GetCollection<T>()`.

Repository classes use this context to perform collection-level persistence. Service classes coordinate application operations and use repository/service abstractions.

The context also creates indexes for frequently queried collections. The checked-in index setup includes:

| Collection | Index intent |
|---|---|
| `messages` | Organization + chat + descending sent time |
| `direct_chats` | Unique organization + user pair |
| `groups` | Organization + descending update time |
| `group_members` | Unique group + user; organization + user lookup |
| `tickets` | Workspace + creation time, unique ticket number, status, priority, assignee and creator |

The indexes reflect the query patterns expected by the repository/service layer. Index changes should be reviewed alongside the corresponding query filters and data volume.

---

## 9. Runtime Communication Flows

### 9.1 REST request

```text
React component
    |
    v
Axios API client
    |
    v
ASP.NET Core middleware
    |
    v
Controller
    |
    v
Core service interface
    |
    v
Infrastructure service/repository
    |
    v
MongoDB or Redis
    |
    v
HTTP response
```

### 9.2 Real-time hub request from a follower tab

```text
Follower React component
    |
    v
useHubInvoke() / useSharedHub()
    |
    v
SharedHubConnection.invoke()
    |
    v
BroadcastChannel: invoke
    |
    v
Leader SharedHubConnection
    |
    v
SignalR HubConnection.invoke()
    |
    v
ASP.NET Core ChatHub
    |
    v
Service / repository
    |
    v
BroadcastChannel: invoke-result
    |
    v
Follower Promise resolves or rejects
```

### 9.3 Server event delivery to tabs

```text
Server service / ChatHub
    |
    v
SignalR event
    |
    v
Leader's registered event handler
    |
    +------> Leader local event handlers
    |
    v
BroadcastChannel: event
    |
    +------> Follower A local handlers
    +------> Follower B local handlers
    +------> Follower C local handlers
```

### 9.4 Group membership

```text
Components across browser tabs
       |
       v
Local ref-counted group requests
       |
       v
Each tab publishes desired groups
       |
       v
Leader calculates union of desired groups
       |
       v
Debounce + batch (max 100 per call)
       |
       v
ChatHub.UpdateGroups(join, leave)
       |
       v
Server validates membership and updates connection groups
```

---

## 10. Docker and Deployment Architecture

The root `docker-compose.yml` defines four services:

```mermaid
flowchart TB
    Browser["Browser"]
    Nginx["client container<br/>Nginx :80"]
    API["api container<br/>ASP.NET Core :8080"]
    Mongo["mongo container<br/>MongoDB :27017"]
    Redis["redis container<br/>Redis :6379"]

    Browser -->|"HTTP"| Nginx
    Browser -->|"REST / SignalR"| API
    Nginx -.->|"Static assets"| Browser
    API --> Mongo
    API --> Redis
```

| Compose service | Image/build | Container port | Host port |
|---|---|---:|---:|
| `client` | Multi-stage Node build + Nginx Alpine | 80 | 3000 |
| `api` | Multi-stage .NET 8 SDK + ASP.NET runtime | 8080 | 8080 |
| `mongo` | `mongo:7` | 27017 | 27017 |
| `redis` | `redis:7-alpine` | 6379 | 6379 |

### 10.1 API Dockerfile

The API image uses a multi-stage build:

1. .NET 8 SDK image restores and publishes the API.
2. ASP.NET 8 runtime image contains only the published application.
3. The container exposes port `8080`.
4. The entry point runs `PingMe.Api.dll`.

### 10.2 Client Dockerfile

The frontend image also uses a multi-stage build:

1. Node 20 Alpine installs dependencies.
2. Vite builds the React application using the supplied `VITE_*` build arguments.
3. Nginx Alpine serves the generated `dist` directory.
4. `nginx.conf` provides SPA fallback routing and static asset caching.

The frontend environment values are build-time values. Changing the API or hub URL requires rebuilding the client image.

### 10.3 Compose networking

Containers communicate using Compose service DNS names:

```text
api -> mongo:27017
api -> redis:6379
```

The browser does not resolve Compose-only service names. The Vite API and hub URLs passed to the client build must be browser-reachable addresses, such as the host's public domain or mapped host ports.

### 10.4 Start and inspect the stack

Run from the repository root:

```bash
docker compose up --build
```

Detached:

```bash
docker compose up --build -d
```

Inspect services and logs:

```bash
docker compose ps
docker compose logs -f
docker compose logs -f api
docker compose logs -f client
```

Stop:

```bash
docker compose down
```

Remove containers and the MongoDB volume:

```bash
docker compose down -v
```

`docker compose down -v` deletes the persisted MongoDB volume and its local data.

---

## 11. Configuration Boundaries

Configuration is split between backend configuration and Vite frontend build-time configuration.

### Backend configuration

The backend reads settings through ASP.NET Core configuration:

| Key | Used for |
|---|---|
| `MongoDB:ConnectionString` | MongoDB connection |
| `MongoDB:Database` | Database selection |
| `Redis:ConnectionString` | Redis multiplexer and SignalR backplane |
| `Jwt:Secret` | JWT signing key |
| `Jwt:Issuer` | JWT issuer validation |
| `Jwt:Audience` | JWT audience validation |
| `Jwt:ExpiryMinutes` | Token lifetime configuration |
| `Google:ClientId` | Google authentication |
| `Cloudinary:*` | File upload integration |
| `Resend:*` | Email integration |
| `Turn:*` | TURN provider integration |

Use environment variables, .NET User Secrets or a secret manager for credentials. Do not commit production credentials.

### Frontend configuration

Vite variables are prefixed with `VITE_`:

```env
VITE_API_URL=http://localhost:8080/api
VITE_HUB_URL=http://localhost:8080/hubs/chat
VITE_GOOGLE_CLIENT_ID=your-google-client-id
VITE_TENOR_API_KEY=your-tenor-api-key
```

Anything exposed through `VITE_` is bundled into browser-accessible code. Do not put private credentials or server secrets in these variables.

---

## 12. Technology and Runtime Dependencies

| Area | Technology |
|---|---|
| Backend runtime | .NET 8 / ASP.NET Core |
| Backend API | ASP.NET Core Controllers |
| Real-time server | ASP.NET Core SignalR |
| Real-time browser client | `@microsoft/signalr` |
| Frontend | React 18, TypeScript |
| Frontend build | Vite |
| Browser tab coordination | Web Locks API, BroadcastChannel |
| Database | MongoDB, MongoDB.Driver |
| Cache / distributed coordination | Redis, StackExchange.Redis |
| SignalR scale-out | SignalR Redis backplane |
| Authentication | JWT Bearer |
| Password hashing | BCrypt |
| File storage integration | Cloudinary |
| Email integration | Resend |
| API documentation | Swagger / Swashbuckle |
| Static web server | Nginx |
| Containerization | Docker, Docker Compose |

---

## 13. Engineering Notes and Operational Boundaries

1. **Shared Hub and Redis solve different scaling problems.** Shared Hub reduces duplicate SignalR connections from tabs in one browser context. Redis backplane distributes SignalR messages between backend instances.
2. **The browser leader is not a server leader.** Its leadership is scoped to a browser context and user/hub key.
3. **The server is the authorization authority.** The client may request groups, but the hub must validate membership before joining them.
4. **REST and SignalR remain separate.** Use REST for request/response endpoints and SignalR for real-time communication.
5. **Redis Pub/Sub is not durable messaging.** The current notification flow separately stores unread counts in Redis hashes.
6. **Presence has a TTL.** The current online marker uses a 30-second expiry; consumers should account for expiry and refresh behaviour.
7. **Frontend build configuration is public.** Never place secrets in Vite `VITE_*` variables.
8. **Production CORS must be restricted.** The checked-in API setup currently allows any origin through `SetIsOriginAllowed(_ => true)` with credentials; replace this with an explicit trusted-origin list before production exposure.
9. **Protect Redis and MongoDB.** Do not expose their ports publicly without appropriate network controls and authentication.
10. **Use HTTPS/WSS.** Secure REST, SignalR and authentication traffic in production.
11. **Review secret handling.** The uploaded source archive contains credential-like configuration values and a development JWT secret in Compose. Treat real credentials as exposed, rotate them, and move replacements into a secret manager/environment.
12. **Review encryption claims separately.** The presence of client-side cryptographic helpers alone does not establish a complete, audited end-to-end encryption architecture.

---

## 14. Useful Source Files for Architecture Changes

| Concern | Start here |
|---|---|
| Application composition / DI | `PingMe.Api/Program.cs` |
| SignalR server methods and groups | `PingMe.Api/Hubs/ChatHub.cs` |
| Redis notification consumer | `PingMe.Api/BackgroundServices/NotificationSubscriberService.cs` |
| Shared Hub engine | `PingMe.Client/src/lib/sharedHub/SharedHubConnection.ts` |
| Shared Hub React lifecycle | `PingMe.Client/src/lib/sharedHub/SharedHubProvider.tsx` |
| Application-specific hub wrapper | `PingMe.Client/src/lib/sharedHub/ChatHubConnection.tsx` |
| Cross-tab message contract | `PingMe.Client/src/lib/sharedHub/Protocol.ts` |
| MongoDB context and indexes | `PingMe.Infrastructure/Data/MongoDbContext.cs` |
| Redis key/value operations | `PingMe.Infrastructure/Services/RedisService.cs` |
| Presence | `PingMe.Infrastructure/Services/PresenceService.cs` |
| Notification publishing and unread counts | `PingMe.Infrastructure/Services/NotificationService.cs` |
| API container | `PingMe.Api/Dockerfile` |
| Frontend container | `PingMe.Client/Dockerfile` |
| Nginx static hosting | `PingMe.Client/nginx.conf` |
| Multi-container topology | `docker-compose.yml` |

---

*This README documents the architecture represented by the repository snapshot. When implementation details change, update the corresponding diagrams, configuration tables and source-file references alongside the code.*
