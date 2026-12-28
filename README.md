# Gestiona tu negocio

Presupuestos y facturas en PDF, clientes, leads, horas y el IVA e IRPF de cada trimestre, para autónomos de servicios e instalaciones. Los datos viven en la cuenta de Google de cada usuario, no en un servidor nuestro.

El porqué de cada decisión está en [docs/MAPA.md](docs/MAPA.md).

## Probarla sin instalar nada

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

Las pestañas de la hoja se crean solas la primera vez. Para ver la app con datos de ejemplo, recarga la hoja y usa el menú **Gestiona tu negocio > Cargar datos de ejemplo**. Solo funciona en una hoja vacía: hazlo en una copia aparte de la que usarás de verdad.

## Actualizarla

1. En Apps Script, sustituye todo el contenido de `Código.gs` y de `Index` por el de los archivos nuevos, los dos a la vez, y guarda.
2. **Implementar > Gestionar implementaciones > Editar (lápiz) > Versión: Nueva versión > Implementar**. La URL no cambia.
3. Recarga la hoja de cálculo. Si se creó con la primera versión, en catalán, sus pestañas, columnas y estados pasan solos a español sin perder datos.

## Datos de tu empresa

Nombre, NIF, dirección, email, IBAN, Bizum y logotipo se editan en **Mi empresa** y se guardan en la pestaña `Empresa`. En el código no hay ninguno. Sin los datos obligatorios no se puede emitir ningún documento. Cada factura guarda una copia de los datos con los que se emitió.

## Seguridad

- **Cada uno ve solo lo suyo.** Una instalación por negocio, en su cuenta. El servidor comprueba quién entra en cada función; si se publica por error para "cualquier usuario", deniega el acceso.
- **Sin llaves en el código.** No usa claves de API ni servicios de terceros para guardar datos.
- **Correo solo de salida.** El permiso que pide permite enviar, no leer el buzón.
- **El servidor manda.** Recalcula los importes y valida NIF, IBAN y email, sin fiarse de lo que llega del navegador.
- **Librerías con huella (SRI).** El navegador las rechaza si alguien las altera.

Para dar acceso a otra persona de la misma organización de Google Workspace: propiedad del script `USUARIOS_AUTORIZADOS`, con los emails separados por comas, y ampliar el acceso de la implementación.

## Límites conocidos

- No cumple VeriFactu.
- El resumen de impuestos cubre el IVA repercutido y las retenciones de IRPF, no el IVA soportado.
- La librería de Excel (`xlsx` 0.18.5) tiene fallos publicados que afectan al abrir archivos manipulados: importa solo archivos tuyos.

## Pruebas

```bash
npm test
```

Cubren importes, numeración, rectificativas, datos congelados, validaciones y acceso denegado a terceros.

## Estructura

| Carpeta | Qué hay |
|---|---|
| `app/` | Lo que se instala: `Code.gs` (servidor), `Index.html` (pantallas y PDF) y el manifiesto |
| `demo/` | Simulador de Google para la demo y las pruebas |
| `scripts/` | Construcción de la demo |
| `tests/` | Pruebas del servidor |
| `docs/` | Mapa del proyecto |
