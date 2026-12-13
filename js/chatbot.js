/* =========================================================================
   DaDo Fact — Interfaz del asistente Dadi
   -------------------------------------------------------------------------
   Responsable de: abrir/cerrar la ventana, renderizar mensajes, historial,
   indicador de escritura, sugerencias, bloqueo de envíos duplicados y
   reinicio. No contiene lógica de respuestas: delega en
   window.DadiService.getAssistantResponse(message, history).
   ========================================================================= */
(function () {
  'use strict';

  var service = window.DadiService;
  var STORAGE_KEY = 'dadofact.dadi.history';

  var els = {
    root: document.getElementById('dadi'),
    fab: document.getElementById('dadi-fab'),
    win: document.getElementById('dadi-window'),
    log: document.getElementById('dadi-log'),
    form: document.getElementById('dadi-form'),
    input: document.getElementById('dadi-text'),
    send: document.getElementById('dadi-send'),
    reset: document.getElementById('dadi-reset'),
    close: document.getElementById('dadi-close'),
    suggest: document.getElementById('dadi-suggest'),
    teaser: document.getElementById('dadi-teaser'),
    teaserClose: document.getElementById('dadi-teaser-close')
  };
  if (!els.root || !service) return;

  /** Historial en formato { role: 'user'|'assistant', content } */
  var history = [];
  var busy = false;
  var started = false;

  /* ---------- Persistencia de sesión (opcional, tolerante a fallos) ---------- */
  function saveHistory() {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(history)); } catch (e) { /* sin almacenamiento */ }
  }
  function loadHistory() {
    try {
      var raw = sessionStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed)) {
        return parsed.filter(function (m) {
          return m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string';
        });
      }
    } catch (e) { /* ignorar */ }
    return null;
  }

  /* ---------- Formato seguro de mensajes ---------- */
  function escapeHTML(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  /** Convierte texto simple (líneas, "- " viñetas y **negrita**) a HTML escapado. */
  function formatText(text) {
    var lines = escapeHTML(text).split('\n');
    var html = '', inList = false;
    lines.forEach(function (line) {
      var l = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
      if (/^\s*-\s+/.test(l)) {
        if (!inList) { html += '<ul>'; inList = true; }
        html += '<li>' + l.replace(/^\s*-\s+/, '') + '</li>';
      } else {
        if (inList) { html += '</ul>'; inList = false; }
        if (l.trim()) html += '<p>' + l + '</p>';
      }
    });
    if (inList) html += '</ul>';
    return html;
  }

  function timeNow() {
    var d = new Date();
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  /* ---------- Render ---------- */
  function renderMessage(role, content, opts) {
    opts = opts || {};
    var wrap = document.createElement('div');
    wrap.className = 'msg ' + (role === 'user' ? 'user' : 'bot') + (opts.error ? ' error' : '');

    if (role !== 'user') {
      var av = document.createElement('img');
      av.className = 'mini';
      av.src = 'assets/images/dadofact-simbolo.png';
      av.alt = '';
      wrap.appendChild(av);
    }

    var bubble = document.createElement('div');
    bubble.className = 'msg-bubble';
    if (role === 'user') {
      var p = document.createElement('p');
      p.textContent = content; // el texto del usuario nunca se interpreta como HTML
      bubble.appendChild(p);
    } else {
      bubble.innerHTML = formatText(content); // contenido propio, escapado en formatText
    }
    var sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = role === 'user' ? 'Tú dijiste: ' : 'Dadi respondió: ';
    bubble.insertBefore(sr, bubble.firstChild);

    if (opts.time !== false) {
      var t = document.createElement('span');
      t.className = 'msg-time';
      t.textContent = timeNow();
      bubble.appendChild(t);
    }

    wrap.appendChild(bubble);
    els.log.appendChild(wrap);
    scrollToBottom();
  }

  function showTyping() {
    var wrap = document.createElement('div');
    wrap.className = 'msg bot';
    wrap.id = 'dadi-typing';
    wrap.innerHTML =
      '<img class="mini" src="assets/images/dadofact-simbolo.png" alt="">' +
      '<div class="msg-bubble typing" role="status" aria-label="Dadi está escribiendo"><span></span><span></span><span></span></div>';
    els.log.appendChild(wrap);
    scrollToBottom();
  }
  function hideTyping() {
    var t = document.getElementById('dadi-typing');
    if (t) t.remove();
  }

  function scrollToBottom() {
    requestAnimationFrame(function () { els.log.scrollTop = els.log.scrollHeight; });
  }

  function renderSuggestions(list) {
    els.suggest.innerHTML = '';
    (list || []).forEach(function (text) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.disabled = busy;
      b.addEventListener('click', function () { submit(text); });
      els.suggest.appendChild(b);
    });
  }

  function setBusy(state) {
    busy = state;
    els.input.setAttribute('aria-busy', String(state));
    els.reset.disabled = state;
    updateSendState();
    Array.prototype.forEach.call(els.suggest.querySelectorAll('button'), function (b) { b.disabled = state; });
  }
  function updateSendState() {
    els.send.disabled = busy || !els.input.value.trim();
  }

  /* ---------- Flujo de conversación ---------- */
  function startConversation(restored) {
    els.log.innerHTML = '';
    renderMessage('assistant', service.welcome, { time: false });
    if (restored && restored.length) {
      history = restored;
      history.forEach(function (m) { renderMessage(m.role, m.content, { time: false }); });
      renderSuggestions(service.suggestions);
    } else {
      history = [];
      renderSuggestions(service.suggestions);
    }
    started = true;
  }

  async function submit(raw) {
    var text = String(raw || '').trim();
    if (busy) return;                 // evita envíos duplicados
    if (!text) {                      // evita mensajes vacíos
      els.input.focus();
      return;
    }

    renderMessage('user', text);
    var prior = history.slice();      // historial previo al mensaje actual
    history.push({ role: 'user', content: text });
    saveHistory();
    els.input.value = '';
    renderSuggestions([]);
    setBusy(true);
    showTyping();

    try {
      var reply = await service.getAssistantResponse(text, prior);
      hideTyping();
      if (typeof reply !== 'string' || !reply.trim()) throw new Error('Respuesta vacía');
      renderMessage('assistant', reply);
      history.push({ role: 'assistant', content: reply });
      saveHistory();
      var follow = service.getFollowUps ? service.getFollowUps() : [];
      renderSuggestions(follow.length ? follow : service.suggestions);
    } catch (err) {
      hideTyping();
      renderMessage('assistant', 'Lo siento, ocurrió un problema al procesar tu consulta. Inténtalo nuevamente en unos segundos.', { error: true });
      renderSuggestions(service.suggestions);
      if (window.console) console.warn('[Dadi]', err && err.message);
    } finally {
      setBusy(false);
      els.input.focus();
    }
  }

  function resetConversation() {
    if (busy) return;
    history = [];
    try { sessionStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignorar */ }
    startConversation(null);
    els.input.value = '';
    updateSendState();
    els.input.focus();
  }

  /* ---------- Abrir / cerrar ---------- */
  function openChat() {
    els.win.hidden = false;
    els.teaser.hidden = true;
    els.fab.setAttribute('aria-expanded', 'true');
    els.fab.setAttribute('aria-label', 'Cerrar asistente Dadi');
    if (!started) startConversation(loadHistory());
    scrollToBottom();
    setTimeout(function () { els.input.focus(); }, 50);
  }
  function closeChat(returnFocus) {
    els.win.hidden = true;
    els.fab.setAttribute('aria-expanded', 'false');
    els.fab.setAttribute('aria-label', 'Abrir asistente Dadi');
    if (returnFocus) els.fab.focus();
  }
  function toggleChat() { els.win.hidden ? openChat() : closeChat(false); }

  /* ---------- Eventos ---------- */
  els.fab.addEventListener('click', toggleChat);
  els.close.addEventListener('click', function () { closeChat(true); });
  els.reset.addEventListener('click', resetConversation);
  els.input.addEventListener('input', updateSendState);
  els.form.addEventListener('submit', function (e) {
    e.preventDefault();               // Enter dentro del input también dispara submit
    submit(els.input.value);
  });
  els.win.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeChat(true);
  });
  els.teaserClose.addEventListener('click', function () { els.teaser.hidden = true; });

  // Mensaje contextual tras unos segundos (una vez por sesión)
  var teaserSeen = false;
  try { teaserSeen = sessionStorage.getItem('dadofact.dadi.teaser') === '1'; } catch (e) { /* ignorar */ }
  if (!teaserSeen) {
    setTimeout(function () {
      if (els.win.hidden) {
        els.teaser.hidden = false;
        try { sessionStorage.setItem('dadofact.dadi.teaser', '1'); } catch (e) { /* ignorar */ }
        setTimeout(function () { els.teaser.hidden = true; }, 12000);
      }
    }, 4000);
  }
})();
