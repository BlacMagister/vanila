import * as T from "three";
import {
  roomPattern,
  type Home,
  type Action,
  type Packet,
  type Player,
} from "./protocol.ts";
import { onPier } from "./valley.ts";

const el = (id: string) => document.getElementById(id)!;
const jointNames = ["leg1", "leg-1", "arm1", "arm-1"];

export function multiplayer(
  scene: T.Scene,
  hero: T.Group,
  apply: (home: Home) => void,
  invalidate: () => void,
) {
  const lobby = el("room") as HTMLDialogElement,
    invite = el("invite") as HTMLInputElement;
  const peer = new T.Group();
  peer.visible = false;
  scene.add(peer);
  const map = el("map") as HTMLDialogElement;
  const you = el("you"),
    companion = el("friend");
  el("location").onclick = () => map.showModal();
  el("duo").onclick = () => lobby.showModal();

  let ws: WebSocket | undefined,
    id = "",
    ready = false,
    retries = 0,
    timer = 0;
  let target: Player | null = null,
    slot = 0,
    lastSent = 0,
    lastX = NaN,
    lastZ = NaN;
  let phase = 0,
    swing = 0;
  const legs: T.Object3D[] = [];
  const coats: {
    normal: T.MeshStandardMaterial;
    rose: T.MeshStandardMaterial;
    self: T.Mesh;
    other: T.Mesh;
  }[] = [];
  function outfit() {
    for (const { normal, rose, self, other } of coats) {
      self.material = slot ? rose : normal;
      other.material = slot ? normal : rose;
    }
    invalidate();
  }
  function partnerModel() {
    if (peer.children.length || !hero.children.length) return;
    const model = hero.children[0].clone();
    peer.add(model);
    const local: T.Mesh[] = [];
    hero.children[0].traverse((o) => {
      if (o instanceof T.Mesh) local.push(o);
    });
    let i = 0;
    model.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const self = local[i++];
      if (o.material.name !== "linen") return;
      const normal = o.material as T.MeshStandardMaterial,
        rose = normal.clone();
      rose.vertexColors = false;
      rose.color.set("#f25483");
      coats.push({ normal, rose, self, other: o });
    });
    for (const name of jointNames) legs.push(model.getObjectByName(name)!);
    outfit();
  }

  function status(message: string) {
    el("status").textContent = message;
    el("duo").textContent = ready ? (target ? "♥ 2/2" : "♥ 1/2") : "♥ Berdua";
    el("create").hidden = !!id;
    el("leave").hidden = !id;
    el("sharing").hidden = !ready;
  }
  function friend(p: Player | null) {
    if (p && !target) {
      peer.position.set(p.x, 0.045, p.z);
      peer.rotation.y = p.yaw;
    }
    const changed = !!target !== !!p;
    target = p;
    peer.visible = !!p;
    if (changed) invalidate();
    if (ready && changed)
      status(p ? "Kalian sudah terhubung." : "Menunggu teman bergabung.");
  }
  function leave(
    message = "Buat ruang untuk dua pemain, lalu kirim tautannya ke temanmu.",
  ) {
    clearTimeout(timer);
    const old = ws;
    ws = undefined;
    old?.close();
    ready = false;
    retries = slot = 0;
    id = "";
    friend(null);
    history.replaceState(null, "", location.pathname + location.search);
    outfit();
    status(message);
  }
  function connect() {
    const socket = new WebSocket(
      (location.protocol === "https:" ? "wss://" : "ws://") +
        location.host +
        "/api/room/" +
        id,
    );
    ws = socket;
    status("Menghubungkan…");
    socket.onmessage = (event) => {
      if (socket !== ws) return;
      const packet: Packet = JSON.parse(event.data);
      switch (packet.type) {
        case "full":
          leave("Ruang sudah penuh. Coba tautan lain atau buat ruang baru.");
          break;
        case "welcome":
          ready = true;
          retries = 0;
          slot = packet.self.slot;
          lastX = lastZ = NaN;
          hero.position.set(packet.self.x, 0.045, packet.self.z);
          hero.rotation.y = packet.self.yaw;
          apply(packet.home);
          partnerModel();
          outfit();
          friend(packet.friend);
          invite.value = location.href;
          status(
            target ? "Kalian sudah terhubung." : "Menunggu teman bergabung.",
          );
          break;
        case "peer":
          friend(packet.friend);
          break;
        case "home":
          apply(packet.home);
          break;
      }
    };
    socket.onclose = () => {
      if (ws !== socket) return;
      ready = false;
      friend(null);
      if (++retries > 4) {
        leave(
          "Sambungan terputus. Buka lagi tautan undangan atau buat ruang baru.",
        );
        return;
      }
      status("Menyambungkan kembali…");
      timer = window.setTimeout(connect, 1000 * retries);
    };
  }
  function start(room: string) {
    id = room;
    history.replaceState(null, "", "#room=" + id);
    connect();
  }
  el("create").onclick = () => start(crypto.randomUUID().replaceAll("-", ""));
  el("leave").onclick = () => leave();
  el("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(invite.value);
      status("Tautan disalin. Kirim ke temanmu.");
    } catch {
      invite.select();
      status("Salin tautan di bawah ini.");
    }
  };
  status("Buat ruang untuk dua pemain, lalu kirim tautannya ke temanmu.");
  if (location.pathname === "/" && !location.hostname.endsWith(".github.io")) {
    fetch("/api/duo")
      .then((r) => r.json())
      .then((info) => {
        if (!info.duo) return;
        el("duo").hidden = false;
        const room = new URLSearchParams(location.hash.slice(1)).get("room");
        if (room && roomPattern.test(room)) start(room);
      })
      .catch(() => {}); // Static builds also run without a Worker.
  }
  function pose() {
    return {
      x: hero.position.x,
      z: hero.position.z,
      yaw: Math.atan2(Math.sin(hero.rotation.y), Math.cos(hero.rotation.y)),
    };
  }
  function act(action: Action, value: boolean) {
    if (!ready || ws?.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify({ type: "act", action, value, ...pose() }));
    return true;
  }
  function tick(now: number, dt: number) {
    const p = hero.position;
    if (map.open) {
      you.setAttribute("transform", "translate(" + p.x + " " + p.z + ")");
      companion.style.display = target ? "" : "none";
      if (target)
        companion.setAttribute(
          "transform",
          "translate(" + target.x + " " + target.z + ")",
        );
    }
    if (!ready) return;
    if (
      ws?.readyState === WebSocket.OPEN &&
      ws.bufferedAmount < 1024 &&
      now - lastSent >= 66 &&
      (p.x !== lastX || p.z !== lastZ)
    ) {
      ws.send(JSON.stringify({ type: "move", ...pose() }));
      lastX = p.x;
      lastZ = p.z;
      lastSent = now;
    }
    if (!target) return;
    partnerModel();
    const q = peer.position;
    const dx = target.x - q.x,
      dz = target.z - q.z;
    const delta = target.yaw - peer.rotation.y;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    const distance = Math.hypot(dx, dz);
    if (distance === 0 && Math.abs(turn) < 0.001 && swing === 0) return;
    const t = distance < 0.001 || distance > 4 ? 1 : 1 - Math.exp(-18 * dt);
    q.x += dx * t;
    q.z += dz * t;
    peer.rotation.y += turn * t;
    phase += distance * t * 4.4;
    swing = T.MathUtils.damp(swing, distance > 0.005 ? 1 : 0, 18, dt);
    if (swing < 0.001) swing = 0;
    const stride = Math.sin(phase) * swing;
    q.y = (onPier(q.x, q.z) ? 0.087 : 0.045) + Math.abs(stride) * 0.069;
    for (let i = 0; i < legs.length; i++)
      legs[i].rotation.x = stride * (i % 2 ? -1 : 1) * (i < 2 ? 0.66 : -0.58);
    invalidate();
  }
  return { tick, act, partner: () => target };
}
