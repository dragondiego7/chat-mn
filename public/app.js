/* global io */
"use strict";

document.addEventListener("DOMContentLoaded", () => {
  const socket = io();
  const paraInput = document.getElementById("para");
  const usuarioFormularioArea = document.getElementById(
    "usuarioFormularioArea"
  );
  const usuarioFormulario = document.getElementById("usuarioFormulario");
  const usuarioLogin = document.getElementById("usuarioLogin");
  const mensagemArea = document.getElementById("mensagemArea");
  const mensagemFormulario = document.getElementById("mensagemFormulario");
  const mensagemInput = document.getElementById("mensagem");
  const chatBox = document.getElementById("chat");
  const usuariosList = document.getElementById("usuarios");

  usuarioFormulario.addEventListener("submit", (event) => {
    event.preventDefault();
    const login = usuarioLogin.value.trim();
    if (!login) return;

    socket.emit("novo usuario", login, (ok) => {
      if (ok) {
        usuarioFormularioArea.classList.add("hidden");
        mensagemArea.classList.remove("hidden");
        mensagemInput.focus();
      }
    });
    usuarioLogin.value = "";
  });

  mensagemFormulario.addEventListener("submit", (event) => {
    event.preventDefault();
    const msg = mensagemInput.value.trim();
    if (!msg) return;

    socket.emit("enviar mensagem", {
      msg,
      para: paraInput.value || "0",
    });
    mensagemInput.value = "";
  });

  mensagemInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      mensagemFormulario.requestSubmit();
    }
  });

  const OTHER_USER_COLORS = [
    { bg: "#e0f2fe", border: "#bae6fd", name: "#0369a1" },
    { bg: "#f3e8ff", border: "#e9d5ff", name: "#7e22ce" },
    { bg: "#fef3c7", border: "#fde68a", name: "#b45309" },
    { bg: "#ffe4e6", border: "#fecdd3", name: "#be123c" },
    { bg: "#ccfbf1", border: "#99f6e4", name: "#0f766e" },
    { bg: "#e0e7ff", border: "#c7d2fe", name: "#4338ca" },
  ];

  function getUserColor(key) {
    let hash = 0;
    for (let i = 0; i < key.length; i += 1) {
      hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    }
    return OTHER_USER_COLORS[hash % OTHER_USER_COLORS.length];
  }

  socket.on("nova mensagem", (data) => {
    const isOwn = data.senderId === socket.id;
    const item = document.createElement("div");
    item.className = `message-item ${isOwn ? "message-own" : "message-other"}`;

    const author = document.createElement("strong");
    author.className = "message-author";
    author.textContent = data.usuario;

    if (!isOwn) {
      const palette = getUserColor(data.senderId || data.usuario || "user");
      item.style.backgroundColor = palette.bg;
      item.style.borderColor = palette.border;
      author.style.color = palette.name;
    }

    const body = document.createElement("div");
    body.className = "message-body";
    body.textContent = data.msg;

    item.appendChild(author);
    item.appendChild(body);
    chatBox.appendChild(item);
    chatBox.scrollTop = chatBox.scrollHeight;
  });

  socket.on("recupera usuarios", (users) => {
    usuariosList.innerHTML = "";
    const activeTarget = paraInput.value;
    let targetStillOnline = false;

    for (const user of users) {
      if (user.id === socket.id) continue;

      const li = document.createElement("li");
      li.className = "user-item";
      li.dataset.id = user.id;

      if (user.id === activeTarget) {
        li.classList.add("active");
        targetStillOnline = true;
      }

      const palette = getUserColor(user.id || user.login || "user");
      li.style.backgroundColor = palette.bg;
      li.style.borderColor = palette.border;

      const nameSpan = document.createElement("span");
      nameSpan.className = "user-name";
      nameSpan.textContent = user.login;
      nameSpan.style.color = palette.name;

      const badge = document.createElement("span");
      badge.className = "badge";
      badge.textContent = "0";

      li.appendChild(nameSpan);
      li.appendChild(badge);
      usuariosList.appendChild(li);
    }

    if (!targetStillOnline) {
      paraInput.value = "0";
    }
  });

  usuariosList.addEventListener("click", (event) => {
    const item = event.target.closest(".user-item");
    if (!item) return;

    const wasActive = item.classList.contains("active");
    for (const el of usuariosList.querySelectorAll(".user-item.active")) {
      el.classList.remove("active");
    }

    if (wasActive) {
      paraInput.value = "0";
    } else {
      item.classList.add("active");
      paraInput.value = item.dataset.id;
    }
  });
});
