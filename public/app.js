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

  socket.on("nova mensagem", (data) => {
    const item = document.createElement("div");
    item.className = "message-item";

    const author = document.createElement("strong");
    author.textContent = data.usuario;

    item.appendChild(author);
    item.appendChild(document.createTextNode(`: ${data.msg}`));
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

      const nameSpan = document.createElement("span");
      nameSpan.textContent = user.login;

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
