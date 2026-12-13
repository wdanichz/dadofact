# DaDo Fact — POS & Facturación Electrónica

Prototipo frontend de la página comercial de **DaDo Fact**, una plataforma de punto de venta (POS), gestión comercial y facturación electrónica orientada a negocios en Perú.

Incluye una landing completa, una **demostración interactiva del punto de venta** y **Dadi**, un asistente virtual con respuestas simuladas.

> ⚠️ **Prototipo demostrativo.** No es un sistema comercial listo para producción. No emite comprobantes válidos, no procesa pagos, no guarda datos y no envía información a ningún servidor.

---

## Estructura del proyecto

```
dadofact/
├── index.html                  Landing, demo POS, modal de cobro y marcado de Dadi
├── css/
│   ├── styles.css              Estilos generales, responsive y terminal POS
│   └── chatbot.css             Estilos del asistente Dadi
├── js/
│   ├── main.js                 Navegación, catálogo, filtros, carrito, cálculos, modal, FAQ y formulario
│   ├── chatbot.js              Interfaz del chat: historial, eventos, estados, sugerencias
│   └── assistant-service.js    Configuración, base de conocimiento y motor de respuestas simuladas
├── assets/images/
│   ├── dadofact-simbolo.png    Símbolo oficial (PNG con transparencia, proporciones originales)
│   ├── favicon-32.png          Favicon 32 px (generado a partir del símbolo, sin deformar)
│   ├── favicon-64.png          Favicon 64 px
│   └── apple-touch-icon.png    Icono 180 px para dispositivos iOS
└── README.md
```

Los scripts se cargan con `defer` en este orden: `assistant-service.js` → `chatbot.js` → `main.js`. No se usan módulos ES para que la página funcione también abriendo el archivo directamente (`file://`).

## Cómo ejecutarlo

**Opción 1 — Directo:** abre `index.html` con doble clic en un navegador moderno (Chrome, Edge, Firefox o Safari).

**Opción 2 — Servidor local (recomendado para pruebas):**

```bash
# Con Python
python3 -m http.server 8080
# o con Node
npx serve .
```

Luego visita `http://localhost:8080`.

No requiere instalación, compilación ni dependencias de backend.

## Despliegue como sitio estático

| Plataforma | Pasos |
|---|---|
| **Vercel** | Importa el repositorio o arrastra la carpeta en vercel.com/new. Framework: *Other*. Sin comando de build. Directorio de salida: la raíz. |
| **Netlify** | Arrastra la carpeta en app.netlify.com/drop, o conecta el repositorio sin comando de build y con *publish directory* = raíz. |
| **GitHub Pages** | Sube los archivos a un repositorio → *Settings* → *Pages* → *Deploy from a branch* → rama `main`, carpeta `/ (root)`. |

Todas las rutas son relativas, por lo que el sitio funciona también en subcarpetas (por ejemplo, `usuario.github.io/dadofact/`).

## Dependencias externas

- **Google Fonts** (Plus Jakarta Sans). Si no hay conexión, la página usa la fuente del sistema como respaldo.
- **Iconos:** trazos estilo Lucide incluidos como *sprite* SVG dentro de `index.html`. No se descarga ninguna librería.

## Funcionalidades incluidas

### Landing
- Franja superior, navegación fija con resaltado de la sección activa y menú hamburguesa en móviles (cierra con Esc, clic fuera o al elegir un enlace).
- Hero con mensaje principal, CTAs y una maqueta de terminal POS construida en HTML (con indicadores de venta, caja y stock de ejemplo).
- Seis módulos funcionales en tarjetas y lista de capacidades previstas, marcadas como *sujetas a definición*.
- Beneficios sin cifras ni resultados garantizados.
- Planes sin precios: "Plan por definir", "Solicitar cotización", "Conversemos sobre tu negocio".
- Preguntas frecuentes en acordeón accesible (`aria-expanded`, `aria-controls`, `inert`), con etiquetas *Contemplado*, *En la demo* y *Requiere integración*.
- Formulario de solicitud de demo con validación (nombre, negocio, tipo de negocio y medio de contacto con validación según canal: correo o celular peruano de 9 dígitos). **No envía datos**: muestra un mensaje que lo indica.

### Demo del punto de venta
- Encabezado de terminal, indicador de caja abierta (demostrativo), caja y vendedor de ejemplo.
- Buscador por nombre, SKU o código de barras. **Enter** con un código o SKU exacto agrega el producto (simula un lector de códigos).
- Filtro por categoría (Bebidas, Accesorios, Snacks) con contador.
- Carrito con incremento, disminución, retiro de productos y vaciado.
- Botón de descuento en estado deshabilitado: ilustra que los descuentos dependen de permisos.
- Selector de comprobante: Boleta, Factura o Nota de venta.
- Cálculos en céntimos (sin errores de coma flotante):
  - Los precios **incluyen IGV**.
  - `IGV = total × 18 / 118` (redondeado al céntimo), `Subtotal = total − IGV`.
  - El cálculo es **referencial** y debe validarse según la configuración tributaria real.
