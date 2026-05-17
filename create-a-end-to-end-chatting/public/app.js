const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const iconPaths = {
  search: "M21 21l-4.35-4.35m1.35-5.15a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Z",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v10H6V11Z",
  phone:
    "M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.91.32 1.8.59 2.65a2 2 0 0 1-.45 2.11L8 9.73a16 16 0 0 0 6.27 6.27l1.25-1.25a2 2 0 0 1 2.11-.45c.85.27 1.74.47 2.65.59A2 2 0 0 1 22 16.92Z",
  video: "M23 7l-7 5 7 5V7ZM1 5h15v14H1V5Z",
  info: "M12 16v-4M12 8h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
  paperclip:
    "M21.44 11.05 12.25 20.24a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 1 1-2.82-2.82l8.48-8.49",
  sparkles:
    "M12 3l1.72 4.28L18 9l-4.28 1.72L12 15l-1.72-4.28L6 9l4.28-1.72L12 3ZM5 14l.88 2.12L8 17l-2.12.88L5 20l-.88-2.12L2 17l2.12-.88L5 14ZM19 14l.88 2.12L22 17l-2.12.88L19 20l-.88-2.12L16 17l2.12-.88L19 14Z",
  send: "M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z",
  x: "M18 6 6 18M6 6l12 12",
  mic: "M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3ZM19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8",
  camera:
    "M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h3l2-3h8l2 3h3a2 2 0 0 1 2 2v11ZM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  screen: "M3 4h18v12H3V4ZM8 20h8M12 16v4",
  "phone-off":
    "M10.68 13.31a16 16 0 0 0 3.01 3.01l1.26-1.26a2 2 0 0 1 2.11-.45c.85.27 1.74.47 2.65.59A2 2 0 0 1 21.44 17v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.79 19.79 0 0 1 1.56 4.3 2 2 0 0 1 3.55 2h3a2 2 0 0 1 2 1.72c.12.91.32 1.8.59 2.65a2 2 0 0 1-.45 2.11L8.43 9.74M22 2 2 22",
  file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6ZM14 2v6h6"
};

const palette = ["#0f766e", "#2563eb", "#b45309", "#be123c", "#6d28d9", "#047857", "#c2410c"];
const smartReplies = ["On it.", "Calling you now.", "Send the file here.", "Looks good to me.", "I will check and reply."];
const reactionChoices = ["👍", "❤️", "😂", "🔥", "✅"];
const chunkSize = 256 * 1024;
const maxBufferedBytes = 8 * 1024 * 1024;

const elements = {};
const state = {
  ws: null,
  reconnectTimer: null,
  connected: false,
  profile: loadProfile(),
  self: null,
  rooms: [],
  users: new Map(),
  messages: new Map(),
  unread: new Map(),
  activeChat: { kind: "room", id: "general" },
  view: "chats",
  search: "",
  typing: new Map(),
  encryptionKeys: readJson("pulse:room-keys", {}, localStorage),
  editMessageId: null,
  replyTo: null,
  call: null,
  rtcSessions: new Map(),
  fileTransfers: new Map(),
  detailsOpen: true
};

document.addEventListener("DOMContentLoaded", init);

function init() {
  collectElements();
  installIcons();
  bindEvents();
  renderProfile();
  renderAll();
  connect();
}

function collectElements() {
  [
    "appShell",
    "connectionPill",
    "profileButton",
    "selfAvatar",
    "selfName",
    "selfAbout",
    "chatSearch",
    "statusStrip",
    "chatList",
    "headerAvatar",
    "chatTitle",
    "chatMeta",
    "qualityBadge",
    "encryptButton",
    "audioCallButton",
    "videoCallButton",
    "infoButton",
    "messagePane",
    "typingLine",
    "replyPreview",
    "messageInput",
    "sendButton",
    "attachButton",
    "emojiButton",
    "fileInput",
    "detailsPanel",
    "closeDetails",
    "detailTitle",
    "detailMeta",
    "detailKeyButton",
    "encryptionState",
    "transferList",
    "starredList",
    "activePeople",
    "smartReplies",
    "callDock",
    "remoteVideo",
    "remoteFallback",
    "localVideo",
    "callTitle",
    "callState",
    "qualitySegment",
    "muteButton",
    "cameraButton",
    "screenButton",
    "endCallButton",
    "toastStack",
    "modalRoot"
  ].forEach((id) => {
    elements[id] = document.getElementById(id);
  });
}

function installIcons() {
  $$("[data-icon]").forEach((node) => {
    node.innerHTML = icon(node.dataset.icon, 18);
  });
  $$("[data-icon-button]").forEach((node) => {
    node.innerHTML = icon(node.dataset.iconButton, 19);
  });
}

function bindEvents() {
  elements.profileButton.addEventListener("click", openProfileModal);
  elements.chatSearch.addEventListener("input", () => {
    state.search = elements.chatSearch.value.trim().toLowerCase();
    renderChatList();
  });

  $$(".segmented-tabs button").forEach((button) => {
    button.addEventListener("click", () => {
      state.view = button.dataset.view;
      $$(".segmented-tabs button").forEach((item) => item.classList.toggle("is-active", item === button));
      renderChatList();
    });
  });

  elements.chatList.addEventListener("click", (event) => {
    const item = event.target.closest("[data-chat-kind]");
    if (!item) return;
    selectChat(item.dataset.chatKind, item.dataset.chatId);
  });

  elements.statusStrip.addEventListener("click", (event) => {
    const item = event.target.closest("[data-user-id]");
    if (item) selectChat("dm", item.dataset.userId);
  });

  elements.messagePane.addEventListener("click", handleMessageAction);
  elements.messageInput.addEventListener("input", handleComposerInput);
  elements.messageInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      sendComposerMessage();
    }
  });
  elements.sendButton.addEventListener("click", sendComposerMessage);
  elements.attachButton.addEventListener("click", () => elements.fileInput.click());
  elements.fileInput.addEventListener("change", handleFileSelection);
  elements.emojiButton.addEventListener("click", openQuickReplyModal);
  elements.encryptButton.addEventListener("click", openRoomKeyModal);
  elements.detailKeyButton.addEventListener("click", openRoomKeyModal);
  elements.audioCallButton.addEventListener("click", () => inviteCall(false));
  elements.videoCallButton.addEventListener("click", () => inviteCall(true));
  elements.infoButton.addEventListener("click", () => setDetailsOpen(!state.detailsOpen));
  elements.closeDetails.addEventListener("click", () => setDetailsOpen(false));
  elements.endCallButton.addEventListener("click", () => endCurrentCall("Ended"));
  elements.muteButton.addEventListener("click", toggleMute);
  elements.cameraButton.addEventListener("click", toggleCamera);
  elements.screenButton.addEventListener("click", shareScreen);
  elements.qualitySegment.addEventListener("click", (event) => {
    const button = event.target.closest("[data-quality]");
    if (!button || !state.call) return;
    setCallQuality(button.dataset.quality);
  });
  elements.modalRoot.addEventListener("click", (event) => {
    if (event.target === elements.modalRoot) closeModal();
  });
}

