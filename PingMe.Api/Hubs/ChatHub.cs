using System.Collections.Concurrent;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using PingMe.Core.DTOs;
using PingMe.Core.Interfaces;

namespace PingMe.Api.Hubs;

[Authorize]
public class ChatHub : Hub
{
    private readonly IMessageService _messageService;
    private readonly IPresenceService _presenceService;
    private readonly IDirectChatService _directChatService;
    private readonly IGroupService _groupService;
    private readonly INotificationService _notificationService;
    private readonly IOrganizationMemberRepository _orgMemberRepo;

    private sealed record ActiveCallSession(
        string OwnerConnectionId,
        string OtherUserId,
        string ChatId,
        string CallType,
        string Status,
        long? StartedAtMs);

    private static readonly ConcurrentDictionary<string, ActiveCallSession> _activeUserCalls = new();
    private static readonly ConcurrentDictionary<string, HashSet<string>> _userConnections = new();
    private static readonly object _connLock = new();

    private static string UserSessionGroup(string userId) => $"user-session:{userId}";

    private static bool AddConnection(string userId, string connectionId)
    {
        lock (_connLock)
        {
            var set = _userConnections.GetOrAdd(userId, _ => new HashSet<string>());
            var wasEmpty = set.Count == 0;
            set.Add(connectionId);
            return wasEmpty;
        }
    }

    private static bool RemoveConnection(string userId, string connectionId)
    {
        lock (_connLock)
        {
            if (!_userConnections.TryGetValue(userId, out var set)) return true;
            set.Remove(connectionId);
            if (set.Count > 0) return false;
            _userConnections.TryRemove(userId, out _);
            return true;
        }
    }

    public ChatHub(
        IMessageService messageService,
        IPresenceService presenceService,
        IDirectChatService directChatService,
        IGroupService groupService,
        INotificationService notificationService,
        IOrganizationMemberRepository orgMemberRepo)
    {
        _messageService = messageService;
        _presenceService = presenceService;
        _directChatService = directChatService;
        _groupService = groupService;
        _notificationService = notificationService;
        _orgMemberRepo = orgMemberRepo;
    }

    public override async Task OnConnectedAsync()
    {
        var userId = Context.UserIdentifier!;

        AddConnection(userId, Context.ConnectionId);
        await Groups.AddToGroupAsync(Context.ConnectionId, UserSessionGroup(userId));
        await _presenceService.SetOnlineAsync(userId, Context.ConnectionId);

        var onlineUsers = await _presenceService.GetOnlineUsersAsync();
        await Clients.Caller.SendAsync("OnlineUsers", onlineUsers);

        await Clients.Others.SendAsync("UserOnline", userId);

        // If this account already has an active call in another window/device, sync it immediately
        if (_activeUserCalls.TryGetValue(userId, out var activeCall) &&
            activeCall.OwnerConnectionId != Context.ConnectionId)
        {
            await Clients.Caller.SendAsync("CallSyncState", new
            {
                Status = activeCall.Status,
                RemoteUserId = activeCall.OtherUserId,
                ChatId = activeCall.ChatId,
                CallType = activeCall.CallType,
                StartedAtMs = activeCall.StartedAtMs,
            });
        }

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? ex)
    {
        var userId = Context.UserIdentifier!;

        var isLastConnection = RemoveConnection(userId, Context.ConnectionId);
        if (isLastConnection)
        {
            await _presenceService.SetOfflineAsync(userId);
            await Clients.Others.SendAsync("UserOffline", userId);
        }

        // If the disconnecting tab owned an active call, end it cleanly for both peers and other tabs
        if (_activeUserCalls.TryGetValue(userId, out var activeCall) &&
            activeCall.OwnerConnectionId == Context.ConnectionId)
        {
            _activeUserCalls.TryRemove(userId, out _);
            if (_activeUserCalls.TryGetValue(activeCall.OtherUserId, out var peerCall) &&
                peerCall.OtherUserId == userId &&
                peerCall.ChatId == activeCall.ChatId)
            {
                _activeUserCalls.TryRemove(activeCall.OtherUserId, out _);
            }

            await Clients.GroupExcept(UserSessionGroup(userId), Context.ConnectionId)
                .SendAsync("CallSyncState", new { Status = "idle", ChatId = activeCall.ChatId });

            await Clients.User(activeCall.OtherUserId).SendAsync("CallEnded", new
            {
                EnderId = userId,
                ChatId = activeCall.ChatId,
            });
        }

        await base.OnDisconnectedAsync(ex);
    }

