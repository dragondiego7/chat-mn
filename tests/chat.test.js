"use strict";

const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const { io: createClient } = require("socket.io-client");
const { createChatServer } = require("../servidor");

function connectClient(baseUrl) {
  return new Promise((resolve, reject) => {
    const client = createClient(baseUrl, { forceNew: true });
    client.on("connect", () => resolve(client));
    client.on("connect_error", reject);
  });
}

function emitLogin(client, login) {
  return new Promise((resolve) => {
    client.emit("novo usuario", login, resolve);
  });
}

function waitForEvent(client, eventName) {
  return new Promise((resolve) => {
    client.once(eventName, resolve);
  });
}

describe("chat-mn server", () => {
  let server;
  let io;
  let baseUrl;
  const clients = [];

  beforeEach(async () => {
    const created = createChatServer();
    server = created.server;
    io = created.io;
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const { port } = server.address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    for (const client of clients) {
      client.disconnect();
    }
    clients.length = 0;
    await new Promise((resolve) => io.close(resolve));
  });

  it("serves index.html and /health without exposing server source", async () => {
    const homeRes = await fetch(baseUrl);
    assert.equal(homeRes.status, 200);
    const html = await homeRes.text();
    assert.match(html, /Online Chat/);

    const healthRes = await fetch(`${baseUrl}/health`);
    assert.equal(healthRes.status, 200);
    assert.deepEqual(await healthRes.json(), { ok: true });

    const serverJsRes = await fetch(`${baseUrl}/servidor.js`);
    assert.equal(serverJsRes.status, 404);
  });

  it("rejects empty logins and broadcasts valid messages", async () => {
    const alice = await connectClient(baseUrl);
    const bob = await connectClient(baseUrl);
    clients.push(alice, bob);

    assert.equal(await emitLogin(alice, "   "), false);
    assert.equal(await emitLogin(alice, "Alice"), true);
    assert.equal(await emitLogin(bob, "Bob"), true);

    const msgPromise = waitForEvent(bob, "nova mensagem");
    alice.emit("enviar mensagem", { msg: "Hello Bob!", para: "0" });
    const received = await msgPromise;

    assert.deepEqual(received, {
      usuario: "Alice",
      msg: "Hello Bob!",
      senderId: alice.id,
    });
  });

  it("delivers private messages only to sender and recipient", async () => {
    const alice = await connectClient(baseUrl);
    const bob = await connectClient(baseUrl);
    const charlie = await connectClient(baseUrl);
    clients.push(alice, bob, charlie);

    await emitLogin(alice, "Alice");
    await emitLogin(bob, "Bob");
    await emitLogin(charlie, "Charlie");

    let charlieReceived = false;
    charlie.on("nova mensagem", () => {
      charlieReceived = true;
    });

    const bobMsgPromise = waitForEvent(bob, "nova mensagem");
    alice.emit("enviar mensagem", { msg: "Secret", para: bob.id });
    const received = await bobMsgPromise;

    assert.deepEqual(received, {
      usuario: "Alice",
      msg: "Secret",
      senderId: alice.id,
    });
    await new Promise((r) => setTimeout(r, 50));
    assert.equal(charlieReceived, false);
  });
});
