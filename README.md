# Gestiona tu negocio

Presupuestos y facturas en PDF, clientes, leads, horas y el IVA e IRPF de cada trimestre, para autónomos de servicios e instalaciones. Los datos viven en la cuenta de Google de cada usuario, no en un servidor nuestro.

![Pantalla de inicio](docs/inicio.png)

| Qué | Dónde |
|---|---|
| Demo para probarla, con datos inventados | [fixticconsultant.github.io/gestiona-tu-negocio](https://fixticconsultant.github.io/gestiona-tu-negocio/) |
| Vídeo de demostración (5 minutos) | [Verlo en el navegador](https://fixticconsultant.github.io/gestiona-tu-negocio/video-demo.mp4) o [descargarlo](docs/video-demo.mp4) |
| Mapa del proyecto: el valor, el camino y las piezas | [docs/MAPA.md](docs/MAPA.md) |
| Manual de usuario | [PDF](docs/manuales/Manual_usuario_Gestiona_tu_negocio.pdf) · [Word](docs/manuales/Manual_usuario_Gestiona_tu_negocio.docx) |
| Manual técnico | [PDF](docs/manuales/Manual_tecnico_Gestiona_tu_negocio.pdf) · [Word](docs/manuales/Manual_tecnico_Gestiona_tu_negocio.docx) |
| Leer facturas con IA (opcional) | [docs/LECTURA_CON_IA.md](docs/LECTURA_CON_IA.md) |

## Qué hace

- **Presupuestos y facturas** con número correlativo, PDF, envío por correo y rectificativas. Un presupuesto pasa a factura con un botón.
- **Históricos separados** de presupuestos y de facturas, con estado, control de envío, filtros y exportación a Excel.
- **Clientes, leads y productos**, con importación desde Excel. **Control de horas** por cliente.
- **Facturas de proveedores** con su archivo guardado en Drive.
- **IVA repercutido, IVA soportado e IRPF** por trimestre, cada uno en su sección.
- **Dashboard** de facturación, cobros pendientes, gastos por proveedor y horas.
- Pantallas en castellano y catalán. La hoja de cálculo, solo en castellano.

## Probarla sin instalar nada

Abre la [demo](https://fixticconsultant.github.io/gestiona-tu-negocio/). Para ejecutarla en tu ordenador:

```bash
npm install
npm run demo      # crea publico/, una web estática
npx serve publico
```

La demo ejecuta el mismo `Code.gs` que se instala al cliente, sobre un simulador de Google Sheets. Los datos son inventados, se quedan en el navegador del visitante y no se envía ningún correo.

## Instalarla en una cuenta de Google

1. Crea una hoja de cálculo vacía en [sheets.new](https://sheets.new), con la cuenta de Google del negocio.
2. Abre **Extensiones > Apps Script**.
3. Pega `app/Code.gs` en `Código.gs`. Crea un archivo **HTML** llamado `Index` y pega `app/Index.html`.
4. En **Configuración del proyecto**, marca "Mostrar el archivo de manifiesto" y pega `app/appsscript.json`.
5. **Implementar > Nueva implementación > Aplicación web**. Ejecutar como: **yo**. Acceso: **solo yo**. Autoriza los permisos.
6. Abre la URL que te da Google y rellena **Mi empresa**.

El [manual técnico](docs/manuales/Manual_tecnico_Gestiona_tu_negocio.pdf) lo explica paso a paso, con los permisos, las pestañas y las funciones.

Las pestañas de la hoja se crean solas la primera vez. Para ver la app con datos de ejemplo, recarga la hoja y usa el menú **Gestiona tu negocio > Cargar datos de ejemplo**. Solo funciona en una hoja vacía: hazlo en una copia aparte de la que usarás de verdad.

## Actualizarla

1. En Apps Script, sustituye todo el contenido de `Código.gs` y de `Index` por el de los archivos nuevos, los dos a la vez. Si `appsscript.json` ha cambiado, sustitúyelo también. Guarda.
2. **Implementar > Gestionar implementaciones > Editar (lápiz) > Versión: Nueva versión > Implementar**. La URL no cambia.
3. Recarga la hoja de cálculo.

## Datos de tu empresa

Nombre, NIF, dirección, email, IBAN, Bizum y logotipo se editan en **Mi empresa** y se guardan en la pestaña `Empresa`. En el código no hay ninguno. Sin los datos obligatorios no se puede emitir ningún documento. Cada factura guarda una copia de los datos con los que se emitió.

## Facturas de proveedores

Se escriben a mano en **Facturas de proveedores > + Nueva factura** y se puede adjuntar el PDF o una foto. Si quieres que la IA rellene los datos por ti, activa tu clave de Gemini: [pasos para generarla](docs/LECTURA_CON_IA.md).

## Dónde se guardan los archivos

La carpeta se crea en Drive, junto a la hoja de cálculo. Los años y meses aparecen solo cuando hay algo que guardar.

```
Documentos_APP_GESTIONA_TU_NEGOCIO/
├── Presupuestos/
│   ├── Presupuestos_clientes/2026/12/
│   └── Presupuestos_proveedores/
└── Facturas/
    ├── Facturas_clientes/2026/12/
    └── Facturas_proveedores/2026/12/
```

## Seguridad

- **Cada uno ve solo lo suyo.** Una instalación por negocio, en su cuenta. El servidor comprueba quién entra en cada función; si se publica por error para "cualquier usuario", deniega el acceso.
- **Sin llaves en el código.** Los datos no se guardan en ningún servicio de terceros. La única clave posible, la de la lectura con IA, es opcional, la pone cada usuario y se queda en las propiedades de su script.
- **Correo solo de salida.** El permiso que pide permite enviar, no leer el buzón.
- **El servidor manda.** Recalcula los importes y valida NIF, IBAN y email, sin fiarse de lo que llega del navegador.
- **Librerías con huella (SRI).** El navegador las rechaza si alguien las altera.

Para dar acceso a otra persona de la misma organización de Google Workspace: propiedad del script `USUARIOS_AUTORIZADOS`, con los emails separados por comas, y ampliar el acceso de la implementación.

## Límites conocidos

- No cumple VeriFactu.
- La sección IVA repercutido sale de tus facturas emitidas y la de IVA soportado, de las facturas de proveedores que registres. La app suma todo el IVA soportado: qué parte es deducible lo tienes que revisar tú o tu gestor.
- Los presupuestos de proveedores se archivan a mano en su carpeta de Drive.
- La librería de Excel (`xlsx` 0.18.5) tiene fallos publicados que afectan al abrir archivos manipulados: importa solo archivos tuyos.

## Pruebas

```bash
npm test
```

Cubren importes, numeración, rectificativas, estados, carpetas, facturas de proveedores, datos congelados, validaciones y acceso denegado a terceros.

## Estructura

| Carpeta | Qué hay |
|---|---|
| `app/` | Lo que se instala: `Code.gs` (servidor), `Index.html` (pantallas y PDF) y el manifiesto |
| `demo/` | Simulador de Google para la demo y las pruebas |
| `scripts/` | Construcción de la demo |
| `tests/` | Pruebas del servidor |
| `docs/` | Mapa del proyecto, manuales, vídeo y guía de lectura con IA |
