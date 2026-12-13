/* =========================================================================
   DaDo Fact — Servicio del asistente Dadi
   -------------------------------------------------------------------------
   Contiene la configuración, la base de conocimiento y el motor de
   respuestas SIMULADAS (por palabras clave e intenciones).

   La interfaz (js/chatbot.js) solo conoce la función:
       getAssistantResponse(message, history) -> Promise<string>
   donde history es un arreglo de { role: 'user' | 'assistant', content }.

   Para conectar un LLM en el futuro, reemplaza el cuerpo de
   getAssistantResponse por una llamada fetch() a TU backend seguro
   (ver ejemplo comentado al final). Nunca llames a un proveedor de IA
   directamente desde el navegador ni expongas claves API aquí.
   ========================================================================= */
(function (global) {
  'use strict';

  /* ---------- Configuración ---------- */
  var CONFIG = {
    name: 'Dadi',
    mode: 'simulated',          // 'simulated' | 'remote' (futuro)
    endpoint: '/api/assistant', // usado solo en modo 'remote' (backend propio)
    minDelay: 650,              // retardo artificial (ms) para simular procesamiento
    maxDelay: 1400
  };

  var WELCOME =
    '¡Hola! Soy **Dadi**, el asistente virtual de DaDo Fact.\n' +
    'Puedo orientarte sobre el punto de venta, comprobantes electrónicos, inventario, caja, reportes y planes.\n' +
    'Ten en cuenta que soy una **demo con respuestas predefinidas**: no soy una IA conectada.';

  var SUGGESTIONS = [
    '¿Qué incluye el punto de venta?',
    '¿Cómo funciona la facturación electrónica?',
    '¿Puedo controlar el inventario?',
    '¿Tiene modo sin internet?'
  ];

  /* ---------- Base de conocimiento ----------
     Cada intención tiene palabras clave (sin tildes, en minúsculas),
     una respuesta y sugerencias de seguimiento opcionales.
     Las palabras con varias palabras se buscan como frase. */
  var INTENTS = [
    {
      id: 'saludo',
      keywords: ['hola', 'buenas', 'buenos dias', 'buenas tardes', 'buenas noches', 'hey', 'que tal'],
      weight: 0.5,
      reply: '¡Hola! ¿En qué te ayudo? Puedes preguntarme por el punto de venta, la facturación electrónica, el inventario, la caja o los planes.',
      follow: ['¿Qué es DaDo Fact?', '¿Qué incluye el punto de venta?']
    },
    {
      id: 'que_es',
      keywords: ['que es dado', 'dado fact', 'de que se trata', 'que hace', 'que ofrece', 'sistema', 'plataforma'],
      reply:
        '**DaDo Fact** es una plataforma de punto de venta y gestión comercial pensada para negocios en Perú.\n' +
        'Busca reunir en un solo lugar:\n' +
        '- Punto de venta\n- Comprobantes electrónicos\n- Productos e inventario\n- Caja y turnos\n- Clientes y proveedores\n- Reportes\n' +
        'Esta web es un **prototipo demostrativo**: puedes probar el POS más arriba, pero aún no es un sistema en producción.',
      follow: ['¿Qué incluye el punto de venta?', '¿Cuánto cuesta?']
    },
    {
      id: 'pos',
      keywords: ['punto de venta', 'pos', 'vender', 'venta', 'ventas', 'carrito', 'cobrar', 'mostrador', 'codigo de barras', 'sku', 'buscar producto'],
      reply:
        'El punto de venta de DaDo Fact contempla:\n' +
        '- Registro rápido de ventas\n- Búsqueda por nombre, SKU o código de barras\n- Detalle de productos y cantidades\n- Descuentos sujetos a permisos del usuario\n- Selección del tipo de comprobante\n' +
        'En la sección **Prueba el punto de venta** puedes armar una venta de ejemplo y simular el cobro. La demo no registra ventas ni emite comprobantes.',
      follow: ['¿Cómo se calcula el IGV?', '¿Cómo funciona la facturación electrónica?']
    },
    {
      id: 'facturacion',
      keywords: ['factura', 'facturas', 'facturacion', 'boleta', 'boletas', 'comprobante', 'comprobantes', 'nota de credito', 'sunat', 'pse', 'ose', 'electronica', 'xml', 'cdr', 'firma digital', 'serie', 'correlativo'],
      reply:
        'DaDo Fact **contempla** la gestión de boletas, facturas y notas de crédito electrónicas.\n' +
        'Para ser transparente:\n' +
        '- Esta demo **no emite comprobantes válidos**.\n' +
        '- La integración con **SUNAT, PSE u OSE no está conectada**.\n' +
        '- La firma digital, el XML, el CDR, las series y los correlativos se implementarán junto con un proveedor de facturación electrónica.',
      follow: ['¿Qué falta para producción?', '¿Puedo controlar el inventario?']
    },
    {
      id: 'igv',
      keywords: ['igv', 'impuesto', 'impuestos', '18%', 'tributario', 'subtotal'],
      reply:
        'En la demo, los precios **incluyen IGV**. El componente se separa de forma referencial así:\n' +
        '- IGV = total × 18 / 118\n- Subtotal = total − IGV\n' +
        'Es solo un cálculo de ejemplo: en un sistema real debe validarse según la configuración tributaria de cada negocio y producto.'
    },
    {
      id: 'inventario',
      keywords: ['inventario', 'stock', 'existencias', 'almacen', 'producto', 'productos', 'catalogo', 'categorias', 'kardex', 'entradas', 'salidas'],
      reply:
        'Sí, el control de inventario es parte del alcance previsto:\n' +
        '- Catálogo con categorías y precios\n- Entradas y salidas de mercadería\n- Control de existencias por producto\n- Alertas de stock bajo (contempladas)\n' +
        'En esta demo el catálogo es ficticio y el stock no se descuenta, porque aún no hay base de datos.',
      follow: ['¿Cómo funciona el control de caja?', '¿Qué reportes tendrá?']
    },
    {
      id: 'caja',
      keywords: ['caja', 'turno', 'turnos', 'apertura', 'cierre', 'arqueo', 'cajero', 'egresos', 'ingresos', 'efectivo'],
      reply:
        'El módulo de **caja y turnos** contempla:\n' +
        '- Apertura y cierre de caja\n- Registro de ingresos y egresos\n- Ventas por medio de pago\n- Resumen por cajero y turno\n' +
        'El indicador "Caja abierta" que ves en la demo es solo ilustrativo; no hay usuarios ni turnos reales todavía.'
    },
    {
      id: 'clientes',
      keywords: ['cliente', 'clientes', 'proveedor', 'proveedores', 'ruc', 'dni', 'contactos', 'historial'],
      reply:
        'DaDo Fact contempla centralizar **clientes y proveedores**: datos de contacto e historial comercial (compras, ventas y comprobantes asociados).\n' +
        'Las consultas automáticas de RUC o DNI requerirían una integración específica que aún no está desarrollada.'
    },
    {
      id: 'reportes',
      keywords: ['reporte', 'reportes', 'dashboard', 'estadisticas', 'indicadores', 'grafico', 'graficos', 'analisis', 'kpi'],
      reply:
        'Los **reportes y el dashboard** contemplan consultas de:\n' +
        '- Ventas por periodo\n- Productos más vendidos\n- Comprobantes emitidos\n- Movimientos de caja\n' +
        'Requieren el backend y la base de datos, que todavía no forman parte de este prototipo.'
    },
    {
      id: 'pagos',
      keywords: ['yape', 'plin', 'tarjeta', 'tarjetas', 'pago', 'pagos', 'medio de pago', 'medios de pago', 'pasarela', 'visa', 'mastercard', 'transferencia', 'qr', 'integracion', 'integraciones', 'api'],
      reply:
        'Medios como **Yape, Plin, tarjetas y terminales POS** requieren integraciones específicas con cada proveedor, que aún no están conectadas.\n' +
        'Lo previsto es registrar el medio de pago de cada venta para el cuadre de caja, y evaluar integraciones según las necesidades de cada negocio.',
      follow: ['¿Cuánto cuesta?', 'Quiero una demo']
    },
    {
      id: 'offline',
      keywords: ['sin internet', 'offline', 'sin conexion', 'desconectado', 'se cae el internet', 'sincronizacion', 'sincronizar', 'internet'],
      reply:
        'Por ahora **no**. El modo sin internet y la sincronización posterior **no están implementados** en este prototipo.\n' +
        'Es una capacidad que se evaluaría más adelante, considerando también las contingencias que exige la facturación electrónica.'
    },
    {
      id: 'precios',
      keywords: ['precio', 'precios', 'cuanto cuesta', 'costo', 'costos', 'plan', 'planes', 'tarifa', 'mensualidad', 'cotizacion', 'cotizar', 'suscripcion', 'pagar'],
      reply:
        'Los **precios y planes comerciales están por definir**. La propuesta dependerá de tu operación: número de cajas, usuarios, locales e integraciones.\n' +
        'Puedes dejar tus datos en **Solicitar demo** al final de la página para conversar sobre tu negocio.',
      follow: ['Quiero una demo']
    },
    {
      id: 'demo',
      keywords: ['demo', 'demostracion', 'contacto', 'contactar', 'asesor', 'llamar', 'agendar', 'reunion', 'quiero una demo', 'informacion'],
      reply:
        'Con gusto. Baja hasta la sección **Solicitar demo** y completa tu nombre, negocio, tipo de negocio y medio de contacto.\n' +
        'Importante: en este prototipo el formulario es demostrativo y **no envía los datos** a ningún servidor.'
    },
    {
      id: 'produccion',
      keywords: ['produccion', 'falta', 'listo', 'lanzamiento', 'cuando', 'disponible', 'seguridad', 'usuarios', 'permisos', 'roles', 'base de datos', 'backend'],
      reply:
        'Esta versión es un **prototipo frontend**. Antes de usarse en producción se necesita:\n' +
        '- Backend y base de datos\n- Seguridad, usuarios, roles y permisos\n- Series y correlativos\n- Proveedor de facturación electrónica (PSE/OSE)\n- Plan de contingencias\n- Pruebas de cumplimiento tributario'
    },
    {
      id: 'ia',
      keywords: ['eres una ia', 'inteligencia artificial', 'chatgpt', 'robot', 'bot', 'quien eres', 'eres real', 'llm'],
      reply:
        'Soy **Dadi**, un asistente demostrativo. En esta versión respondo con **mensajes predefinidos** según palabras clave; no estoy conectado a ningún motor de inteligencia artificial.'
    },
    {
      id: 'gracias',
      keywords: ['gracias', 'muchas gracias', 'genial', 'perfecto', 'excelente', 'ok', 'listo gracias'],
      weight: 0.6,
      reply: '¡Con gusto! Si tienes otra consulta sobre DaDo Fact, aquí estoy.'
    },
    {
      id: 'despedida',
      keywords: ['adios', 'chau', 'chao', 'hasta luego', 'nos vemos'],
      weight: 0.6,
      reply: '¡Hasta pronto! Puedes volver a abrir el chat cuando quieras.'
    }
  ];

  var FALLBACK =
    'No tengo una respuesta preparada para esa consulta.\n' +
    'Puedo ayudarte con: punto de venta, facturación electrónica, inventario, caja y turnos, clientes, reportes, medios de pago, modo sin internet y planes.\n' +
    'Si prefieres hablar con el equipo, usa **Solicitar demo** al final de la página.';

  /* ---------- Utilidades ---------- */
  function normalize(text) {
    return String(text || '')
      .toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')  // quita tildes
      .replace(/[¿?¡!.,;:()"']/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function escapeRegExp(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

  /** Puntúa cada intención por coincidencias de palabras clave. */
  function detectIntent(message) {
    var text = ' ' + normalize(message) + ' ';
    var best = null, bestScore = 0;

    INTENTS.forEach(function (intent) {
      var score = 0;
      intent.keywords.forEach(function (kw) {
        var k = normalize(kw);
        var re = new RegExp('(^|\\s)' + escapeRegExp(k) + '(\\s|$)');
        if (re.test(text)) score += k.indexOf(' ') > -1 ? 2 : 1; // frases pesan más
      });
      score *= (intent.weight || 1);
      if (score > bestScore) { bestScore = score; best = intent; }
    });

    return bestScore > 0 ? best : null;
  }

  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function randomDelay() { return CONFIG.minDelay + Math.random() * (CONFIG.maxDelay - CONFIG.minDelay); }

  /* ---------- Motor simulado ---------- */
  async function simulatedEngine(message /*, history */) {
    await wait(randomDelay());
    var intent = detectIntent(message);
    lastFollowUps = intent && intent.follow ? intent.follow.slice() : [];
    return intent ? intent.reply : FALLBACK;
  }

  var lastFollowUps = [];

  /**
   * Punto de entrada único que usa la interfaz del chat.
   * @param {string} message  Mensaje actual del usuario.
   * @param {Array<{role:'user'|'assistant', content:string}>} history  Historial previo.
   * @returns {Promise<string>} Respuesta del asistente.
   */
  async function getAssistantResponse(message, history) {
    if (typeof message !== 'string' || !message.trim()) {
      throw new Error('Mensaje vacío');
    }
    var safeHistory = Array.isArray(history) ? history.slice(-20) : [];

    if (CONFIG.mode === 'simulated') {
      return simulatedEngine(message.trim(), safeHistory);
    }

    /* ---- Ejemplo para una fase futura (NO activo) ----
       El backend propio recibe el mensaje y el historial, llama al
       proveedor LLM con su clave guardada del lado del servidor y
       devuelve { reply: '...' }.

    var res = await fetch(CONFIG.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: message.trim(), history: safeHistory })
    });
    if (!res.ok) throw new Error('Error del servidor: ' + res.status);
    var data = await res.json();
    return data.reply;
    */
    throw new Error('Modo de asistente no disponible');
  }

  /* ---------- API pública ---------- */
  global.DadiService = {
    config: CONFIG,
    welcome: WELCOME,
    suggestions: SUGGESTIONS,
    getAssistantResponse: getAssistantResponse,
    getFollowUps: function () { return lastFollowUps.slice(); },
    _detectIntent: detectIntent // expuesto para pruebas
  };
  // Alias global con el nombre solicitado
  global.getAssistantResponse = getAssistantResponse;
})(window);
