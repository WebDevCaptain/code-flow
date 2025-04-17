// Payload when server tells clients who’s online
export interface ActiveUsersPayload {
  activeUsers: string[];
}

// Payload for syncing document state
export interface SessionStatePayload extends ActiveUsersPayload {
  update: string; // base64‑encoded Yjs update
  sessionId?: string;
}

// all events the server may send
export interface ServerToClientEvents {
  activeUsers: (data: ActiveUsersPayload) => void;
  sessionState: (data: SessionStatePayload) => void;
  sessionUpdate: (data: SessionStatePayload) => void;
  sessionEnded: () => void;
}

// all events the client may send
export interface ClientToServerEvents {
  joinSession: (data: { snippetId: string }) => void;
  edit: (data: { snippetId: string; update: string }) => void;
  endSession: (data: { snippetId: string }) => void;
}