- Modal de cobro simulado (`<dialog>`) con tipo de comprobante, unidades e importes, y el aviso explícito de que **no se procesó ningún pago ni se emitió un comprobante válido**. No genera series ni correlativos.

### Asistente Dadi
- Botón flotante con mensaje contextual, ventana con encabezado "Dadi · DaDo Fact" e indicador "Asistente virtual · Demo".
- Mensajes del usuario a la derecha y del asistente a la izquierda, envío con Enter, bloqueo de mensajes vacíos, indicador de escritura, bloqueo de envíos duplicados, sugerencias rápidas, botón de nueva conversación y desplazamiento automático.
- El historial se conserva al cerrar y abrir el chat, y durante la sesión del navegador (`sessionStorage`, con tolerancia a fallos si no está disponible).
- Respuestas **simuladas** por palabras clave e intenciones, con respuesta genérica para consultas no reconocidas y manejo de errores.
- Dadi informa con transparencia que la demo no emite comprobantes, que SUNAT/PSE/OSE no está conectado, que Yape, Plin, tarjetas y terminales requieren integraciones, que el modo offline no existe y que los planes están por definir.

#### Preparado para un LLM futuro

La interfaz (`chatbot.js`) solo llama a:

```js
const reply = await getAssistantResponse(message, history);
// history: [{ role: 'user' | 'assistant', content: '...' }, ...]
```

Hoy esa función usa el motor simulado de `assistant-service.js`. Para conectar un modelo de lenguaje:

1. Crea un endpoint en **tu propio backend** (por ejemplo, `POST /api/assistant`) que reciba `{ message, history }`, llame al proveedor LLM con la clave guardada en el servidor y devuelva `{ reply }`.
2. En `assistant-service.js`, cambia `CONFIG.mode` a `'remote'` y descomenta el bloque `fetch()` de ejemplo.
3. Añade límites de uso, filtrado de entradas y registros del lado del servidor.

**Nunca** llames a un proveedor de IA directamente desde el navegador ni pongas claves API en el frontend.

## Accesibilidad y calidad

- HTML semántico, enlace "Saltar al contenido", etiquetas en todos los campos y botones con nombre accesible.
- Navegación completa con teclado y foco visible en turquesa.
- Regiones `aria-live` para el carrito, el contador de productos y el chat.
- Respeta `prefers-reduced-motion`.
- Montos en formato peruano: `S/ 1,234.56`, siempre con dos decimales.
- Probado en escritorio (1366 px) y móvil (375 px) sin desbordamiento horizontal ni errores de JavaScript.

## Limitaciones de esta versión

Esta entrega **no** incluye ni simula como operativo:

- Emisión real de facturas, boletas o notas de crédito ante SUNAT.
- Integración con PSE u OSE.
- Firma digital, generación de XML, recepción de CDR ni envío tributario.
- Base de datos ni persistencia de ventas, productos o stock.
- Usuarios, autenticación, roles ni control de permisos operativo.
- Pasarela de pagos, Yape, Plin, tarjetas ni terminales POS conectados.
- Operación sin conexión ni sincronización.
- Envío real del formulario de contacto.
- Motor de inteligencia artificial conectado al asistente.

## Componentes necesarios antes de producción

1. **Backend** (API) para ventas, catálogo, caja, clientes y reportes.
2. **Base de datos** con modelo de productos, inventario, movimientos, turnos, comprobantes y clientes.
3. **Seguridad:** HTTPS, autenticación, gestión de sesiones, protección de datos personales y auditoría.
4. **Roles y permisos** (cajero, supervisor, administrador), incluidos descuentos y anulaciones.
5. **Series y correlativos** de comprobantes gestionados por el servidor.
6. **Proveedor de facturación electrónica** (PSE u OSE): firma digital, XML UBL, CDR, comunicaciones de baja y resúmenes.
7. **Contingencias:** caída de internet o del proveedor, reenvíos y comprobantes de contingencia.
8. **Pruebas de cumplimiento tributario** y validación con un especialista contable.
9. Integraciones de medios de pago y, si aplica, modo offline con sincronización.
10. Backend seguro para el asistente si se conecta un LLM.

## Marca

- Paleta: `#111827` (texto), `#2861D8` (acción), `#12B7C8` (acento), `#FFFFFF`, `#F3F7FA` (fondo).
- El símbolo oficial se usa sin redibujar ni deformar. La versión completa se compone con el símbolo y el nombre "DaDo Fact" en HTML junto al descriptor "POS & FACTURACIÓN ELECTRÓNICA". Si existe un archivo oficial de la versión completa (símbolo + logotipo), colócalo en `assets/images/` y reemplaza el bloque `.brand` de la cabecera.

---

© DaDo Fact. Datos de productos, vendedor, montos e indicadores de la página son ficticios y solo sirven para la demostración.
