# Leer facturas de proveedores con IA

Es opcional. Sin esto, la app funciona igual y los datos de cada factura se escriben a mano.

Con una clave de Gemini, la IA de Google, aparece el botón **✨ Rellenar con IA** al añadir una factura de proveedor. Lee el PDF o la foto y rellena el formulario. No guarda nada por su cuenta: revisas los datos y guardas tú.

## 1. Genera la clave

1. Entra en [aistudio.google.com/api-keys](https://aistudio.google.com/api-keys) con tu cuenta de Google y acepta las condiciones.
2. Pulsa **Create API key**. Si no tienes ningún proyecto, Google crea uno.
3. Copia la clave. Es como una contraseña: no la envíes por correo ni la pegues en la hoja o en el código.
4. Activa la facturación de ese proyecto. Las condiciones de Google piden usar el servicio de pago cuando la app se ofrece a usuarios de la Unión Europea. Además, con él Google no usa tus facturas para mejorar sus productos. Consulta los [precios](https://ai.google.dev/gemini-api/docs/pricing) y las [condiciones](https://ai.google.dev/gemini-api/terms).

## 2. Ponla en tu instalación

1. Abre tu hoja de cálculo y ve a **Extensiones > Apps Script**.
2. En el menú de la izquierda, entra en **Configuración del proyecto** (el engranaje).
3. Al final de la página, en **Propiedades del script**, pulsa **Añadir propiedad del script**.
4. En **Propiedad** escribe `GEMINI_API_KEY`. En **Valor**, pega la clave. Guarda.
5. Comprueba que `appsscript.json` es el de esta versión. Incluye el permiso para conectar con un servicio externo, y Google te pedirá aceptarlo la próxima vez que ejecutes o publiques la app.
6. Recarga la app.

## 3. Úsala

1. **Facturas de proveedores > + Nueva factura**.
2. Elige el archivo (PDF, JPG o PNG, hasta 10 MB) y pulsa **✨ Rellenar con IA**.
3. Compara los datos con la factura. Si algo no cuadra, la app lo avisa.
4. Pulsa **Guardar factura**.

## Si algo falla

| Mensaje | Qué hacer |
|---|---|
| No aparece el botón | Revisa que la propiedad se llame exactamente `GEMINI_API_KEY` y recarga la app |
| Gemini no acepta la clave | Cópiala otra vez. Si es antigua y pone "Unrestricted", limítala a Gemini API en AI Studio o crea una nueva |
| Se ha agotado el cupo | Espera un rato o escribe los datos a mano |
| Error 404 o modelo no disponible | Google retira modelos con el tiempo. Añade la propiedad `GEMINI_MODEL` con uno de la [lista actual](https://ai.google.dev/gemini-api/docs/models) |

Para desactivarla, borra la propiedad `GEMINI_API_KEY`.

## Qué se envía a Google

Solo el archivo de esa factura, y tu nombre fiscal y NIF para no confundirte con el proveedor. Ocurre únicamente al pulsar el botón. En el servicio de pago, Google puede guardar un registro de las peticiones: se desactiva en los ajustes de registros (**Logs**) de AI Studio.
