/* =========================================================================
   DaDo Fact — Lógica principal de la landing
   -------------------------------------------------------------------------
   1. Utilidades (formato en soles, escape HTML, iconos)
   2. Navegación (menú móvil, sección activa, sombra de cabecera)
   3. Contenido generado (funcionalidades, beneficios, planes, FAQ)
   4. Demo POS (catálogo, filtros, búsqueda, carrito, cálculos)
   5. Modal de cobro simulado
   6. Formulario de solicitud de demo (validación, sin envío)
   Todos los datos son ficticios y viven solo en memoria.
   ========================================================================= */
(function () {
  'use strict';

  /* =====================================================================
     1. Utilidades
     ===================================================================== */
  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /** Formatea céntimos a soles peruanos: 288 -> "S/ 2.88", 248640 -> "S/ 2,486.40" */
  var numberFmt;
  try {
    numberFmt = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  } catch (e) { numberFmt = null; }
  function soles(cents) {
    var value = cents / 100;
    var txt = numberFmt ? numberFmt.format(value) : value.toFixed(2);
    return 'S/ ' + txt;
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function icon(name, cls) {
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  }
  function normalize(t) {
    return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  }

  var yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* =====================================================================
     2. Navegación
     ===================================================================== */
  var header = $('.site-header');
  var toggle = $('#nav-toggle');
  var menu = $('#nav-menu');

  function setMenu(open) {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    toggle.querySelector('use').setAttribute('href', open ? '#i-x' : '#i-menu');
  }
  toggle.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
  $$('a', menu).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('open')) { setMenu(false); toggle.focus(); }
  });
  document.addEventListener('click', function (e) {
    if (menu.classList.contains('open') && !menu.contains(e.target) && !toggle.contains(e.target)) setMenu(false);
  });
  window.addEventListener('resize', function () { if (window.innerWidth > 960) setMenu(false); });

  function onScroll() { header.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Resalta el enlace de la sección visible
  var navLinks = $$('.nav-menu a[href^="#"]:not(.btn)');
  if ('IntersectionObserver' in window) {
    var sectionObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = '#' + entry.target.id;
        navLinks.forEach(function (a) {
          var on = a.getAttribute('href') === id;
          a.classList.toggle('active', on);
          if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    navLinks.forEach(function (a) {
      var s = document.querySelector(a.getAttribute('href'));
      if (s) sectionObserver.observe(s);
    });
  }

  /* =====================================================================
     3. Contenido generado
     ===================================================================== */
  var FEATURES = [
    { icon: 'cart', title: 'Punto de venta', text: 'Registra ventas en segundos desde una pantalla clara y pensada para el mostrador.',
      items: ['Búsqueda por nombre, SKU o código de barras', 'Detalle de productos y cantidades', 'Descuentos sujetos a permisos'] },
    { icon: 'file', title: 'Comprobantes electrónicos', text: 'Gestión prevista de los documentos electrónicos que usa un negocio en Perú.',
      items: ['Boletas electrónicas', 'Facturas electrónicas', 'Notas de crédito electrónicas'], flag: 'Requiere integración' },
    { icon: 'box', title: 'Productos e inventario', text: 'Tu catálogo ordenado y el stock siempre a la vista.',
      items: ['Catálogo, categorías y precios', 'Entradas y salidas de mercadería', 'Control de existencias'] },
    { icon: 'wallet', title: 'Caja y turnos', text: 'Cada turno con su apertura, movimientos y cierre bien cuadrados.',
      items: ['Apertura y cierre de caja', 'Ingresos, egresos y medios de pago', 'Resumen por cajero'] },
    { icon: 'users', title: 'Clientes y proveedores', text: 'Datos de contacto e historial comercial centralizados en un solo lugar.',
      items: ['Fichas de clientes y proveedores', 'Historial de compras y ventas', 'Información lista para facturar'] },
    { icon: 'chart', title: 'Reportes y dashboard', text: 'Consultas para entender cómo se mueve tu negocio.',
      items: ['Ventas por periodo', 'Productos y comprobantes', 'Movimientos de caja'] }
  ];
  $('#feat-grid').innerHTML = FEATURES.map(function (f) {
    return '<article class="feat">' +
      (f.flag ? '<span class="feat-flag">' + esc(f.flag) + '</span>' : '') +
      '<div class="feat-ico">' + icon(f.icon) + '</div>' +
      '<h3>' + esc(f.title) + '</h3><p>' + esc(f.text) + '</p>' +
      '<ul>' + f.items.map(function (i) { return '<li>' + icon('check') + esc(i) + '</li>'; }).join('') + '</ul>' +
      '</article>';
  }).join('');

  var BENEFITS = [
    { icon: 'layers', title: 'Operación centralizada', text: 'Ventas, caja, stock y clientes en una misma plataforma, sin saltar entre hojas y cuadernos.' },
    { icon: 'chart', title: 'Más visibilidad de ventas y stock', text: 'Consulta qué se vende, cuánto queda y qué conviene reponer.' },
    { icon: 'wallet', title: 'Control de caja y turnos', text: 'Cada cajero con su turno y cada movimiento con su responsable.' },
    { icon: 'file', title: 'Información ordenada', text: 'Datos consistentes para tomar decisiones con base en lo que realmente pasa en el negocio.' },
    { icon: 'zap', title: 'Menos tareas manuales', text: 'Evita registrar lo mismo dos veces: la venta alimenta inventario, caja y reportes.' },
    { icon: 'users', title: 'Sencillo para tu equipo', text: 'Una interfaz clara que se aprende rápido, pensada para el ritmo del mostrador.' }
  ];
  $('#ben-grid').innerHTML = BENEFITS.map(function (b) {
    return '<article class="ben"><span class="ben-ico">' + icon(b.icon) + '</span><h3>' + esc(b.title) + '</h3><p>' + esc(b.text) + '</p></article>';
  }).join('');

  var PLANS = [
    { name: 'Emprende', for: 'Para negocios que empiezan a ordenar sus ventas con un punto de venta.',
      price: 'Plan por definir', label: 'Pensado para', items: ['Un local y una caja', 'Catálogo y ventas del día', 'Acompañamiento en la puesta en marcha'],
      cta: 'Solicitar cotización' },
    { name: 'Negocio', for: 'Para equipos con varias personas en caja y más movimiento de inventario.', featured: true,
      price: 'Plan por definir', label: 'Pensado para', items: ['Varias cajas y turnos', 'Control de stock y reportes', 'Usuarios con distintos permisos'],
      cta: 'Solicitar cotización' },
    { name: 'A medida', for: 'Para operaciones con varios locales o necesidades de integración.',
      price: 'Conversemos sobre tu negocio', label: 'Pensado para', items: ['Múltiples locales', 'Integraciones específicas a evaluar', 'Alcance definido en conjunto'],
      cta: 'Conversemos' }
  ];
  $('#plan-grid').innerHTML = PLANS.map(function (p) {
    return '<article class="plan' + (p.featured ? ' featured' : '') + '">' +
      (p.featured ? '<span class="plan-flag">Para negocios en crecimiento</span>' : '') +
      '<h3>' + esc(p.name) + '</h3><p class="plan-for">' + esc(p.for) + '</p>' +
      '<div class="plan-price"><b>' + esc(p.price) + '</b><small>Sujeto a evaluación comercial</small></div>' +
      '<p class="plan-label">' + esc(p.label) + '</p>' +
      '<ul>' + p.items.map(function (i) { return '<li>' + icon('check') + esc(i) + '</li>'; }).join('') + '</ul>' +
      '<a class="btn ' + (p.featured ? 'btn-primary' : 'btn-ghost') + ' btn-block" href="#contacto">' + esc(p.cta) + '</a>' +
      '</article>';
  }).join('');

  var TAGS = { plan: ['tag-plan', 'Contemplado'], demo: ['tag-demo', 'En la demo'], dev: ['tag-dev', 'Requiere integración'] };
  var FAQS = [
    { q: '¿Qué es DaDo Fact?', tags: ['plan'],
      a: ['DaDo Fact es una plataforma de punto de venta y gestión comercial para negocios en Perú. Reúne venta, inventario, caja, clientes, reportes y comprobantes electrónicos en una sola experiencia.',
          'Esta web es un prototipo demostrativo: todavía no es un sistema en producción.'] },
    { q: '¿Qué incluye el punto de venta?', tags: ['plan', 'demo'],
      a: ['Registro de ventas, búsqueda por nombre, SKU o código de barras, detalle de productos, cantidades, tipo de comprobante y descuentos sujetos a permisos.',
          'En la sección «Prueba el punto de venta» puedes armar una venta de ejemplo y simular el cobro.'] },
    { q: '¿Qué documentos electrónicos contempla?', tags: ['plan', 'dev'],
      a: ['Se contemplan boletas, facturas y notas de crédito electrónicas.',
          'La emisión real requiere integrar un proveedor de facturación (PSE u OSE), firma digital, generación de XML, recepción de CDR, series y correlativos. Nada de esto está conectado en el prototipo.'] },
    { q: '¿Cómo se administra el inventario?', tags: ['plan'],
      a: ['Desde un catálogo con categorías y precios, registrando entradas y salidas de mercadería y consultando las existencias por producto.',
          'En la demo el catálogo es ficticio y el stock no se descuenta, porque aún no existe base de datos.'] },
    { q: '¿Cómo funciona el control de caja?', tags: ['plan'],
      a: ['Se contempla apertura y cierre de caja por turno, registro de ingresos y egresos, ventas por medio de pago y un resumen por cajero.',
          'El indicador «Caja abierta» de la demo es solo ilustrativo.'] },
    { q: '¿Qué medios de pago podrían integrarse?', tags: ['dev'],
      a: ['Efectivo, tarjetas, Yape, Plin u otras billeteras y terminales POS podrían evaluarse. Cada uno requiere una integración específica con su proveedor, que todavía no está desarrollada.'] },
    { q: '¿Funciona sin internet?', tags: ['dev'],
      a: ['No en esta etapa. El modo sin conexión y la sincronización posterior no están implementados; se evaluarían más adelante junto con las contingencias de la facturación electrónica.'] },
    { q: '¿Cómo solicito una demostración?', tags: ['demo'],
      a: ['Completa el formulario de la sección «Solicitar demo» con tu nombre, negocio, tipo de negocio y medio de contacto.',
          'En este prototipo el formulario es demostrativo: los datos no se envían ni se guardan.'] }
  ];
  $('#faq-list').innerHTML = FAQS.map(function (f, i) {
    var qid = 'faq-q-' + i, aid = 'faq-a-' + i;
    return '<div class="faq-item">' +
      '<h3><button type="button" class="faq-q" id="' + qid + '" aria-expanded="false" aria-controls="' + aid + '">' +
      '<span>' + esc(f.q) + '</span>' + icon('chevron') + '</button></h3>' +
      '<div class="faq-a" id="' + aid + '" role="region" aria-labelledby="' + qid + '" inert><div><div class="faq-a-inner">' +
      '<div class="tags">' + f.tags.map(function (t) { return '<span class="tag ' + TAGS[t][0] + '">' + TAGS[t][1] + '</span>'; }).join('') + '</div>' +
      f.a.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
      '</div></div></div></div>';
  }).join('');

  $('#faq-list').addEventListener('click', function (e) {
    var btn = e.target.closest('.faq-q');
    if (!btn) return;
    var item = btn.closest('.faq-item');
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    var open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    item.classList.toggle('open', open);
    if (open) panel.removeAttribute('inert'); else panel.setAttribute('inert', '');
  });

  /* =====================================================================
     4. Demo POS
     ===================================================================== */
  // Precios en céntimos para evitar errores de redondeo. Datos ficticios.
  var PRODUCTS = [
    { id: 'p1', name: 'Café molido 250 g',       sku: 'DF-001', barcode: '7750001000010', cat: 'Bebidas',    price: 2890, icon: 'coffee' },
    { id: 'p2', name: 'Agua mineral 625 ml',     sku: 'DF-002', barcode: '7750001000027', cat: 'Bebidas',    price: 350,  icon: 'droplet' },
    { id: 'p3', name: 'Vaso térmico',            sku: 'DF-003', barcode: '7750001000034', cat: 'Accesorios', price: 1990, icon: 'cup' },
    { id: 'p4', name: 'Chocolate bitter',        sku: 'DF-004', barcode: '7750001000041', cat: 'Snacks',     price: 650,  icon: 'choco' },
    { id: 'p5', name: 'Galletas integrales',     sku: 'DF-005', barcode: '7750001000058', cat: 'Snacks',     price: 480,  icon: 'cookie' },
    { id: 'p6', name: 'Botella reutilizable',    sku: 'DF-006', barcode: '7750001000065', cat: 'Accesorios', price: 2490, icon: 'bottle' },
    { id: 'p7', name: 'Té verde caja x 20',      sku: 'DF-007', barcode: '7750001000072', cat: 'Bebidas',    price: 1250, icon: 'leaf' },
    { id: 'p8', name: 'Barra de cereal',         sku: 'DF-008', barcode: '7750001000089', cat: 'Snacks',     price: 390,  icon: 'bar' }
  ];
  var CAT_STYLE = { 'Bebidas': 't-bev', 'Accesorios': 't-acc', 'Snacks': 't-snk' };
  var CATEGORIES = ['Todos'].concat(PRODUCTS.reduce(function (acc, p) {
    if (acc.indexOf(p.cat) === -1) acc.push(p.cat);
    return acc;
  }, []));
  var IGV_RATE = 18; // tasa referencial para la demo

  var state = { query: '', cat: 'Todos', cart: [] }; // cart: [{ id, qty }]
  var MAX_QTY = 99;

  var posEls = {
    search: $('#pos-search'), cats: $('#pos-cats'), grid: $('#pos-grid'), count: $('#pos-count'),
    list: $('#cart-list'), empty: $('#cart-empty'), clear: $('#cart-clear'),
    sub: $('#t-sub'), igv: $('#t-igv'), total: $('#t-total'), checkout: $('#checkout-btn'),
    mbar: $('#pos-mobile-bar'), mbCount: $('#mb-count'), mbTotal: $('#mb-total')
  };

  function findProduct(id) { return PRODUCTS.find(function (p) { return p.id === id; }); }
  function cartLine(id) { return state.cart.find(function (l) { return l.id === id; }); }

  /** Totales: el precio incluye IGV. IGV = total × 18 / 118 (referencial). */
  function computeTotals() {
    var total = 0, units = 0;
    state.cart.forEach(function (l) { total += findProduct(l.id).price * l.qty; units += l.qty; });
    var igv = Math.round(total * IGV_RATE / (100 + IGV_RATE));
    return { total: total, igv: igv, subtotal: total - igv, units: units };
  }

  function renderCats() {
    posEls.cats.innerHTML = CATEGORIES.map(function (c) {
      var n = c === 'Todos' ? PRODUCTS.length : PRODUCTS.filter(function (p) { return p.cat === c; }).length;
      return '<button type="button" class="chip" data-cat="' + esc(c) + '" aria-pressed="' + (state.cat === c) + '">' +
        esc(c) + ' <small>' + n + '</small></button>';
    }).join('');
  }

  function filteredProducts() {
    var q = normalize(state.query);
    return PRODUCTS.filter(function (p) {
      var inCat = state.cat === 'Todos' || p.cat === state.cat;
      if (!inCat) return false;
      if (!q) return true;
      return normalize(p.name).indexOf(q) > -1 || normalize(p.sku).indexOf(q) > -1 || p.barcode.indexOf(q) > -1;
    });
  }

  function renderGrid() {
    var list = filteredProducts();
    posEls.count.textContent = list.length === 1 ? '1 producto' : list.length + ' productos';
    if (!list.length) {
      posEls.grid.innerHTML = '<div class="pos-empty">' + icon('search') +
        ' No encontramos productos para «' + esc(state.query) + '». Prueba con otro nombre, SKU o código.</div>';
      return;
    }
    posEls.grid.innerHTML = list.map(function (p) {
      var line = cartLine(p.id);
      return '<button type="button" class="prod" data-id="' + p.id + '" aria-label="Agregar ' + esc(p.name) + ', ' + soles(p.price) + (line ? ', ' + line.qty + ' en la venta' : '') + '">' +
        (line ? '<span class="prod-qty" aria-hidden="true">' + line.qty + '</span>' : '') +
        '<span class="prod-ico ' + CAT_STYLE[p.cat] + '">' + icon(p.icon) + '</span>' +
        '<span class="prod-name">' + esc(p.name) + '</span>' +
        '<span class="prod-sku">' + esc(p.sku) + ' · ' + esc(p.cat) + '</span>' +
        '<span class="prod-foot"><span class="prod-price">' + soles(p.price) + '</span><span class="prod-add" aria-hidden="true">' + icon('plus') + '</span></span>' +
        '</button>';
    }).join('');
  }

  function renderCart() {
    var has = state.cart.length > 0;
    posEls.empty.hidden = has;
    posEls.list.hidden = !has;
    posEls.clear.disabled = !has;
    posEls.checkout.disabled = !has;

    posEls.list.innerHTML = state.cart.map(function (l) {
      var p = findProduct(l.id);
      return '<li class="cart-item" data-id="' + p.id + '">' +
        '<div><div class="ci-name">' + esc(p.name) + '</div><div class="ci-unit">' + soles(p.price) + ' c/u</div></div>' +
        '<div class="ci-total">' + soles(p.price * l.qty) + '</div>' +
        '<div class="ci-ctrl">' +
          '<button type="button" class="qty-btn" data-act="dec" aria-label="Disminuir cantidad de ' + esc(p.name) + '">' + icon('minus') + '</button>' +
          '<span class="qty-val" aria-label="Cantidad">' + l.qty + '</span>' +
          '<button type="button" class="qty-btn" data-act="inc" aria-label="Aumentar cantidad de ' + esc(p.name) + '"' + (l.qty >= MAX_QTY ? ' disabled' : '') + '>' + icon('plus') + '</button>' +
          '<button type="button" class="ci-remove" data-act="remove" aria-label="Retirar ' + esc(p.name) + ' de la venta">' + icon('trash') + '</button>' +
        '</div></li>';
    }).join('');

    var t = computeTotals();
    posEls.sub.textContent = soles(t.subtotal);
    posEls.igv.textContent = soles(t.igv);
    posEls.total.textContent = soles(t.total);
    posEls.mbar.hidden = !has;
    posEls.mbCount.textContent = String(t.units);
    posEls.mbTotal.textContent = soles(t.total);
  }

  function renderAll() { renderGrid(); renderCart(); }

  function addToCart(id) {
    var line = cartLine(id);
    if (line) { if (line.qty < MAX_QTY) line.qty += 1; }
    else state.cart.push({ id: id, qty: 1 });
    renderAll();
  }
  function changeQty(id, delta) {
    var line = cartLine(id);
    if (!line) return;
    line.qty = Math.min(MAX_QTY, line.qty + delta);
    if (line.qty <= 0) state.cart = state.cart.filter(function (l) { return l.id !== id; });
    renderAll();
  }
  function removeLine(id) {
    state.cart = state.cart.filter(function (l) { return l.id !== id; });
    renderAll();
  }
  function clearCart() { state.cart = []; renderAll(); }

  // Eventos del POS
  posEls.search.addEventListener('input', function () { state.query = posEls.search.value; renderGrid(); });
  posEls.search.addEventListener('keydown', function (e) {
    // Simula lector de código de barras: Enter con coincidencia exacta agrega el producto
    if (e.key !== 'Enter') return;
    e.preventDefault();
    var q = posEls.search.value.trim();
    var exact = PRODUCTS.find(function (p) { return p.barcode === q || normalize(p.sku) === normalize(q); });
    var list = filteredProducts();
    var target = exact || (list.length === 1 ? list[0] : null);
    if (target) {
      addToCart(target.id);
      posEls.search.value = ''; state.query = ''; renderGrid();
    }
  });
  posEls.cats.addEventListener('click', function (e) {
    var b = e.target.closest('.chip');
    if (!b) return;
    state.cat = b.getAttribute('data-cat');
    renderCats(); renderGrid();
  });
  posEls.grid.addEventListener('click', function (e) {
    var b = e.target.closest('.prod');
    if (!b) return;
    var id = b.getAttribute('data-id');
    addToCart(id);
    var again = posEls.grid.querySelector('.prod[data-id="' + id + '"]');
    if (again) { again.classList.add('bump'); again.focus({ preventScroll: true }); }
  });
  posEls.list.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-act]');
    if (!b) return;
    var id = b.closest('.cart-item').getAttribute('data-id');
    var act = b.getAttribute('data-act');
    if (act === 'inc') changeQty(id, 1);
    if (act === 'dec') changeQty(id, -1);
    if (act === 'remove') removeLine(id);
    // Mantener el foco en un control útil tras re-renderizar
    var row = posEls.list.querySelector('.cart-item[data-id="' + id + '"] button[data-act="' + act + '"]');
    (row || posEls.search).focus({ preventScroll: true });
  });
  posEls.clear.addEventListener('click', function () { clearCart(); posEls.search.focus(); });

  renderCats();
  renderAll();

  /* =====================================================================
     5. Modal de cobro simulado
     ===================================================================== */
  var modal = $('#checkout-modal');
  var supportsDialog = modal && typeof modal.showModal === 'function';

  function selectedDocType() {
    var r = $('input[name="doctype"]:checked');
    return r ? r.value : 'Boleta electrónica';
  }
  function openModal() {
    var t = computeTotals();
    if (!t.units) return;
    $('#m-doc').textContent = selectedDocType();
    $('#m-units').textContent = t.units + (t.units === 1 ? ' unidad' : ' unidades');
    $('#m-sub').textContent = soles(t.subtotal);
    $('#m-igv').textContent = soles(t.igv);
    $('#m-total').textContent = soles(t.total);
    if (supportsDialog) modal.showModal(); else modal.setAttribute('open', '');
    var focusTarget = modal.querySelector('#new-sale');
    if (focusTarget) focusTarget.focus();
  }
  function closeModal() {
    if (supportsDialog) modal.close(); else modal.removeAttribute('open');
    posEls.checkout.disabled ? posEls.search.focus() : posEls.checkout.focus();
  }
  posEls.checkout.addEventListener('click', openModal);
  $$('[data-close]', modal).forEach(function (b) { b.addEventListener('click', closeModal); });
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); }); // clic en el fondo
  modal.addEventListener('cancel', function (e) { e.preventDefault(); closeModal(); });   // tecla Escape
  $('#new-sale').addEventListener('click', function () { clearCart(); closeModal(); });

  /* =====================================================================
     6. Formulario de solicitud de demo (sin envío real)
     ===================================================================== */
  var form = $('#demo-form');
  var channel = $('#f-channel');
  var contact = $('#f-contact');
  var contactLabel = $('#f-contact-label');
  var formOk = $('#form-ok');

  var CHANNELS = {
    email:    { label: 'Correo electrónico', type: 'email', mode: 'email', auto: 'email', ph: 'nombre@negocio.pe' },
    whatsapp: { label: 'Número de WhatsApp', type: 'tel',   mode: 'tel',   auto: 'tel',   ph: '9XX XXX XXX' },
    phone:    { label: 'Número de teléfono', type: 'tel',   mode: 'tel',   auto: 'tel',   ph: '9XX XXX XXX o fijo' }
  };
  function syncChannel() {
    var c = CHANNELS[channel.value];
    contactLabel.textContent = c.label;
    contact.type = c.type;
    contact.inputMode = c.mode;
    contact.autocomplete = c.auto;
    contact.placeholder = c.ph;
    if (contact.getAttribute('aria-invalid') === 'true') validateField(contact);
  }
  channel.addEventListener('change', syncChannel);
  syncChannel();

  var RULES = {
    'f-name': function (v) { return v.length >= 2 ? '' : 'Ingresa tu nombre (mínimo 2 caracteres).'; },
    'f-biz': function (v) { return v.length >= 2 ? '' : 'Ingresa el nombre de tu negocio.'; },
    'f-type': function (v) { return v ? '' : 'Selecciona el tipo de negocio.'; },
    'f-contact': function (v) {
      if (!v) return 'Ingresa un dato de contacto.';
      if (channel.value === 'email') {
        return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Ingresa un correo válido, por ejemplo nombre@negocio.pe.';
      }
      var digits = v.replace(/[\s\-()+]/g, '').replace(/^51(?=\d{9}$)/, '');
      if (channel.value === 'whatsapp') {
        return /^9\d{8}$/.test(digits) ? '' : 'Ingresa un celular peruano de 9 dígitos que empiece con 9.';
      }
      return /^(9\d{8}|0?\d{7,8})$/.test(digits) ? '' : 'Ingresa un celular de 9 dígitos o un teléfono fijo válido.';
    }
  };

  function validateField(el) {
    var rule = RULES[el.id];
    if (!rule) return true;
    var msg = rule(el.value.trim());
    var err = document.getElementById(el.id + '-err');
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (err) {
      err.textContent = msg;
      if (msg) el.setAttribute('aria-describedby', err.id); else el.removeAttribute('aria-describedby');
    }
    return !msg;
  }

  Object.keys(RULES).forEach(function (id) {
    var el = document.getElementById(id);
    el.addEventListener('blur', function () { if (el.value.trim() || el.getAttribute('aria-invalid')) validateField(el); });
    el.addEventListener('input', function () { if (el.getAttribute('aria-invalid') === 'true') validateField(el); });
    el.addEventListener('change', function () { if (el.tagName === 'SELECT') validateField(el); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault(); // no hay servidor: nunca se envía
    var firstInvalid = null;
    Object.keys(RULES).forEach(function (id) {
      var el = document.getElementById(id);
      if (!validateField(el) && !firstInvalid) firstInvalid = el;
    });
    if (firstInvalid) { formOk.hidden = true; firstInvalid.focus(); return; }

    var name = $('#f-name').value.trim().split(/\s+/)[0];
    formOk.innerHTML = icon('check') +
      '<div><strong>¡Gracias, ' + esc(name) + '! Solicitud registrada solo en esta demostración.</strong><br>' +
      'Este formulario es demostrativo: tus datos no se transmitieron a ningún servidor ni se guardaron.</div>';
    formOk.hidden = false;
    form.reset();
    syncChannel();
    Object.keys(RULES).forEach(function (id) {
      var el = document.getElementById(id);
      el.removeAttribute('aria-invalid');
      el.removeAttribute('aria-describedby');
    });
    formOk.focus();
  });
})();
