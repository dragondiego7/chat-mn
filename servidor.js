"use strict";

const http = require("node:http");
const path = require("node:path");
const express = require("express");
const { Server } = require("socket.io");

const MAX_LOGIN_LENGTH = 32;
const MAX_MESSAGE_LENGTH = 1000;

/**
 * Creates the Express + Socket.IO chat server without binding to a port.
 * @returns {{ app: import("express").Express, server: http.Server, io: Server }}
 */
function createChatServer() {
  const app = express();
  const server = http.createServer(app);
  const io = new Server(server);

  const publicDir = path.join(__dirname, "public");
  app.use(express.static(publicDir));

  app.get("/health", (_req, res) => {
    res.json({ ok: true });
  });

  /** @type {Array<{ id: string, login: string }>} */
  const usuarios = [];

  function broadcastUsers() {
    io.emit("recupera usuarios", usuarios);
  }

  io.on("connection", (socket) => {
    socket.on("novo usuario", (rawLogin, callback) => {
      const login =
        typeof rawLogin === "string"
          ? rawLogin.trim().slice(0, MAX_LOGIN_LENGTH)
          : "";
      if (!login) {
        if (typeof callback === "function") callback(false);
        return;
      }

      socket.usuarioLogin = login;
      const existing = usuarios.find((u) => u.id === socket.id);
      if (existing) {
        existing.login = login;
      } else {
        usuarios.push({ id: socket.id, login });
      }

      if (typeof callback === "function") callback(true);
      broadcastUsers();
    });

    socket.on("enviar mensagem", (data) => {
      if (!socket.usuarioLogin || !data || typeof data !== "object") {
        return;
      }

      const msg =
        typeof data.msg === "string"
          ? data.msg.trim().slice(0, MAX_MESSAGE_LENGTH)
          : "";
      if (!msg) {
        return;
      }

      const payload = {
        msg,
        usuario: socket.usuarioLogin,
        senderId: socket.id,
      };
      const targetId = typeof data.para === "string" ? data.para : "0";

      if (targetId === "0" || targetId === "") {
        io.emit("nova mensagem", payload);
      } else {
        io.to(targetId).emit("nova mensagem", payload);
        if (targetId !== socket.id) {
          io.to(socket.id).emit("nova mensagem", payload);
        }
      }
    });

    socket.on("disconnect", () => {
      const index = usuarios.findIndex((u) => u.id === socket.id);
      if (index !== -1) {
        usuarios.splice(index, 1);
        broadcastUsers();
      }
    });
  });

  return { app, server, io };
}

if (require.main === module) {
  const port = Number(process.env.PORT) || 3000;
  const { server } = createChatServer();
  server.listen(port, () => {
    console.log(`Servidor rodando na porta ${port}...`);
  });
}

module.exports = { createChatServer };
