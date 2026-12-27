import { test } from "node:test";
import assert from "node:assert/strict";
import { WebSocket } from "ws";

test(
  "two players share movement and home state while rooms stay isolated",
  { timeout: 15000 },
  async (t) => {
    const origin = "http://127.0.0.1:8787";
    const room = crypto.randomUUID().replaceAll("-", "");
    function connect(id = room) {
      const ws = new WebSocket(
        origin.replace("http:", "ws:") + "/api/room/" + id,
        { origin },
      );
      t.after(() => ws.close());
      const received = [],
        waiting = [];
      ws.on("message", (raw) => {
        const packet = JSON.parse(raw);
        if (waiting.length) waiting.shift()(packet);
        else received.push(packet);
      });
      return {
        send: (data) => ws.send(JSON.stringify(data)),
        close: () => ws.close(),
        next: async (type) => {
          const msg =
            received.shift() ??
            (await new Promise((resolve) => waiting.push(resolve)));
          assert.equal(msg.type, type);
          return msg;
        },
      };
    }
    const a = connect();
    const first = await a.next("welcome");
    assert.equal(first.friend, null);
    a.send({ type: "move", x: 0, z: 1, yaw: 0 });
    a.send({ type: "act", action: "opened", value: true });
    assert.equal((await a.next("home")).home.opened, true);
    const b = connect();
    const welcome = await b.next("welcome");
    assert.equal(welcome.home.opened, true);
    assert.equal(welcome.friend.z, 1);
    assert.notEqual(welcome.self.slot, first.self.slot);
    assert.equal((await a.next("peer")).friend.slot, welcome.self.slot);
    await connect().next("full");
    const solo = connect(crypto.randomUUID().replaceAll("-", ""));
    assert.equal((await solo.next("welcome")).home.opened, false);
    b.send({ type: "move", x: 500, z: 0, yaw: 0 });
    b.send({ type: "move", x: 0, z: 0, yaw: 0 });
    assert.equal((await a.next("peer")).friend.x, 0);
    a.send({ type: "act", action: "opened", value: false });
    assert.equal((await a.next("home")).home.opened, true);
    await new Promise((resolve) => setTimeout(resolve, 80));
    b.send({ type: "move", x: 2, z: -4, yaw: 1 });
    await a.next("peer");
    b.send({ type: "act", action: "lit", value: true });
    assert.equal((await a.next("home")).home.lit, true);
    await b.next("home");
    await new Promise((resolve) => setTimeout(resolve, 80));
    b.send({ type: "move", x: -1.1, z: -3, yaw: 0 });
    await a.next("peer");
    b.send({ type: "act", action: "night", value: true });
    assert.equal((await a.next("home")).home.night, true);
    b.close();
    assert.equal((await a.next("peer")).friend, null);
    const c = connect();
    assert.equal((await c.next("welcome")).home.night, true);
  },
);