function connect() {
  clearTimeout(state.reconnectTimer);
  const scheme = location.protocol === "https:" ? "wss" : "ws";
  const ws = new WebSocket(`${scheme}://${location.host}/ws`);
  state.ws = ws;

  ws.addEventListener("open", () => {
    state.connected = true;
    wsSend({ type: "hello", ...state.profile });
    renderConnection();
  });

  ws.addEventListener("message", (event) => {
    handleServerPayload(event.data).catch((error) => {
      console.error(error);
      toast("Something did not load", "The app kept running, but one event failed to render.");
    });
  });

  ws.addEventListener("close", () => {
    state.connected = false;
    renderConnection();
    state.reconnectTimer = setTimeout(connect, 1400);
  });

  ws.addEventListener("error", () => {
    state.connected = false;
    renderConnection();
  });
}

async function handleServerPayload(raw) {
  const payload = JSON.parse(raw);

  switch (payload.type) {
    case "init":
      state.self = payload.self;
      state.rooms = payload.rooms || [];
      state.users = new Map((payload.users || []).map((user) => [user.id, user]));
      state.messages.clear();
      (payload.messages || []).forEach(upsertMessage);
      renderProfile();
      renderAll();
      markCurrentRoomRead();
      break;
    case "presence:update":
      state.users = new Map((payload.users || []).map((user) => [user.id, user]));
      if (state.self && state.users.has(state.self.id)) state.self = state.users.get(state.self.id);
      renderProfile();
      renderAll();
      break;
    case "message:new":
      upsertMessage(payload.message);
      if (payload.message.roomId !== currentRoomId()) {
        state.unread.set(payload.message.roomId, (state.unread.get(payload.message.roomId) || 0) + 1);
      } else {
        markCurrentRoomRead();
      }
      await renderMessages();
      renderChatList();
      renderDetails();
      break;
    case "message:update":
      upsertMessage(payload.message);
      await renderMessages();
      renderChatList();
      renderDetails();
      break;
    case "message:reaction": {
      const message = findMessage(payload.roomId, payload.messageId);
      if (message) message.reactions = payload.reactions || {};
      await renderMessages();
      renderDetails();
      break;
    }
    case "room:read":
      applyReadReceipt(payload.roomId, payload.userId, payload.at);
      await renderMessages();
      break;
    case "typing":
      handleTyping(payload);
      break;
    case "peer:unavailable":
      toast("Peer unavailable", "That person is offline right now.");
      break;
    case "call:invite":
      handleIncomingCall(payload);
      break;
    case "call:accept":
      handleCallAccepted(payload);
      break;
    case "call:decline":
      handleCallDeclined(payload);
      break;
    case "call:end":
      handleRemoteCallEnded(payload);
      break;
    case "file:offer":
      handleIncomingFileOffer(payload);
      break;
    case "file:accept":
      handleFileAccepted(payload);
      break;
    case "file:decline":
      handleFileDeclined(payload);
      break;
    case "rtc:signal":
      handleRtcSignal(payload);
      break;
    default:
      break;
  }
}

function wsSend(payload) {
  if (!state.ws || state.ws.readyState !== WebSocket.OPEN) {
    toast("Offline", "Reconnecting to the chat server.");
    return false;
  }
  state.ws.send(JSON.stringify(payload));
  return true;
}

function renderAll() {
  renderConnection();
  renderHeader();
  renderStatusStrip();
  renderChatList();
  renderMessages();
  renderDetails();
  renderSmartReplies();
}

function renderConnection() {
  elements.connectionPill.textContent = state.connected ? "Online" : "Offline";
  elements.connectionPill.classList.toggle("is-online", state.connected);
}

function renderProfile() {
  const profile = state.self || state.profile;
  elements.selfAvatar.textContent = initials(profile.name);
  elements.selfAvatar.style.background = profile.color;
  elements.selfName.textContent = profile.name;
  elements.selfAbout.textContent = profile.about || (state.connected ? "Available" : "Connecting");
}

function renderHeader() {
  const chat = activeChatInfo();
  elements.headerAvatar.textContent = initials(chat.name);
  elements.headerAvatar.style.background = chat.color;
  elements.chatTitle.textContent = chat.name;
  elements.chatMeta.textContent = chat.meta;
  elements.detailTitle.textContent = chat.name;
  elements.detailMeta.textContent = chat.meta;

  const isDm = state.activeChat.kind === "dm";
  elements.audioCallButton.disabled = !isDm;
  elements.videoCallButton.disabled = !isDm;
  elements.attachButton.disabled = !isDm;
  elements.qualityBadge.textContent = roomHasKey(currentRoomId()) ? "Encrypted text" : "Secure calls/files";
}

function renderStatusStrip() {
  const people = onlinePeople().slice(0, 12);
  if (!people.length) {
    elements.statusStrip.innerHTML = `<div class="empty-inline">No active people</div>`;
    return;
  }

  elements.statusStrip.innerHTML = people
    .map(
      (user) => `
        <button class="status-person" type="button" data-user-id="${escapeHtml(user.id)}" title="${escapeHtml(user.name)}">
          <span class="avatar" style="background:${escapeHtml(user.color)}">${escapeHtml(initials(user.name))}</span>
          <span>${escapeHtml(firstName(user.name))}</span>
        </button>
      `
    )
    .join("");
}

function renderChatList() {
  const items = chatItems();
  const filtered = state.search
    ? items.filter((item) => `${item.name} ${item.preview}`.toLowerCase().includes(state.search))
    : items;

  if (!filtered.length) {
    elements.chatList.innerHTML = `<div class="empty-state"><div><strong>No matches</strong><span>Try another search.</span></div></div>`;
    return;
  }

  elements.chatList.innerHTML = filtered
    .map((item) => {
      const active = state.activeChat.kind === item.kind && state.activeChat.id === item.id;
      const unread = state.unread.get(item.roomId) || 0;
      return `
        <button class="chat-item ${active ? "is-active" : ""}" type="button" data-chat-kind="${item.kind}" data-chat-id="${escapeHtml(item.id)}">
          <span class="avatar" style="background:${escapeHtml(item.color)}">${escapeHtml(initials(item.name))}</span>
          <span>
            <strong>${escapeHtml(item.name)}</strong>
            <small>${escapeHtml(item.preview)}</small>
          </span>
          <span class="chat-item-meta">
            <span>${escapeHtml(item.time)}</span>
            ${unread ? `<span class="unread-pill">${unread > 9 ? "9+" : unread}</span>` : ""}
          </span>
        </button>
      `;
    })
    .join("");
}

async function renderMessages() {
  const roomId = currentRoomId();
  const messages = ensureMessages(roomId);
  if (!messages.length) {
    elements.messagePane.innerHTML = `
      <div class="empty-state">
        <div>
          <strong>${escapeHtml(activeChatInfo().name)}</strong>
          <span>${state.activeChat.kind === "dm" ? "Start with a message, call, or large file." : "Start the room conversation."}</span>
        </div>
      </div>
    `;
    elements.typingLine.textContent = "";
    return;
  }

  let previousDay = "";
  const rows = [];
  for (const message of messages) {
    const day = dayLabel(message.createdAt);
    if (day !== previousDay) {
      rows.push(`<div class="message-day">${escapeHtml(day)}</div>`);
      previousDay = day;
    }
    rows.push(await messageHtml(message));
  }
  elements.messagePane.innerHTML = rows.join("");
  elements.messagePane.scrollTop = elements.messagePane.scrollHeight;
}

