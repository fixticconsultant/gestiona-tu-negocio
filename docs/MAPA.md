# Mapa del proyecto

[Demo](https://fixticconsultant.github.io/gestiona-tu-negocio/) · [Vídeo](https://fixticconsultant.github.io/gestiona-tu-negocio/video-demo.mp4) · [Manual de usuario](manuales/Manual_usuario_Gestiona_tu_negocio.pdf) · [Manual técnico](manuales/Manual_tecnico_Gestiona_tu_negocio.pdf)

## El valor

**Menos papeleo, más tiempo para tu negocio.** Es para autónomos de servicios e instalaciones que hoy facturan con Excel, Word o papel y no quieren otra suscripción.

En las conversaciones de la Fase 2 salieron tres problemas, y cada uno tiene su respuesta en la app:

| Lo que nos contaron | Lo que hace la app |
|---|---|
| Un carpintero de aluminio: papel y Excel, con saltos en la numeración | El número lo asigna la app, correlativo por serie y año |
| Una diseñadora y un pintor: cada factura empieza en una plantilla | Clientes, servicios y datos propios se escriben una vez |
| Un fotógrafo: 34 € al mes por funciones que no usa | Sin cuota, y con lo justo |

## El camino

1. **Entra** y pone los datos de su empresa: NIF, dirección, IBAN, Bizum y logo.
2. **Trae sus clientes** desde Excel o los crea sobre la marcha.
3. **Hace un presupuesto** a un cliente o a un contacto nuevo y lo envía en PDF.
4. **Lo convierte en factura** con un botón, sin volver a teclear.
5. **Controla el cobro** con el estado de cada factura.
6. **Guarda las facturas de sus proveedores**, a mano o con ayuda de la IA, y su archivo queda en Drive.
7. **Cierra el trimestre** y exporta el IVA repercutido, el IVA soportado y el IRPF para su gestor.

## Las piezas y por qué

| Pieza | Por qué esta |
|---|---|
| **Hoja de cálculo de Google** como base de datos | El usuario ya sabe abrirla, es suya y se la queda aunque deje la app |
| **Apps Script** como servidor | Vive dentro de la hoja: coste cero y nada que mantener |
| **Carpetas de Drive por año y mes** | Los PDF y los gastos quedan ordenados solos, y el usuario los encuentra sin abrir la app |
| **Una instalación por negocio** | Nadie comparte base de datos, así que nadie puede ver lo de otro |
| **Página "Mi empresa"** | La misma app sirve para cualquiera sin tocar el código |
| **PDF hecho en el navegador** (jsPDF) | Sale al momento y no pasa por ningún servicio externo |
| **Facturas congeladas y rectificativas** | Una factura emitida no se cambia: se corrige con otra |
| **Lectura de facturas con IA, opcional** | Quien quiera ahorrarse teclear pone su propia clave; sin ella, todo funciona a mano |
| **Demo con simulador** | Se puede probar sin dar permisos de Google y sin ver datos de nadie |

## Lo que falta

- **VeriFactu.** La app no lo cumple. A autónomos y sociedades les obliga desde el 6 de octubre de 2028 (RDL 43/2026), pero a quien distribuye software ya le afecta desde el 29 de julio de 2025. Hay que resolverlo antes de venderla.
- **Instalación en menos pasos.** Hoy se hace a mano, acompañando al usuario.
