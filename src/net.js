// Peer-to-peer WebRTC Online Multiplayer via PeerJS (lazy-loaded only when Online Room is used)
// Supports Host-authoritative 2P Co-Op and 2P VS Battle across separate computers or phones.

const PEER_PREFIX = 'foodland-jfhs-';
const PEERJS_URLS = [
  'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js',
  'https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js',
];

const ICE_CONFIG = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ],
};

let peerJsPromise = null;

function loadPeerJS() {
  if (window.Peer) return Promise.resolve(window.Peer);
  if (peerJsPromise) return peerJsPromise;

  peerJsPromise = new Promise((resolve, reject) => {
    const tryUrl = (idx) => {
      if (idx >= PEERJS_URLS.length) {
        peerJsPromise = null;
        reject(new Error('Could not load online networking library (PeerJS). Check internet connection.'));
        return;
      }
      const script = document.createElement('script');
      script.src = PEERJS_URLS[idx];
      script.async = true;
      script.onload = () => {
        if (window.Peer) resolve(window.Peer);
        else tryUrl(idx + 1);
      };
      script.onerror = () => {
        script.remove();
        tryUrl(idx + 1);
      };
      document.head.appendChild(script);
    };
    tryUrl(0);
  });

  return peerJsPromise;
}

export function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `FOOD-${suffix}`;
}

export function normalizeRoomCode(raw) {
  const cleaned = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('FOOD') && cleaned.length >= 8) {
    return `FOOD-${cleaned.slice(4, 8)}`;
  }
  if (cleaned.length === 4) {
    return `FOOD-${cleaned}`;
  }
  return cleaned;
}

export class OnlineManager {
  constructor({ onStatus, onMessage, onDisconnect }) {
    this.onStatus = onStatus || (() => {});
    this.onMessage = onMessage || (() => {});
    this.onDisconnect = onDisconnect || (() => {});

    this.peer = null;
    this.conn = null;
    this.role = null; // 'host' | 'guest' | null
    this.roomCode = '';
    this.status = 'offline'; // 'offline' | 'connecting' | 'waiting' | 'connected' | 'error'
    this.statusText = 'Not connected to an online room.';
  }

  get isOnline() {
    return this.status === 'connected' && Boolean(this.conn && this.conn.open);
  }

  get isHost() {
    return this.isOnline && this.role === 'host';
  }

  get isGuest() {
    return this.isOnline && this.role === 'guest';
  }

  _setStatus(status, text) {
    this.status = status;
    this.statusText = text;
    this.onStatus({
      status,
      text,
      role: this.role,
      roomCode: this.roomCode,
      isOnline: this.isOnline,
    });
  }

  async hostRoom(customCode = '') {
    this.disconnect(true);
    const code = normalizeRoomCode(customCode) || generateRoomCode();
    this.role = 'host';
    this.roomCode = code;
    this._setStatus('connecting', `Creating room ${code}...`);

    try {
      const PeerCtor = await loadPeerJS();
      const peerId = `${PEER_PREFIX}${code.toLowerCase()}`;
      this.peer = new PeerCtor(peerId, { config: ICE_CONFIG });

      this.peer.on('open', () => {
        this._setStatus('waiting', `Room ${code} is open! Share the code or link with Player 2.`);
      });

      this.peer.on('connection', (conn) => {
        // Only allow 1 guest at a time
        if (this.conn && this.conn.open) {
          conn.close();
          return;
        }
        this.conn = conn;
        this._wireConnection(conn);
      });

      this.peer.on('error', (err) => {
        if (err.type === 'unavailable-id') {
          // Retry once with a fresh code if collision occurred
          this.hostRoom(generateRoomCode());
          return;
        }
        this._setStatus('error', `Online error: ${err.message || err.type || 'connection failed'}`);
      });

      this.peer.on('disconnected', () => {
        if (this.status === 'waiting') {
          this._setStatus('error', 'Lost signaling server connection. Try creating a new room.');
        }
      });
    } catch (err) {
      this._setStatus('error', err.message || 'Failed to start online room.');
    }
  }

  async joinRoom(rawCode) {
    const code = normalizeRoomCode(rawCode);
    if (!code || code.length < 4) {
      this._setStatus('error', 'Please enter a valid room code (like FOOD-4821).');
      return;
    }

    this.disconnect(true);
    this.role = 'guest';
    this.roomCode = code;
    this._setStatus('connecting', `Joining room ${code}...`);

    try {
      const PeerCtor = await loadPeerJS();
      this.peer = new PeerCtor(undefined, { config: ICE_CONFIG });

      this.peer.on('open', () => {
        const targetId = `${PEER_PREFIX}${code.toLowerCase()}`;
        const conn = this.peer.connect(targetId, { reliable: true });
        this.conn = conn;
        this._wireConnection(conn);
      });

      this.peer.on('error', (err) => {
        const msg = err.type === 'peer-unavailable'
          ? `Room ${code} was not found. Double-check the code with the Host!`
          : `Could not connect: ${err.message || err.type}`;
        this._setStatus('error', msg);
      });
    } catch (err) {
      this._setStatus('error', err.message || 'Failed to join online room.');
    }
  }

  _wireConnection(conn) {
    conn.on('open', () => {
      const label = this.role === 'host'
        ? `Player 2 joined room ${this.roomCode}! Pick 2P Co-Op or 2P VS to start.`
        : `Connected to room ${this.roomCode} as Player 2! Waiting for Host to start.`;
      this._setStatus('connected', label);
    });

    conn.on('data', (msg) => {
      if (msg && typeof msg === 'object') {
        this.onMessage(msg);
      }
    });

    conn.on('close', () => {
      const wasConnected = this.status === 'connected';
      this.conn = null;
      if (this.role === 'host' && this.peer && !this.peer.destroyed) {
        this._setStatus('waiting', `Player 2 left. Room ${this.roomCode} is still open for a teammate.`);
      } else {
        this.disconnect(true);
        this._setStatus('offline', 'Disconnected from online room.');
      }
      if (wasConnected) this.onDisconnect();
    });

    conn.on('error', (err) => {
      this._setStatus('error', `Connection issue: ${err.message || 'dropped'}`);
    });
  }

  send(msg) {
    if (this.conn && this.conn.open) {
      try {
        this.conn.send(msg);
      } catch {
        // Ignore transient send errors when closing
      }
    }
  }

  disconnect(silent = false) {
    const wasOnline = this.isOnline;
    if (this.conn) {
      try { this.conn.close(); } catch {}
      this.conn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch {}
      this.peer = null;
    }
    this.role = null;
    this.roomCode = '';
    if (!silent) {
      this._setStatus('offline', 'Not connected to an online room.');
      if (wasOnline) this.onDisconnect();
    }
  }
}