async function messageHtml(message) {
  const mine = message.senderId === state.self?.id;
  const sender = state.users.get(message.senderId) || {
    name: message.senderName,
    color: message.senderColor
  };
  const text = await displayMessageText(message);
  const readCount = Object.keys(message.readBy || {}).length;
  const edited = message.editedAt && !message.deletedAt ? "edited" : "";
  const reactions = Object.entries(message.reactions || {})
    .filter(([, users]) => users.length)
    .map(
      ([emoji, users]) =>
        `<button type="button" data-action="react" data-message-id="${message.id}" data-emoji="${escapeHtml(emoji)}">${escapeHtml(emoji)} ${users.length}</button>`
    )
    .join("");
  const starred = message.starredBy?.[state.self?.id] ? "Starred" : "Star";
  const canEdit = mine && message.kind === "text" && !message.deletedAt;
  const body =
    message.kind === "file"
      ? fileMessageHtml(message)
      : `<div class="message-text">${text}</div>`;

  return `
    <article class="message-row ${mine ? "is-mine" : ""}" data-message-id="${message.id}">
      ${mine ? "" : `<span class="avatar" style="background:${escapeHtml(sender.color || "#2563eb")}">${escapeHtml(initials(sender.name))}</span>`}
      <div class="bubble">
        ${mine ? "" : `<div class="message-author">${escapeHtml(sender.name || "Guest")}</div>`}
        ${body}
        ${reactions ? `<div class="reaction-row">${reactions}</div>` : ""}
        <div class="message-actions">
          ${reactionChoices
            .map(
              (emoji) =>
                `<button type="button" data-action="react" data-message-id="${message.id}" data-emoji="${escapeHtml(emoji)}">${escapeHtml(emoji)}</button>`
            )
            .join("")}
          <button type="button" data-action="reply" data-message-id="${message.id}">Reply</button>
          <button type="button" data-action="star" data-message-id="${message.id}">${starred}</button>
          ${canEdit ? `<button type="button" data-action="edit" data-message-id="${message.id}">Edit</button>` : ""}
          ${mine && !message.deletedAt ? `<button type="button" data-action="delete" data-message-id="${message.id}">Delete</button>` : ""}
        </div>
        <div class="message-foot">
          <span>${escapeHtml(formatTime(message.createdAt))}</span>
          ${edited ? `<span>${edited}</span>` : ""}
          ${mine ? `<span>${readCount > 1 ? "Read" : "Sent"}</span>` : ""}
        </div>
      </div>
    </article>
  `;
}

function fileMessageHtml(message) {
  const file = message.file || {};
  const transfer = state.fileTransfers.get(file.id);
  const progress = transfer ? Math.round((transfer.progress || 0) * 100) : null;
  const download = transfer?.objectUrl
    ? `<a class="text-button" href="${transfer.objectUrl}" download="${escapeHtml(file.name || "file")}">Download</a>`
    : "";

  return `
    <div class="file-bubble">
      <div class="file-line">
        <span class="file-icon">${icon("file", 18)}</span>
        <span>
          <strong>${escapeHtml(file.name || "File")}</strong>
          <small>${escapeHtml(formatBytes(file.size || 0))}</small>
        </span>
      </div>
      ${
        progress === null
          ? `<small>Peer-to-peer transfer request</small>`
          : `<div class="progress"><span style="width:${progress}%"></span></div><small>${progress}% ${escapeHtml(transfer.status || "")}</small>`
      }
      ${download}
    </div>
  `;
}

function renderDetails() {
  const roomId = currentRoomId();
  elements.encryptionState.textContent = roomHasKey(roomId) ? "Room key active" : "No room key";
  renderTransfers();
  renderStarred();
  renderPeople();
  elements.detailsPanel.classList.toggle("is-open", state.detailsOpen);
}

function renderTransfers() {
  const transfers = [...state.fileTransfers.values()].slice().reverse();
  if (!transfers.length) {
    elements.transferList.innerHTML = `<div class="mini-item"><span><strong>No transfers</strong><small>Large files appear here.</small></span></div>`;
    return;
  }

  elements.transferList.innerHTML = transfers
    .map((transfer) => {
      const percent = Math.round((transfer.progress || 0) * 100);
      const action =
        transfer.status === "offered"
          ? `<button class="text-button" type="button" data-transfer-action="accept" data-transfer-id="${transfer.id}">Accept</button>`
          : transfer.objectUrl
            ? `<a class="text-button" href="${transfer.objectUrl}" download="${escapeHtml(transfer.name)}">Download</a>`
            : "";
      return `
        <div class="transfer-item">
          <span style="min-width:0;flex:1">
            <strong>${escapeHtml(transfer.name)}</strong>
            <small>${escapeHtml(formatBytes(transfer.size))} - ${escapeHtml(transfer.status)}</small>
            <div class="progress"><span style="width:${percent}%"></span></div>
          </span>
          ${action}
        </div>
      `;
    })
    .join("");

  $$("[data-transfer-action='accept']", elements.transferList).forEach((button) => {
    button.addEventListener("click", () => acceptFileOffer(button.dataset.transferId));
  });
}

function renderStarred() {
  const starred = [...state.messages.values()]
    .flat()
    .filter((message) => message.starredBy?.[state.self?.id])
    .slice(-8)
    .reverse();

  if (!starred.length) {
    elements.starredList.innerHTML = `<div class="mini-item"><span><strong>No starred messages</strong><small>Important messages stay close.</small></span></div>`;
    return;
  }

  elements.starredList.innerHTML = starred
    .map(
      (message) => `
        <button class="mini-item" type="button" data-star-room="${escapeHtml(message.roomId)}">
          <span style="min-width:0">
            <strong>${escapeHtml(message.senderName || "Message")}</strong>
            <small>${escapeHtml(previewMessage(message))}</small>
          </span>
        </button>
      `
    )
    .join("");

  $$("[data-star-room]", elements.starredList).forEach((button) => {
    button.addEventListener("click", () => selectRoomId(button.dataset.starRoom));
  });
}

function renderPeople() {
  const people = onlinePeople();
  if (!people.length) {
    elements.activePeople.innerHTML = `<div class="mini-item"><span><strong>Only you</strong><small>Open another tab for a second user.</small></span></div>`;
    return;
  }

  elements.activePeople.innerHTML = people
    .map(
      (user) => `
        <button class="mini-item" type="button" data-person-id="${escapeHtml(user.id)}">
          <span style="display:flex;align-items:center;gap:8px;min-width:0">
            <span class="avatar" style="background:${escapeHtml(user.color)}">${escapeHtml(initials(user.name))}</span>
            <span style="min-width:0"><strong>${escapeHtml(user.name)}</strong><small>${escapeHtml(user.about || "Available")}</small></span>
          </span>
        </button>
      `
    )
    .join("");

  $$("[data-person-id]", elements.activePeople).forEach((button) => {
    button.addEventListener("click", () => selectChat("dm", button.dataset.personId));
  });
}

function renderSmartReplies() {
  elements.smartReplies.innerHTML = smartReplies
    .map((reply) => `<button class="text-button" type="button" data-reply="${escapeHtml(reply)}">${escapeHtml(reply)}</button>`)
    .join("");
  $$("[data-reply]", elements.smartReplies).forEach((button) => {
    button.addEventListener("click", () => insertReply(button.dataset.reply));
  });
}

function setDetailsOpen(open) {
  state.detailsOpen = open;
  renderDetails();
}

function chatItems() {
  if (state.view === "starred") {
    return [...state.messages.values()]
      .flat()
      .filter((message) => message.starredBy?.[state.self?.id])
      .slice()
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((message) => {
        const room = infoForRoomId(message.roomId);
        return {
          kind: room.kind,
          id: room.id,
          roomId: message.roomId,
          name: room.name,
          preview: previewMessage(message),
          color: room.color,
          time: formatTime(message.createdAt)
        };
      });
  }

  const rooms =
    state.view === "people"
      ? []
      : state.rooms.map((room) => {
          const last = lastMessage(room.id);
          return {
            kind: "room",
            id: room.id,
            roomId: room.id,
            name: room.name,
            preview: last ? previewMessage(last) : room.description,
            color: room.accent || "#0f766e",
            time: last ? formatTime(last.createdAt) : ""
          };
        });

  const people = onlinePeople().map((user) => {
    const roomId = dmRoomId(state.self?.id || state.profile.id, user.id);
    const last = lastMessage(roomId);
    return {
      kind: "dm",
      id: user.id,
      roomId,
      name: user.name,
      preview: last ? previewMessage(last) : user.about || "Available",
      color: user.color,
      time: last ? formatTime(last.createdAt) : "online"
    };
  });

  return [...rooms, ...people].sort((a, b) => {
    const aTime = lastMessage(a.roomId)?.createdAt || 0;
    const bTime = lastMessage(b.roomId)?.createdAt || 0;
    return bTime - aTime;
  });
}

function activeChatInfo() {
  if (state.activeChat.kind === "dm") {
    const user = state.users.get(state.activeChat.id);
    if (user) {
      return {
        kind: "dm",
        id: user.id,
        name: user.name,
        color: user.color,
        meta: `${user.about || "Available"} - online`
      };
    }
    return { kind: "dm", id: state.activeChat.id, name: "Offline chat", color: "#64748b", meta: "Offline" };
  }

  const room = state.rooms.find((item) => item.id === state.activeChat.id) || state.rooms[0] || {
    id: "general",
    name: "Lounge",
    description: "Main room",
    accent: "#0f766e"
  };
  return {
    kind: "room",
    id: room.id,
    name: room.name,
    color: room.accent || "#0f766e",
    meta: `${room.description || "Room"} - ${onlinePeople().length + 1} online`
  };
}

function selectChat(kind, id) {
  state.activeChat = { kind, id };
  state.unread.set(currentRoomId(), 0);
  state.editMessageId = null;
  state.replyTo = null;
  elements.messageInput.value = "";
  elements.replyPreview.classList.add("is-hidden");
  renderHeader();
  renderChatList();
  renderMessages();
  renderDetails();
  markCurrentRoomRead();
}

function selectRoomId(roomId) {
  const info = infoForRoomId(roomId);
  selectChat(info.kind, info.id);
}

function infoForRoomId(roomId) {
  if (roomId.startsWith("dm:")) {
    const peerId = roomId
      .slice(3)
      .split(":")
      .find((id) => id !== state.self?.id);
    const user = state.users.get(peerId);
    return {
      kind: "dm",
      id: peerId,
      name: user?.name || "Direct chat",
      color: user?.color || "#64748b"
    };
  }
  const room = state.rooms.find((item) => item.id === roomId);
  return {
    kind: "room",
    id: roomId,
    name: room?.name || roomId,
    color: room?.accent || "#0f766e"
  };
}

function currentRoomId() {
  if (state.activeChat.kind === "dm") return dmRoomId(state.self?.id || state.profile.id, state.activeChat.id);
  return state.activeChat.id;
}

function dmRoomId(a, b) {
  return `dm:${[a, b].filter(Boolean).sort().join(":")}`;
}

function onlinePeople() {
  return [...state.users.values()].filter((user) => user.id !== state.self?.id);
}

function ensureMessages(roomId) {
  if (!state.messages.has(roomId)) state.messages.set(roomId, []);
  return state.messages.get(roomId);
}

function upsertMessage(message) {
  const list = ensureMessages(message.roomId);
  const index = list.findIndex((item) => item.id === message.id);
  if (index >= 0) list[index] = message;
  else list.push(message);
  list.sort((a, b) => a.createdAt - b.createdAt);
}

function findMessage(roomId, messageId) {
  return ensureMessages(roomId).find((message) => message.id === messageId);
}

function lastMessage(roomId) {
  const list = ensureMessages(roomId);
  return list[list.length - 1] || null;
}

function previewMessage(message) {
  if (message.deletedAt) return "Deleted message";
  if (message.kind === "file") return `File: ${message.file?.name || "transfer"}`;
  if (message.encrypted) return "Encrypted message";
  return (message.body || "").replace(/\s+/g, " ").slice(0, 90);
}

async function displayMessageText(message) {
  if (message.deletedAt) return `<em>Deleted message</em>`;
  if (!message.encrypted) return linkify(escapeHtml(message.body || ""));
  const key = state.encryptionKeys[message.roomId];
  if (!key) return `<em>Locked message. Add the room key to read it.</em>`;
  try {
    const plain = await decryptText(message, key, message.roomId);
    return linkify(escapeHtml(plain));
  } catch {
    return `<em>Unable to decrypt with this room key.</em>`;
  }
}

async function plainMessageText(message) {
  if (!message.encrypted) return message.body || "";
  const key = state.encryptionKeys[message.roomId];
  if (!key) throw new Error("Missing room key");
  return decryptText(message, key, message.roomId);
}

async function sendComposerMessage() {
  const text = elements.messageInput.value.trim();
  if (!text) return;

  const roomId = currentRoomId();
  const encrypted = roomHasKey(roomId);
  const encryptedPayload = encrypted ? await encryptText(text, state.encryptionKeys[roomId], roomId) : { body: text };
  const type = state.editMessageId ? "message:update" : "message:create";
  wsSend({
    type,
    roomId,
    messageId: state.editMessageId,
    kind: "text",
    replyTo: state.replyTo?.id || "",
    ...encryptedPayload
  });

  elements.messageInput.value = "";
  autosizeTextarea();
  state.editMessageId = null;
  state.replyTo = null;
  elements.replyPreview.classList.add("is-hidden");
  sendTyping(false);
}

function handleComposerInput() {
  autosizeTextarea();
  sendTyping(true);
  clearTimeout(handleComposerInput.timer);
  handleComposerInput.timer = setTimeout(() => sendTyping(false), 1200);
}

function autosizeTextarea() {
  elements.messageInput.style.height = "auto";
  elements.messageInput.style.height = `${Math.min(elements.messageInput.scrollHeight, 140)}px`;
}

function sendTyping(active) {
  wsSend({ type: "typing", roomId: currentRoomId(), active });
}

function handleTyping(payload) {
  if (payload.roomId !== currentRoomId()) return;
  if (payload.active) {
    state.typing.set(payload.userId, payload.name);
    clearTimeout(handleTyping.timers?.[payload.userId]);
    handleTyping.timers ||= {};
    handleTyping.timers[payload.userId] = setTimeout(() => {
      state.typing.delete(payload.userId);
      renderTyping();
    }, 1800);
  } else {
    state.typing.delete(payload.userId);
  }
  renderTyping();
}

function renderTyping() {
  const names = [...state.typing.values()];
  elements.typingLine.textContent = names.length ? `${names.join(", ")} typing...` : "";
}

function markCurrentRoomRead() {
  state.unread.set(currentRoomId(), 0);
  wsSend({ type: "room:read", roomId: currentRoomId() });
}

function applyReadReceipt(roomId, userId, at) {
  ensureMessages(roomId).forEach((message) => {
    if (message.senderId === state.self?.id) {
      message.readBy ||= {};
      message.readBy[userId] = at;
    }
  });
}

async function handleMessageAction(event) {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const roomId = currentRoomId();
  const message = findMessage(roomId, button.dataset.messageId);
  if (!message) return;

  switch (button.dataset.action) {
    case "react":
      wsSend({ type: "message:react", roomId, messageId: message.id, emoji: button.dataset.emoji });
      break;
    case "star":
      wsSend({ type: "message:star", roomId, messageId: message.id });
      break;
    case "delete":
      wsSend({ type: "message:delete", roomId, messageId: message.id });
      break;
    case "reply":
      state.replyTo = message;
      elements.replyPreview.innerHTML = `
        <span>Replying to ${escapeHtml(message.senderName || "message")}: ${escapeHtml(previewMessage(message))}</span>
        <button class="mini-action" type="button" id="cancelReply">Cancel</button>
      `;
      elements.replyPreview.classList.remove("is-hidden");
      $("#cancelReply").addEventListener("click", () => {
        state.replyTo = null;
        elements.replyPreview.classList.add("is-hidden");
      });
      elements.messageInput.focus();
      break;
    case "edit":
      try {
        elements.messageInput.value = await plainMessageText(message);
        state.editMessageId = message.id;
        autosizeTextarea();
        elements.messageInput.focus();
      } catch {
        toast("Room key needed", "Set the correct key before editing this encrypted message.");
      }
      break;
    default:
      break;
  }
}

function openQuickReplyModal() {
  openModal(`
    <div class="modal">
      <h2>Quick Replies</h2>
      <p>Choose a saved reply.</p>
      <div class="smart-replies">
        ${smartReplies.map((reply) => `<button class="text-button" type="button" data-modal-reply="${escapeHtml(reply)}">${escapeHtml(reply)}</button>`).join("")}
      </div>
      <div class="modal-actions">
        <button class="text-button" type="button" data-close-modal>Close</button>
      </div>
    </div>
  `);
  $$("[data-modal-reply]", elements.modalRoot).forEach((button) => {
    button.addEventListener("click", () => {
      insertReply(button.dataset.modalReply);
      closeModal();
    });
  });
}

function insertReply(text) {
  const prefix = elements.messageInput.value.trim() ? `${elements.messageInput.value.trim()} ` : "";
  elements.messageInput.value = `${prefix}${text}`;
  autosizeTextarea();
  elements.messageInput.focus();
}

function openProfileModal() {
  const profile = state.profile;
  openModal(`
    <div class="modal">
      <h2>Profile</h2>
      <label>Name <input id="profileNameInput" maxlength="48" value="${escapeHtml(profile.name)}"></label>
      <label>About <input id="profileAboutInput" maxlength="90" value="${escapeHtml(profile.about)}"></label>
      <label>Color
        <select id="profileColorInput">
          ${palette.map((color) => `<option value="${color}" ${profile.color === color ? "selected" : ""}>${color}</option>`).join("")}
        </select>
      </label>
      <div class="modal-actions">
        <button class="text-button" type="button" id="newIdentityButton">New Demo Identity</button>
        <button class="text-button" type="button" data-close-modal>Cancel</button>
        <button class="text-button" type="button" id="saveProfileButton">Save</button>
      </div>
    </div>
  `);

  $("#saveProfileButton").addEventListener("click", () => {
    state.profile = {
      ...state.profile,
      name: $("#profileNameInput").value.trim() || "Guest",
      about: $("#profileAboutInput").value.trim() || "Available",
      color: $("#profileColorInput").value
    };
    if (state.self) state.self = { ...state.self, ...state.profile };
    saveProfile();
    wsSend({ type: "profile:update", ...state.profile });
    renderProfile();
    closeModal();
  });

  $("#newIdentityButton").addEventListener("click", () => {
    state.profile = createProfile();
    saveProfile();
    state.ws?.close();
    closeModal();
    toast("New identity ready", "This tab is now a separate chat user.");
  });
}

function openRoomKeyModal() {
  const roomId = currentRoomId();
  const hasKey = roomHasKey(roomId);
  openModal(`
    <div class="modal">
      <h2>Room Key</h2>
      <p>Messages sent with a room key are stored as AES-GCM ciphertext on the server.</p>
      <label>Passphrase <input id="roomKeyInput" type="password" autocomplete="new-password" placeholder="${hasKey ? "Key saved" : "Enter shared key"}"></label>
      <div class="modal-actions">
        <button class="text-button" type="button" id="clearRoomKey">Clear</button>
        <button class="text-button" type="button" data-close-modal>Cancel</button>
        <button class="text-button" type="button" id="saveRoomKey">Save</button>
      </div>
    </div>
  `);

  $("#saveRoomKey").addEventListener("click", () => {
    const value = $("#roomKeyInput").value;
    if (!value) {
      toast("No key saved", "Enter a passphrase first.");
      return;
    }
    state.encryptionKeys[roomId] = value;
    localStorage.setItem("pulse:room-keys", JSON.stringify(state.encryptionKeys));
    closeModal();
    renderAll();
  });

  $("#clearRoomKey").addEventListener("click", () => {
    delete state.encryptionKeys[roomId];
    localStorage.setItem("pulse:room-keys", JSON.stringify(state.encryptionKeys));
    closeModal();
    renderAll();
  });
}

function roomHasKey(roomId) {
  return Boolean(state.encryptionKeys[roomId]);
}

async function encryptText(text, passphrase, roomId) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveAesKey(passphrase, salt);
  const encoded = new TextEncoder().encode(text);
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(roomId) },
    key,
    encoded
  );
  return {
    encrypted: true,
    body: bytesToBase64(new Uint8Array(cipher)),
    iv: bytesToBase64(iv),
    salt: bytesToBase64(salt)
  };
}

async function decryptText(message, passphrase, roomId) {
  const salt = base64ToBytes(message.salt);
  const iv = base64ToBytes(message.iv);
  const key = await deriveAesKey(passphrase, salt);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, additionalData: new TextEncoder().encode(roomId) },
    key,
    base64ToBytes(message.body)
  );
  return new TextDecoder().decode(plain);
}

async function deriveAesKey(passphrase, salt) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, [
    "deriveKey"
  ]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 120000, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function inviteCall(video) {
  const peer = activePeer();
  if (!peer) {
    toast("Open a direct chat", "Calls are available in one-to-one chats.");
    return;
  }

  const session = {
    id: uid(),
    purpose: "call",
    peerId: peer.id,
    peerName: peer.name,
    media: { audio: true, video },
    initiator: true,
    quality: "auto",
    appliedQuality: "",
    pendingCandidates: []
  };
  state.call = session;
  state.rtcSessions.set(session.id, session);
  showCallDock(session, "Ringing");
  wsSend({ type: "call:invite", to: peer.id, sessionId: session.id, media: session.media });
}

function handleIncomingCall(payload) {
  if (state.call) {
    wsSend({ type: "call:decline", to: payload.from.id, sessionId: payload.sessionId, reason: "Busy" });
    return;
  }

  openModal(`
    <div class="modal">
      <h2>${escapeHtml(payload.media?.video ? "Video Call" : "Voice Call")}</h2>
      <p>${escapeHtml(payload.from.name)} is calling.</p>
      <div class="modal-actions">
        <button class="text-button" type="button" id="declineCallButton">Decline</button>
        <button class="text-button" type="button" id="acceptCallButton">Accept</button>
      </div>
    </div>
  `);

  $("#declineCallButton").addEventListener("click", () => {
    wsSend({ type: "call:decline", to: payload.from.id, sessionId: payload.sessionId, reason: "Declined" });
    closeModal();
  });

  $("#acceptCallButton").addEventListener("click", async () => {
    closeModal();
    const session = {
      id: payload.sessionId,
      purpose: "call",
      peerId: payload.from.id,
      peerName: payload.from.name,
      media: payload.media || { audio: true, video: true },
      initiator: false,
      quality: "auto",
      appliedQuality: "",
      pendingCandidates: []
    };
    state.call = session;
    state.rtcSessions.set(session.id, session);
    showCallDock(session, "Connecting");
    try {
      await prepareLocalMedia(session);
      createCallPeer(session);
      wsSend({ type: "call:accept", to: session.peerId, sessionId: session.id });
    } catch (error) {
      toast("Call failed", error.message || "Could not access camera or microphone.");
      endCurrentCall("Media blocked");
    }
  });
}

async function handleCallAccepted(payload) {
  const session = state.rtcSessions.get(payload.sessionId);
  if (!session) return;
  try {
    await prepareLocalMedia(session);
    const pc = createCallPeer(session);
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    wsSend({
      type: "rtc:signal",
      to: session.peerId,
      sessionId: session.id,
      purpose: "call",
      data: { offer: pc.localDescription }
    });
    showCallDock(session, "Connecting");
  } catch (error) {
    toast("Call failed", error.message || "Could not start the call.");
    endCurrentCall("Call failed");
  }
}

function handleCallDeclined(payload) {
  const session = state.rtcSessions.get(payload.sessionId);
  if (!session) return;
  toast("Call declined", payload.reason || "The call was declined.");
  endCurrentCall("Declined", false);
}

function handleRemoteCallEnded(payload) {
  const session = state.rtcSessions.get(payload.sessionId);
  if (!session) return;
  endCurrentCall("Ended", false);
}

async function prepareLocalMedia(session) {
  if (session.localStream) return session.localStream;
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("Media devices are not available in this browser.");
  const constraints = {
    audio: true,
    video: session.media.video
      ? {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30, max: 30 }
        }
      : false
  };
  try {
    session.localStream = await navigator.mediaDevices.getUserMedia(constraints);
  } catch (error) {
    if (session.media.video) {
      session.media.video = false;
      session.localStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      toast("Camera unavailable", "The call continued with audio only.");
    } else {
      throw error;
    }
  }
  elements.localVideo.srcObject = session.localStream;
  return session.localStream;
}

function createCallPeer(session) {
  if (session.pc) return session.pc;
  const pc = createPeerConnection(session, "call");
  session.pc = pc;
  pc.ontrack = (event) => {
    session.remoteStream = event.streams[0];
    elements.remoteVideo.srcObject = session.remoteStream;
    elements.remoteFallback.textContent = "";
  };
  session.localStream.getTracks().forEach((track) => pc.addTrack(track, session.localStream));
  pc.addEventListener("connectionstatechange", () => {
    elements.callState.textContent = pc.connectionState;
    if (pc.connectionState === "connected") startAutoQuality(session);
    if (["closed", "failed", "disconnected"].includes(pc.connectionState)) stopAutoQuality(session);
  });
  applyQuality(session, "balanced");
  return pc;
}

function createPeerConnection(session, purpose) {
  const pc = new RTCPeerConnection({
    iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
  });
  pc.onicecandidate = (event) => {
    if (event.candidate) {
      wsSend({
        type: "rtc:signal",
        to: session.peerId,
        sessionId: session.id,
        purpose,
        data: { candidate: event.candidate.toJSON() }
      });
    }
  };
  return pc;
}

async function handleRtcSignal(payload) {
  const purpose = payload.purpose || "call";
  const session = state.rtcSessions.get(payload.sessionId) || state.fileTransfers.get(payload.sessionId);
  if (!session) return;
  const data = payload.data || {};

  if (purpose === "call") {
    await handleCallSignal(session, data);
  } else if (purpose === "file") {
    await handleFileSignal(session, data);
  }
}

async function handleCallSignal(session, data) {
  if (data.offer) {
    const pc = createCallPeer(session);
    await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
    await flushCandidates(session);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    wsSend({
      type: "rtc:signal",
      to: session.peerId,
      sessionId: session.id,
      purpose: "call",
      data: { answer: pc.localDescription }
    });
    showCallDock(session, "Connected");
  } else if (data.answer && session.pc) {
    await session.pc.setRemoteDescription(new RTCSessionDescription(data.answer));
    await flushCandidates(session);
    showCallDock(session, "Connected");
  } else if (data.candidate) {
    await addCandidate(session, data.candidate);
  }
}

async function addCandidate(session, candidate) {
  if (!session.pc) {
    session.pendingCandidates ||= [];
    session.pendingCandidates.push(candidate);
    return;
  }
  if (!session.pc.remoteDescription) {
    session.pendingCandidates ||= [];
    session.pendingCandidates.push(candidate);
    return;
  }
  try {
    await session.pc.addIceCandidate(new RTCIceCandidate(candidate));
  } catch (error) {
    console.warn("ICE candidate skipped", error);
  }
}

async function flushCandidates(session) {
  const pending = session.pendingCandidates || [];
  session.pendingCandidates = [];
  for (const candidate of pending) await addCandidate(session, candidate);
}

function showCallDock(session, status) {
  elements.callDock.classList.remove("is-hidden");
  elements.callTitle.textContent = `${session.media.video ? "Video" : "Voice"} with ${session.peerName}`;
  elements.callState.textContent = status;
  elements.cameraButton.disabled = !session.media.video;
  $$("#qualitySegment button").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.quality === session.quality);
  });
}

function setCallQuality(mode) {
  if (!state.call) return;
  state.call.quality = mode;
  $$("#qualitySegment button").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.quality === mode);
  });
  applyQuality(state.call, mode === "auto" ? chooseAutoProfile() : mode);
  elements.callState.textContent = mode === "auto" ? `Auto quality: ${state.call.appliedQuality}` : `${mode} quality`;
}

async function applyQuality(session, mode) {
  const sender = session.pc?.getSenders().find((item) => item.track?.kind === "video");
  if (!sender) return;
  const profiles = {
    low: { maxBitrate: 220000, scaleResolutionDownBy: 3 },
    balanced: { maxBitrate: 850000, scaleResolutionDownBy: 1.7 },
    hd: { maxBitrate: 1800000, scaleResolutionDownBy: 1 }
  };
  const profile = profiles[mode] || profiles.balanced;
  const params = sender.getParameters();
  params.encodings = params.encodings?.length ? params.encodings : [{}];
  params.encodings[0].maxBitrate = profile.maxBitrate;
  params.encodings[0].scaleResolutionDownBy = profile.scaleResolutionDownBy;
  try {
    await sender.setParameters(params);
    session.appliedQuality = mode;
  } catch (error) {
    console.warn("Quality change skipped", error);
  }
}

function chooseAutoProfile(metrics = {}) {
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const downlink = connection?.downlink || 4;
  if (metrics.rtt > 0.45 || metrics.loss > 0.06 || downlink < 1.2) return "low";
  if (metrics.rtt < 0.2 && metrics.loss < 0.02 && downlink > 5) return "hd";
  return "balanced";
}

function startAutoQuality(session) {
  stopAutoQuality(session);
  session.statsTimer = setInterval(async () => {
    if (!session.pc || session.quality !== "auto") return;
    const metrics = await callMetrics(session.pc);
    const profile = chooseAutoProfile(metrics);
    if (profile !== session.appliedQuality) {
      await applyQuality(session, profile);
      elements.callState.textContent = `Auto quality: ${profile}`;
    }
  }, 3000);
}

function stopAutoQuality(session) {
  clearInterval(session.statsTimer);
}

async function callMetrics(pc) {
  const stats = await pc.getStats();
  let rtt = 0;
  let loss = 0;
  stats.forEach((report) => {
    if (report.type === "candidate-pair" && report.state === "succeeded" && report.currentRoundTripTime) {
      rtt = report.currentRoundTripTime;
    }
    if (report.type === "remote-inbound-rtp" && report.kind === "video") {
      const total = (report.packetsLost || 0) + (report.packetsReceived || 0);
      loss = total ? (report.packetsLost || 0) / total : 0;
    }
  });
  return { rtt, loss };
}

function toggleMute() {
  const session = state.call;
  if (!session?.localStream) return;
  const enabled = session.localStream.getAudioTracks().some((track) => track.enabled);
  session.localStream.getAudioTracks().forEach((track) => {
    track.enabled = !enabled;
  });
  elements.muteButton.classList.toggle("danger", enabled);
}

function toggleCamera() {
  const session = state.call;
  if (!session?.localStream) return;
  const enabled = session.localStream.getVideoTracks().some((track) => track.enabled);
  session.localStream.getVideoTracks().forEach((track) => {
    track.enabled = !enabled;
  });
  elements.cameraButton.classList.toggle("danger", enabled);
}

async function shareScreen() {
  const session = state.call;
  if (!session?.pc || !navigator.mediaDevices?.getDisplayMedia) return;
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    const screenTrack = stream.getVideoTracks()[0];
    const sender = session.pc.getSenders().find((item) => item.track?.kind === "video");
    if (!sender || !screenTrack) return;
    const cameraTrack = sender.track;
    await sender.replaceTrack(screenTrack);
    elements.localVideo.srcObject = stream;
    screenTrack.onended = async () => {
      await sender.replaceTrack(cameraTrack);
      elements.localVideo.srcObject = session.localStream;
    };
  } catch {
    toast("Screen share cancelled", "No screen was shared.");
  }
}

function endCurrentCall(reason = "Ended", notify = true) {
  const session = state.call;
  if (!session) return;
  stopAutoQuality(session);
  session.localStream?.getTracks().forEach((track) => track.stop());
  session.pc?.close();
  if (notify) wsSend({ type: "call:end", to: session.peerId, sessionId: session.id, reason });
  state.rtcSessions.delete(session.id);
  state.call = null;
  elements.remoteVideo.srcObject = null;
  elements.localVideo.srcObject = null;
  elements.remoteFallback.textContent = "Waiting";
  elements.callDock.classList.add("is-hidden");
}

function activePeer() {
  if (state.activeChat.kind !== "dm") return null;
  return state.users.get(state.activeChat.id) || null;
}

function handleFileSelection() {
  const file = elements.fileInput.files?.[0];
  elements.fileInput.value = "";
  if (!file) return;
  const peer = activePeer();
  if (!peer) {
    toast("Open a direct chat", "Huge file sharing is peer-to-peer, so choose a person first.");
    return;
  }

  const transfer = {
    id: uid(),
    purpose: "file",
    direction: "send",
    peerId: peer.id,
    peerName: peer.name,
    name: file.name,
    size: file.size,
    type: file.type || "application/octet-stream",
    file,
    progress: 0,
    status: "offered",
    pendingCandidates: []
  };
  state.fileTransfers.set(transfer.id, transfer);
  renderTransfers();
  wsSend({
    type: "file:offer",
    to: peer.id,
    transfer: {
      id: transfer.id,
      name: transfer.name,
      size: transfer.size,
      type: transfer.type
    }
  });
  wsSend({
    type: "message:create",
    roomId: currentRoomId(),
    kind: "file",
    body: `File transfer: ${file.name}`,
    file: {
      id: transfer.id,
      name: transfer.name,
      size: transfer.size,
      type: transfer.type
    }
  });
  toast("File offer sent", `${file.name} is ready when ${peer.name} accepts.`);
}

function handleIncomingFileOffer(payload) {
  const transfer = {
    id: payload.transfer.id,
    purpose: "file",
    direction: "receive",
    peerId: payload.from.id,
    peerName: payload.from.name,
    name: payload.transfer.name,
    size: payload.transfer.size,
    type: payload.transfer.type,
    progress: 0,
    status: "offered",
    chunks: [],
    received: 0,
    pendingCandidates: []
  };
  state.fileTransfers.set(transfer.id, transfer);
  renderTransfers();
  openModal(`
    <div class="modal">
      <h2>File Transfer</h2>
      <p>${escapeHtml(payload.from.name)} wants to send ${escapeHtml(transfer.name)} (${escapeHtml(formatBytes(transfer.size))}).</p>
      <div class="modal-actions">
        <button class="text-button" type="button" id="declineFileButton">Decline</button>
        <button class="text-button" type="button" id="acceptFileButton">Accept</button>
      </div>
    </div>
  `);
  $("#declineFileButton").addEventListener("click", () => {
    wsSend({ type: "file:decline", to: transfer.peerId, transferId: transfer.id });
    transfer.status = "declined";
    renderTransfers();
    closeModal();
  });
  $("#acceptFileButton").addEventListener("click", () => acceptFileOffer(transfer.id));
}

async function acceptFileOffer(transferId) {
  const transfer = state.fileTransfers.get(transferId);
  if (!transfer || transfer.direction !== "receive") return;
  try {
    if ("showSaveFilePicker" in window) {
      const handle = await window.showSaveFilePicker({
        suggestedName: transfer.name,
        types: [{ description: "Incoming file", accept: { [transfer.type || "application/octet-stream"]: [`.${extension(transfer.name)}`] } }]
      });
      transfer.writer = await handle.createWritable();
    }
  } catch (error) {
    if (error.name === "AbortError") return;
  }

  closeModal();
  transfer.status = "connecting";
  transfer.progress = 0;
  transfer.writeQueue = Promise.resolve();
  const pc = createPeerConnection(transfer, "file");
  transfer.pc = pc;
  pc.ondatachannel = (event) => setupReceiveChannel(transfer, event.channel);
  wsSend({ type: "file:accept", to: transfer.peerId, transferId: transfer.id });
  renderTransfers();
}

async function handleFileAccepted(payload) {
  const transfer = state.fileTransfers.get(payload.transferId);
  if (!transfer || transfer.direction !== "send") return;
  transfer.status = "connecting";
  const pc = createPeerConnection(transfer, "file");
  transfer.pc = pc;
  const channel = pc.createDataChannel("file", { ordered: true });
  setupSendChannel(transfer, channel);
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  wsSend({
    type: "rtc:signal",
    to: transfer.peerId,
    sessionId: transfer.id,
    purpose: "file",
    data: { offer: pc.localDescription }
  });
  renderTransfers();
}

function handleFileDeclined(payload) {
  const transfer = state.fileTransfers.get(payload.transferId);
  if (!transfer) return;
  transfer.status = "declined";
  renderTransfers();
  toast("File declined", `${transfer.peerName} declined ${transfer.name}.`);
}

async function handleFileSignal(transfer, data) {
  if (data.offer) {
    if (!transfer.pc) {
      const pc = createPeerConnection(transfer, "file");
      transfer.pc = pc;
      pc.ondatachannel = (event) => setupReceiveChannel(transfer, event.channel);
    }
    await transfer.pc.setRemoteDescription(new RTCSessionDescription(data.offer));
    await flushCandidates(transfer);
    const answer = await transfer.pc.createAnswer();
    await transfer.pc.setLocalDescription(answer);
    wsSend({
      type: "rtc:signal",
      to: transfer.peerId,
      sessionId: transfer.id,
      purpose: "file",
      data: { answer: transfer.pc.localDescription }
    });
  } else if (data.answer && transfer.pc) {
    await transfer.pc.setRemoteDescription(new RTCSessionDescription(data.answer));
    await flushCandidates(transfer);
  } else if (data.candidate) {
    await addCandidate(transfer, data.candidate);
  }
}

function setupSendChannel(transfer, channel) {
  transfer.channel = channel;
  channel.binaryType = "arraybuffer";
  channel.bufferedAmountLowThreshold = maxBufferedBytes / 2;
  channel.onopen = () => sendFileChunks(transfer);
  channel.onclose = () => {
    if (transfer.status !== "complete") transfer.status = "closed";
    renderTransfers();
  };
}

async function sendFileChunks(transfer) {
  const channel = transfer.channel;
  transfer.status = "sending";
  channel.send(
    JSON.stringify({
      type: "meta",
      id: transfer.id,
      name: transfer.name,
      size: transfer.size,
      mime: transfer.type,
      chunkSize
    })
  );
  for (let offset = 0; offset < transfer.file.size; offset += chunkSize) {
    await waitForChannelBuffer(channel);
    const chunk = await transfer.file.slice(offset, offset + chunkSize).arrayBuffer();
    channel.send(chunk);
    transfer.progress = Math.min(1, (offset + chunk.byteLength) / transfer.size);
    if ((offset / chunkSize) % 8 === 0) renderTransfers();
  }
  await waitForChannelBuffer(channel);
  channel.send(JSON.stringify({ type: "done", id: transfer.id }));
  transfer.progress = 1;
  transfer.status = "complete";
  renderTransfers();
}

function setupReceiveChannel(transfer, channel) {
  transfer.channel = channel;
  channel.binaryType = "arraybuffer";
  channel.onopen = () => {
    transfer.status = "receiving";
    renderTransfers();
  };
  channel.onmessage = (event) => {
    if (typeof event.data === "string") {
      handleFileControlMessage(transfer, event.data);
      return;
    }
    const data = event.data;
    transfer.writeQueue = (transfer.writeQueue || Promise.resolve()).then(async () => {
      const bytes = new Uint8Array(data);
      if (transfer.writer) await transfer.writer.write(bytes);
      else transfer.chunks.push(data);
      transfer.received = (transfer.received || 0) + bytes.byteLength;
      transfer.progress = Math.min(1, transfer.received / transfer.size);
      transfer.renderTick = (transfer.renderTick || 0) + 1;
      if (transfer.renderTick % 8 === 0 || transfer.progress === 1) {
        renderTransfers();
        await renderMessages();
      }
    });
  };
  channel.onclose = () => {
    if (transfer.status !== "complete") transfer.status = "closed";
    renderTransfers();
  };
}

function handleFileControlMessage(transfer, raw) {
  const message = JSON.parse(raw);
  if (message.type === "meta") {
    transfer.name = message.name || transfer.name;
    transfer.size = message.size || transfer.size;
    transfer.type = message.mime || transfer.type;
    transfer.status = "receiving";
    renderTransfers();
  }
  if (message.type === "done") {
    transfer.writeQueue = (transfer.writeQueue || Promise.resolve()).then(async () => {
      if (transfer.writer) {
        await transfer.writer.close();
      } else {
        const blob = new Blob(transfer.chunks, { type: transfer.type });
        transfer.objectUrl = URL.createObjectURL(blob);
      }
      transfer.progress = 1;
      transfer.status = "complete";
      transfer.pc?.close();
      renderTransfers();
      await renderMessages();
      toast("File received", `${transfer.name} is ready.`);
    });
  }
}

function waitForChannelBuffer(channel) {
  if (channel.bufferedAmount < maxBufferedBytes) return Promise.resolve();
  return new Promise((resolve) => {
    channel.onbufferedamountlow = () => {
      channel.onbufferedamountlow = null;
      resolve();
    };
  });
}

function openModal(html) {
  elements.modalRoot.innerHTML = html;
  elements.modalRoot.classList.add("is-open");
  $$("[data-close-modal]", elements.modalRoot).forEach((button) => {
    button.addEventListener("click", closeModal);
  });
}

function closeModal() {
  elements.modalRoot.classList.remove("is-open");
  elements.modalRoot.innerHTML = "";
}

function toast(title, body) {
  const node = document.createElement("div");
  node.className = "toast";
  node.innerHTML = `<strong>${escapeHtml(title)}</strong><span>${escapeHtml(body)}</span>`;
  elements.toastStack.append(node);
  setTimeout(() => node.remove(), 4600);
}

function loadProfile() {
  const existing = readJson("pulse:profile", null, sessionStorage);
  if (existing?.id) return existing;
  const profile = createProfile();
  sessionStorage.setItem("pulse:profile", JSON.stringify(profile));
  return profile;
}

function createProfile() {
  const number = Math.floor(100 + Math.random() * 900);
  return {
    id: uid(),
    name: `Guest ${number}`,
    about: "Available",
    color: palette[Math.floor(Math.random() * palette.length)]
  };
}

function saveProfile() {
  sessionStorage.setItem("pulse:profile", JSON.stringify(state.profile));
}

function readJson(key, fallback, storage) {
  try {
    return JSON.parse(storage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function uid() {
  return crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function icon(name, size = 20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${iconPaths[name] || iconPaths.info}"></path></svg>`;
}

function initials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = (parts[0]?.[0] || "P") + (parts[1]?.[0] || parts[0]?.[1] || "C");
  return letters.toUpperCase();
}

function firstName(name = "") {
  return name.trim().split(/\s+/)[0] || "User";
}

function formatTime(timestamp) {
  if (!timestamp) return "";
  return new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(timestamp));
}

function dayLabel(timestamp) {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
}

function formatBytes(bytes) {
  const value = Number(bytes || 0);
  if (value < 1024) return `${value} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let size = value / 1024;
  let unit = units.shift();
  while (size >= 1024 && units.length) {
    size /= 1024;
    unit = units.shift();
  }
  return `${size.toFixed(size >= 10 ? 1 : 2)} ${unit}`;
}

function extension(name) {
  const match = /\.([a-zA-Z0-9]{1,12})$/.exec(name || "");
  return match ? match[1] : "bin";
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function linkify(value) {
  return value.replace(
    /(https?:\/\/[^\s<]+)/g,
    (url) => `<a href="${url}" target="_blank" rel="noreferrer noopener">${url}</a>`
  );
}

function bytesToBase64(bytes) {
  let binary = "";
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary);
}

function base64ToBytes(value) {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}
