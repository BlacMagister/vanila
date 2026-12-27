import { DurableObject } from "cloudflare:workers";
import {
  type Home,
  type Packet,
  type Player,
  canClose,
  nearby,
  roomPattern,
  validPose,
} from "../protocol.ts";

interface Env {
  ROOMS: DurableObjectNamespace<RubiRoom>;
}
type Seat = { player: Player; home: Home; lastMove: number };

export default {
  async fetch(request: Request, env: Env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/duo") return Response.json({ duo: true });
    const [, api, room, id, ...rest] = url.pathname.split("/");
    if (
      api !== "api" ||
      room !== "room" ||
      !id ||
      !roomPattern.test(id) ||
      rest.length
    )
      return new Response("Not found", { status: 404 });
    if (
      request.method !== "GET" ||
      request.headers.get("Upgrade")?.toLowerCase() !== "websocket"
    )
      return new Response("WebSocket required", { status: 426 });
    if (request.headers.get("Origin") !== url.origin)
      return new Response("Forbidden", { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(id)).fetch(request);
  },
} satisfies ExportedHandler<Env>;

function send(socket: WebSocket, packet: Packet) {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(packet));
}
function seat(socket: WebSocket): Seat {
  return socket.deserializeAttachment();
}

// Attachments survive Durable Object hibernation and disappear with the last
// socket. No accounts, database writes, or timer keeping an empty room alive.
export class RubiRoom extends DurableObject<Env> {
  private peers(except?: WebSocket) {
    return this.ctx
      .getWebSockets()
      .filter((s) => s !== except && s.readyState === WebSocket.OPEN);
  }

  fetch() {
    const sockets = this.peers();
    const [client, server] = Object.values(new WebSocketPair());
    if (sockets.length >= 2) {
      server.accept();
      send(server, { type: "full" });
      server.close(4001, "Room full");
    } else {
      const other = sockets[0] ? seat(sockets[0]) : null;
      const slot = other ? 1 - other.player.slot : 0;
      const player = { slot, x: slot ? 1 : -1, z: 5, yaw: 0 };
      const home = other?.home ?? { opened: false, lit: false, night: false };
      this.ctx.acceptWebSocket(server);
      server.serializeAttachment({ player, home, lastMove: 0 } satisfies Seat);
      send(server, {
        type: "welcome",
        self: player,
        friend: other?.player ?? null,
        home,
      });
      if (other) send(sockets[0], { type: "peer", friend: player });
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  webSocketMessage(sender: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== "string" || raw.length > 256) {
      sender.close(1008, "Invalid packet");
      return;
    }
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return;
    }
    if (!data || typeof data !== "object") return;
    const own = seat(sender);
    const others = this.peers(sender);
    if (data.type === "move") {
      const now = Date.now();
      if (now - own.lastMove < 35 || !validPose(data)) return;
      const { x, z, yaw } = data;
      own.player = { x, z, yaw, slot: own.player.slot };
      own.lastMove = now;
      sender.serializeAttachment(own);
      for (const peer of others)
        send(peer, { type: "peer", friend: own.player });
      return;
    }
    if (data.type !== "act") return;
    if (validPose(data)) {
      const { x, z, yaw } = data;
      own.player = { x, z, yaw, slot: own.player.slot };
      sender.serializeAttachment(own);
    }
    const action = nearby(own.player, own.home);
    if (!action || data.action !== action || typeof data.value !== "boolean")
      return;
    if (
      action === "opened" &&
      !data.value &&
      others.some((s) => !canClose(seat(s).player))
    ) {
      send(sender, { type: "home", home: own.home });
      return;
    }
    own.home[action] = data.value;
    for (const socket of [sender, ...others]) {
      const current = seat(socket);
      current.home = own.home;
      socket.serializeAttachment(current);
      send(socket, { type: "home", home: own.home });
    }
  }

  webSocketClose(ws: WebSocket) {
    if (ws.readyState === WebSocket.CLOSING) ws.close(1000, "Goodbye");
    for (const peer of this.peers(ws))
      send(peer, { type: "peer", friend: null });
  }
  webSocketError(ws: WebSocket) {
    ws.close(1011, "Connection lost");
    this.webSocketClose(ws);
  }
}
