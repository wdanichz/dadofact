# DaDo Fact — prototipo web POS y facturación

Prototipo responsive de una solución de punto de venta, gestión de inventario, caja y facturación electrónica orientada a negocios en Perú.

## Ejecutar

Abre `index.html` en un navegador moderno. No requiere instalación ni dependencias de compilación.

## Estructura

- `index.html`: landing comercial y demo interactiva de POS.
- `css/styles.css`: estilos de la web y terminal de ventas.
- `css/chatbot.css`: estilos del asistente virtual.
- `js/main.js`: navegación, catálogo, carrito, cálculo de importes, modales y formularios.
- `js/chatbot.js`: interfaz conversacional e historial local.
- `js/assistant-service.js`: respuestas simuladas de Dadi.
- `assets/`: recursos gráficos heredados del prototipo base; la interfaz DaDo Fact utiliza principalmente elementos CSS.

## Funcionalidades de demostración

- Catálogo con búsqueda y filtro por categoría.
- Carrito con incremento/decremento de cantidades.
- Cálculo de subtotal, IGV referencial incluido y total.
- Selección de tipo de comprobante.
- Modal de simulación de cobro.
- Preguntas frecuentes y asistente Dadi con respuestas automatizadas.
- Formulario de contacto de demostración.

## Importante: límites de esta versión

Este proyecto es un prototipo de interfaz (frontend). No contiene backend, base de datos, autenticación, persistencia de ventas, integración con SUNAT/PSE/OSE, firma digital, envío de XML/CDR, pasarela de pagos ni integración real con Yape, Plin o terminales POS. Tampoco implementa operación offline ni sincronización. El cálculo de IGV del POS es referencial y se muestra como componente incluido en el precio; debe validarse con las reglas tributarias y configuración comercial definitivas.

Antes de producción se requiere definir arquitectura backend, modelo de datos, seguridad, roles/permisos, series y correlativos, tratamiento de contingencias, proveedor de facturación y pruebas de cumplimiento tributario.

## Publicación

Puede desplegarse como sitio estático en Vercel, Netlify o GitHub Pages. Para funciones transaccionales se debe incorporar un backend y configurar variables secretas fuera del frontend.