    /// <summary>
    /// Client joins a SignalR group for a chat (DM or group).
    /// The SignalR group name is scoped: "{orgId}:{chatId}" to prevent cross-org leakage.
    /// Validates the user actually has access before adding them to the group.
    /// </summary>
    public async Task JoinChat(string orgId, string chatId, string chatType)
    {
        var userId = Context.User!.FindFirstValue(ClaimTypes.NameIdentifier)!;

        var (allowed, reason) = await ValidateChatAccessAsync(orgId, chatId, chatType, userId);
        if (!allowed)
        {
            await Clients.Caller.SendAsync("Error", reason);
            return;
        }

        await Groups.AddToGroupAsync(Context.ConnectionId, SignalRGroupName(orgId, chatId));
    }

    public async Task LeaveChat(string orgId, string chatId)
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, SignalRGroupName(orgId, chatId));
    }

    /// <summary>
    /// Batch-updates chat group memberships for SharedHubConnection.
    /// Group keys have the form "{orgId}:{chatId}:{chatType}".
    /// Returns any group keys whose join was denied so the client does not retry them.
    /// </summary>
    public async Task<List<string>> UpdateGroups(string[] join, string[] leave)
    {
        var userId = Context.User!.FindFirstValue(ClaimTypes.NameIdentifier)!;
        var denied = new List<string>();

        if (leave is not null)
        {
            foreach (var key in leave)
            {
                var parts = key.Split(':');
                if (parts.Length >= 2)
                {
                    await Groups.RemoveFromGroupAsync(
                        Context.ConnectionId,
                        SignalRGroupName(parts[0], parts[1]));
                }
            }
        }

        if (join is not null)
        {
            foreach (var key in join)
            {
                var parts = key.Split(':');
                if (parts.Length < 2)
                {
                    denied.Add(key);
                    continue;
                }

                var orgId = parts[0];
                var chatId = parts[1];
                var chatType = parts.Length >= 3 ? parts[2] : "dm";

                var (allowed, _) = await ValidateChatAccessAsync(orgId, chatId, chatType, userId);
                if (!allowed)
                {
                    denied.Add(key);
                    continue;
                }

                await Groups.AddToGroupAsync(
                    Context.ConnectionId,
                    SignalRGroupName(orgId, chatId));
            }
        }

        return denied;
    }

    /// <summary>Fast health-check endpoint used by SharedHubConnection on tab resume/online events.</summary>
    public Task Ping() => Task.CompletedTask;

    /// <summary>Returns currently online user IDs for newly attached follower tabs.</summary>
    public Task<List<string>> GetOnlineUsers() => _presenceService.GetOnlineUsersAsync();

    /// <summary>Returns any active call session for this user so newly attached tabs stay synchronized.</summary>
    public Task<object?> GetActiveCallState()
    {
        var userId = Context.UserIdentifier;
        if (string.IsNullOrEmpty(userId) || !_activeUserCalls.TryGetValue(userId, out var activeCall))
            return Task.FromResult<object?>(null);

        object payload = new
        {
            Status = activeCall.Status,
            RemoteUserId = activeCall.OtherUserId,
            ChatId = activeCall.ChatId,
            CallType = activeCall.CallType,
            StartedAtMs = activeCall.StartedAtMs,
        };
        return Task.FromResult<object?>(payload);
    }

    private async Task<(bool Allowed, string? Reason)> ValidateChatAccessAsync(
        string orgId,
        string chatId,
        string chatType,
        string userId)
    {
        if (!await _orgMemberRepo.IsMemberAsync(orgId, userId))
            return (false, "Not a member of this organization.");

        bool hasAccess;
        if (chatType == "group")
            hasAccess = await _groupService.IsGroupMemberAsync(chatId, userId);
        else
        {
            var chat = await _directChatService.GetByIdAsync(chatId, orgId, userId);
            hasAccess = chat is not null;
        }

        return hasAccess ? (true, null) : (false, "Access denied to this chat.");
    }

    /// <summary>
    /// Sends an encrypted message. The message is validated, persisted, and
    /// broadcast only to members of the org-scoped SignalR group.
    /// </summary>
    public async Task SendMessage(SendOrgMessageDto dto)
    {
        var senderId = Context.User!.FindFirstValue(ClaimTypes.NameIdentifier)!;

        // The service validates org + chat access internally
        var message = await _messageService.SaveAsync(
            dto.OrganizationId,
            dto.ChatId,
            dto.ChatType,
            senderId,
            dto.Ciphertext,
            dto.Nonce,
            dto.SelfCiphertext,
            dto.SelfNonce,
            dto.Type ?? "text",
            dto.FileUrl,
            dto.FileName,
            dto.FileType,
            dto.FileSize);

        var groupName = SignalRGroupName(dto.OrganizationId, dto.ChatId);

        await Clients.Group(groupName).SendAsync("ReceiveMessage", new
        {
            message.Id,
            message.OrganizationId,
            ChatId = message.ChatId,
            ChatType = message.ChatType,
            message.SenderId,
            message.Ciphertext,
            message.Nonce,
            message.SelfCiphertext,
            message.SelfNonce,
            message.Type,
            message.SentAt,
            message.FileUrl,
            message.FileName,
            message.FileType,
            message.FileSize
        });

        // Push notification to participants not in the SignalR group
        if (dto.ChatType == "dm")
        {
            var chat = await _directChatService.GetByIdAsync(dto.ChatId, dto.OrganizationId, senderId);
            if (chat is not null)
            {
                var recipientId = chat.OtherUserId;
                await _notificationService.PublishNewMessageAsync(new MessageNotificationDto
                {
                    RecipientId = recipientId,
                    ConversationId = dto.ChatId,
                    SenderId = senderId,
                    MessageId = message.Id,
                    SentAt = message.SentAt
                });
            }
        }
        else // group
        {
            var group = await _groupService.GetByIdAsync(dto.ChatId, dto.OrganizationId, senderId);
            if (group is not null)
            {
                foreach (var member in group.Members.Where(m => m.UserId != senderId))
                {
                    await _notificationService.PublishNewMessageAsync(new MessageNotificationDto
                    {
                        RecipientId = member.UserId,
                        ConversationId = dto.ChatId,
                        SenderId = senderId,
                        MessageId = message.Id,
                        SentAt = message.SentAt
                    });
                }
            }
        }
    }

    /// <summary>
    /// Edits an existing message's ciphertext.
    /// </summary>
    public async Task EditMessage(EditOrgMessageDto dto)
    {
        var senderId = Context.User!.FindFirstValue(ClaimTypes.NameIdentifier)!;

        var message = await _messageService.EditAsync(
            dto.OrganizationId,
            dto.ChatId,
            dto.MessageId,
            senderId,
            dto.Ciphertext,
            dto.Nonce,
            dto.SelfCiphertext,
            dto.SelfNonce);

        if (message is not null)
        {
            var groupName = SignalRGroupName(dto.OrganizationId, dto.ChatId);
            await Clients.Group(groupName).SendAsync("MessageEdited", new
            {
                MessageId = message.Id,
                ChatId = message.ChatId,
                Ciphertext = message.Ciphertext,
                Nonce = message.Nonce,
                SelfCiphertext = message.SelfCiphertext,
                SelfNonce = message.SelfNonce,
                IsEdited = message.IsEdited,
                EditedAt = message.EditedAt
            });
        }
    }

    /// <summary>
    /// Deletes a message (for everyone or just for the requesting user).
    /// </summary>
    public async Task DeleteMessage(DeleteMessageDto dto)
    {
        var requesterId = Context.User!.FindFirstValue(ClaimTypes.NameIdentifier)!;

        var message = await _messageService.DeleteAsync(
            dto.OrganizationId,
            dto.ChatId,
            dto.MessageId,
            requesterId,
            dto.DeleteForEveryone);

        if (message is not null)
        {
            var groupName = SignalRGroupName(dto.OrganizationId, dto.ChatId);
            if (dto.DeleteForEveryone)
            {
                await Clients.Group(groupName).SendAsync("MessageDeleted", new
                {
                    MessageId = dto.MessageId,
                    ChatId = dto.ChatId,
                    DeleteForEveryone = true,
                    UserId = requesterId
                });
            }
            else
            {
                await Clients.Caller.SendAsync("MessageDeleted", new
                {
                    MessageId = dto.MessageId,
                    ChatId = dto.ChatId,
                    DeleteForEveryone = false,
                    UserId = requesterId
                });
            }
        }
    }

    /// <summary>
    /// Toggles an emoji reaction on a message.
    /// </summary>
    public async Task ReactToMessage(ReactMessageDto dto)
    {
        var requesterId = Context.User!.FindFirstValue(ClaimTypes.NameIdentifier)!;

        var reactions = await _messageService.ReactAsync(
            dto.OrganizationId,
            dto.ChatId,
            dto.MessageId,
            requesterId,
            dto.Emoji);

        var groupName = SignalRGroupName(dto.OrganizationId, dto.ChatId);
        await Clients.Group(groupName).SendAsync("MessageReactionUpdated", new
        {
            MessageId = dto.MessageId,
            ChatId = dto.ChatId,
            Reactions = reactions
        });
    }

    // Typing indicators — org-scoped
    public async Task StartTyping(string orgId, string chatId)
    {
        var userId = Context.UserIdentifier;
        var groupName = SignalRGroupName(orgId, chatId);
        await Clients.OthersInGroup(groupName)
            .SendAsync("UserTyping", userId, chatId);
    }

    public async Task StopTyping(string orgId, string chatId)
    {
        var userId = Context.UserIdentifier;
        var groupName = SignalRGroupName(orgId, chatId);
        await Clients.OthersInGroup(groupName)
            .SendAsync("UserStoppedTyping", userId, chatId);
    }

    // ── WebRTC Call Signaling ────────────────────────────────────────────────

    /// <summary>
    /// Initiates a call from the caller to the target user.
    /// Sends an incoming call notification with the SDP offer to the callee.
    /// callType: "audio" | "video"
    /// </summary>
    public async Task InitiateCall(string calleeUserId, string chatId, string callType, string sdpOffer)
    {
        var callerId = Context.UserIdentifier!;

        _activeUserCalls[callerId] = new ActiveCallSession(
            Context.ConnectionId, calleeUserId, chatId, callType, "calling", null);

        await Clients.User(calleeUserId).SendAsync("IncomingCall", new
        {
            CallerId = callerId,
            ChatId = chatId,
            CallType = callType,
            SdpOffer = sdpOffer,
        });

        await Clients.GroupExcept(UserSessionGroup(callerId), Context.ConnectionId)
            .SendAsync("CallSyncState", new
            {
                Status = "calling",
                RemoteUserId = calleeUserId,
                ChatId = chatId,
                CallType = callType,
                StartedAtMs = (long?)null,
            });
    }

    /// <summary>
    /// Sends the SDP answer from the callee back to the caller.
    /// </summary>
    public async Task AnswerCall(string callerUserId, string chatId, string sdpAnswer)
    {
        var calleeId = Context.UserIdentifier!;
        var startedAtMs = DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();

        var callType = _activeUserCalls.TryGetValue(callerUserId, out var callerSession)
            ? callerSession.CallType
            : "audio";

        if (callerSession != null && callerSession.ChatId == chatId)
        {
            _activeUserCalls[callerUserId] = callerSession with
            {
                Status = "in-call",
                StartedAtMs = startedAtMs,
            };
        }

        _activeUserCalls[calleeId] = new ActiveCallSession(
            Context.ConnectionId, callerUserId, chatId, callType, "in-call", startedAtMs);

        await Clients.User(callerUserId).SendAsync("CallAnswered", new
        {
            CalleeId = calleeId,
            ChatId = chatId,
            SdpAnswer = sdpAnswer,
            StartedAtMs = startedAtMs,
        });

        await Clients.GroupExcept(UserSessionGroup(calleeId), Context.ConnectionId)
            .SendAsync("CallSyncState", new
            {
                Status = "in-call",
                RemoteUserId = callerUserId,
                ChatId = chatId,
                CallType = callType,
                StartedAtMs = startedAtMs,
            });
    }

    /// <summary>
    /// Relays a WebRTC ICE candidate to the target peer.
    /// </summary>
    public async Task SendIceCandidate(string targetUserId, string chatId, string candidate)
    {
        var senderId = Context.UserIdentifier!;

        await Clients.User(targetUserId).SendAsync("IceCandidate", new
        {
            SenderId = senderId,
            ChatId = chatId,
            Candidate = candidate,
        });
    }

    /// <summary>
    /// Notifies the caller that the callee declined the call.
    /// </summary>
    public async Task DeclineCall(string callerUserId, string chatId)
    {
        var calleeId = Context.UserIdentifier!;

        ClearCallIfMatches(callerUserId, chatId);
        ClearCallIfMatches(calleeId, chatId);

        await Clients.User(callerUserId).SendAsync("CallDeclined", new
        {
            CalleeId = calleeId,
            ChatId = chatId,
        });

        await Clients.GroupExcept(UserSessionGroup(calleeId), Context.ConnectionId)
            .SendAsync("CallSyncState", new { Status = "idle", ChatId = chatId });
    }

    /// <summary>
    /// Notifies the other participant (and other sessions of this account) that this user ended the call.
    /// </summary>
    public async Task EndCall(string otherUserId, string chatId)
    {
        var enderId = Context.UserIdentifier!;

        ClearCallIfMatches(enderId, chatId);
        ClearCallIfMatches(otherUserId, chatId);

        await Clients.User(otherUserId).SendAsync("CallEnded", new
        {
            EnderId = enderId,
            ChatId = chatId,
        });

        await Clients.GroupExcept(UserSessionGroup(enderId), Context.ConnectionId)
            .SendAsync("CallEnded", new
            {
                EnderId = enderId,
                ChatId = chatId,
            });
    }

    /// <summary>
    /// Notifies caller that callee is already in another call.
    /// </summary>
    public async Task BusyCall(string callerUserId, string chatId)
    {
        var calleeId = Context.UserIdentifier!;

        ClearCallIfMatches(callerUserId, chatId);

        await Clients.User(callerUserId).SendAsync("CallBusy", new
        {
            CalleeId = calleeId,
            ChatId = chatId,
        });
    }

    private static void ClearCallIfMatches(string userId, string chatId)
    {
        if (_activeUserCalls.TryGetValue(userId, out var session) && session.ChatId == chatId)
        {
            _activeUserCalls.TryRemove(userId, out _);
        }
    }

    /// <summary>Produces an org-scoped SignalR group name: "{orgId}:{chatId}"</summary>
    private static string SignalRGroupName(string orgId, string chatId)
        => $"{orgId}:{chatId}";
}