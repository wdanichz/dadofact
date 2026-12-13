/* Presentación del chat e historial compatible con APIs LLM: [{ role, content }]. */
document.addEventListener("DOMContentLoaded", () => {
  const launcher = document.getElementById("chatLauncher");
  const windowEl = document.getElementById("chatWindow");
  const close = document.getElementById("chatClose");
  const newChat = document.getElementById("newChat");
  const form = document.getElementById("chatForm");
  const input = document.getElementById("chatInput");
  const send = document.getElementById("chatSend");
  const messagesEl = document.getElementById("chatMessages");
  const typing = document.getElementById("typingRow");
  const prompts = document.getElementById("quickPrompts");
  if (!launcher || !windowEl || !form) return;

  let history = [];
  let processing = false;
  const nowLabel = () => new Intl.DateTimeFormat("es-PE", { hour: "2-digit", minute: "2-digit" }).format(new Date());

  function openChat() {
    windowEl.classList.add("open");
    windowEl.setAttribute("aria-hidden", "false");
    launcher.setAttribute("aria-expanded", "true");
    launcher.style.display = "none";
    input.focus();
  }
  function closeChat() {
    windowEl.classList.remove("open");
    windowEl.setAttribute("aria-hidden", "true");
    launcher.setAttribute("aria-expanded", "false");
    launcher.style.display = "grid";
  }
  function scrollBottom() { messagesEl.scrollTop = messagesEl.scrollHeight; }
  function addMessage(role, content) {
    history.push({ role, content });
    const row = document.createElement("div");
    row.className = `message ${role === "user" ? "user-message" : "assistant-message"}`;
    if (role === "assistant") {
      const avatar = document.createElement("div"); avatar.className = "message-avatar"; avatar.textContent = "D"; row.appendChild(avatar);
    }
    const wrap = document.createElement("div"); wrap.className = "bubble-wrap";
    const bubble = document.createElement("div"); bubble.className = "bubble";
    /* textContent evita interpretar mensajes como HTML. Conserva saltos de línea mediante CSS. */
    bubble.textContent = content;
    bubble.style.whiteSpace = "pre-line";
    const time = document.createElement("small"); time.className = "message-time"; time.textContent = nowLabel();
    wrap.append(bubble, time); row.appendChild(wrap); messagesEl.appendChild(row); scrollBottom();
  }
  async function submitMessage(raw) {
    const message = String(raw || "").trim();
    if (!message || processing) return;
    if (prompts) prompts.remove();
    addMessage("user", message);
    input.value = "";
    processing = true; send.disabled = true; input.disabled = true; typing.hidden = false; scrollBottom();
    try {
      const answer = await getAssistantResponse(message, history.slice());
      addMessage("assistant", answer);
    } catch (error) {
      addMessage("assistant", error.message || "Ocurrió un error. Inténtalo nuevamente.");
    } finally {
      processing = false; send.disabled = false; input.disabled = false; typing.hidden = true; input.focus(); scrollBottom();
    }
  }
  launcher.addEventListener("click", openChat);
  close.addEventListener("click", closeChat);
  form.addEventListener("submit", event => { event.preventDefault(); submitMessage(input.value); });
  prompts?.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (button) submitMessage(button.textContent);
  });
  newChat.addEventListener("click", () => {
    history = [];
    messagesEl.replaceChildren();
    const welcome = document.createElement("div"); welcome.className = "message assistant-message";
    const avatar = document.createElement("div"); avatar.className = "message-avatar"; avatar.textContent = "D";
    const wrap = document.createElement("div"); wrap.className = "bubble-wrap";
    const bubble = document.createElement("div"); bubble.className = "bubble"; bubble.textContent = "¡Empezamos de nuevo! 👋 Soy Dadi. ¿Qué te gustaría saber sobre DaDo Fact?";
    const time = document.createElement("small"); time.className = "message-time"; time.textContent = "Ahora";
    wrap.append(bubble, time); welcome.append(avatar, wrap); messagesEl.appendChild(welcome);
    const quick = document.createElement("div"); quick.className = "quick-prompts";
    ["¿Qué servicios ofrecen?", "¿Qué planes y precios tienen?", "Quiero agendar una cita", "¿Qué horarios manejan?"].forEach(label => { const b = document.createElement("button"); b.textContent = label; quick.appendChild(b); });
    quick.addEventListener("click", event => { const b = event.target.closest("button"); if (b) submitMessage(b.textContent); });
    messagesEl.appendChild(quick); scrollBottom();
  });
  document.addEventListener("keydown", event => { if (event.key === "Escape" && windowEl.classList.contains("open")) closeChat(); });
  window.openDadiChat = openChat;
});
