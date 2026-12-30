// Pruebas del servidor (Code.gs) sobre el simulador de Google. Uso: npm test
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const crearSimulador = require('../demo/simulador.js');
const codigo = fs.readFileSync(path.join(__dirname, '../app/Code.gs'), 'utf8');

function app(sinPreparar, opciones) {
  const sim = crearSimulador(opciones), n = Object.keys(sim.servicios);
  const fn = new Function(...n, codigo + '\nreturn function (x) { return eval(x); };')(...n.map(k => sim.servicios[k]));
  const a = { sim, f: (x, ...args) => fn(x)(...args) };
  if (!sinPreparar) a.f('getAllData');
  return a;
}
const EMP = { NombreFiscal: 'Ana Prueba', NIF: '12345678z', Direccion: 'Calle A, 1', CP: '08001', Municipio: 'Barcelona', Provincia: 'Barcelona', Email: 'ana@example.com', IBAN: 'ES91 2100 0418 4502 0005 1332', Bizum: '600000000' };
const conEmpresa = () => { const a = app(); a.f('saveEmpresa', EMP); return a; };
const cliente = (a, x) => a.f('saveCliente', { Nom: 'Cliente', NIF: '00000000T', Direccion: 'C/ B', CP: '08002', Municipio: 'Barcelona', Provincia: 'Barcelona', Email: 'c@example.com', IRPF: 0, ...x }).id;
const factura = (a, clienteId, items, x) => a.f('guardarDocumento', { tipo: 'Factura', fecha: '2026-12-28', fechaFin: '2027-01-27', clienteId, items: items || [{ descripcion: 'Trabajo', cantidad: 1, precio: 100, ivaPct: 21 }], ...x });

test('una hoja vacía se prepara sola y no trae datos de ninguna empresa', () => {
  const d = app().f('getAllData');
  assert.deepEqual(Object.values(d.empresa).filter(Boolean), []);
  assert.equal(d.clientes.length + d.documentos.length, 0);
  assert.ok(d.config.estadosFactura.includes('Pendiente de cobro'));
});
test('a una hoja que ya existía solo se le añaden las columnas que faltan', () => {
  const a = conEmpresa(); factura(a, cliente(a));
  const h = a.sim.hojas()['Facturas'];
  h.filas = h.filas.map(f => f.slice(0, 22));
  const d = a.f('getAllData');
  assert.equal(h.filas[0][23], 'NIF emisor');
  assert.equal(d.documentos.length, 1);
});
test('no queda ningún dato personal de FixTIC en el código', () => {
  const todo = ['app/Code.gs', 'app/Index.html'].map(f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');
  assert.doesNotMatch(todo, /fixtic/i);
  const ibanes = todo.match(/\bES\d{2}( ?\d{4}){5}\b/g).map(x => x.replace(/ /g, ''));
  assert.deepEqual([...new Set(ibanes)].sort(), ['ES0000000000000000000000', 'ES9121000418450200051332']);   // el hueco del formulario y el IBAN de ejemplo
});
test('valida NIF, NIE, CIF e IBAN', () => {
  const a = app(), ok = NIF => a.f('saveEmpresa', { ...EMP, NIF }), mal = x => assert.throws(() => a.f('saveEmpresa', { ...EMP, ...x }));
  ['12345678Z', 'X1234567L', 'B12345674', 'A58818501'].forEach(ok);
  [{ NIF: '12345678A' }, { NIF: 'B12345678' }, { NIF: '' }, { IBAN: 'ES9121000418450200051333' }, { Email: 'ana' }, { Logo: 'javascript:alert(1)' }].forEach(mal);
  assert.equal(a.f('saveEmpresa', { ...EMP, IBAN: '' }).empresa.IBAN, '');
});
test('sin datos de empresa no se emite nada', () => {
  const a = app(), c = cliente(a);
  assert.throws(() => factura(a, c), /Mi empresa/);
  assert.equal(a.f('getAllData').documentos.length, 0);
});
test('importes: IVA por línea, descuento e IRPF del cliente', () => {
  const a = conEmpresa(), r = factura(a, cliente(a, { IRPF: 15 }), [{ descripcion: 'x', cantidad: 3, precio: 33.33, dto: 10, ivaPct: 21 }, { descripcion: 'y', cantidad: 1, precio: 50, ivaPct: 10 }]);
  assert.deepEqual([r.base, r.iva, r.irpf, r.total], [139.99, 23.9, 21, 142.89]);
});
test('la factura conserva los datos del emisor aunque luego cambien', () => {
  const a = conEmpresa(), c = cliente(a); factura(a, c);
  a.f('saveEmpresa', { ...EMP, NombreFiscal: 'Otra Persona', NIF: '00000000T', IBAN: '' });
  factura(a, c);
  const [f1, f2] = a.f('getAllData').documentos;
  assert.deepEqual([f1.EmisorNombre, f1.EmisorNIF, f1.EmisorIBAN], ['Ana Prueba', '12345678Z', 'ES9121000418450200051332']);
  assert.deepEqual([f2.EmisorNombre, f2.EmisorIBAN], ['Otra Persona', '']);
});
test('numeración correlativa por serie y año, y rectificativa en negativo', () => {
  const a = conEmpresa(), c = cliente(a);
  assert.equal(factura(a, c).numero, 'F122026-001');
  assert.equal(factura(a, c).numero, 'F122026-002');
  assert.equal(factura(a, c, null, { fecha: '2027-01-02' }).numero, 'F012027-001');
  const r = a.f('rectificarFactura', 'F122026-001', 'Error en el importe');
  assert.match(r.numero, /^R\d{6}-001$/); assert.equal(r.total, -121);
  assert.throws(() => a.f('rectificarFactura', 'F122026-001', 'otra vez'));
});
test('presupuesto a un lead: se convierte en cliente antes de facturar', () => {
  const a = conEmpresa(), l = a.f('saveLead', { Nom: 'Interesado' }).id;
  const p = a.f('guardarDocumento', { tipo: 'Presupuesto', fecha: '2026-12-28', clienteId: l, items: [{ descripcion: 'x', cantidad: 1, precio: 10, ivaPct: 21 }] });
  assert.throws(() => factura(a, l), /convierte antes/);
  const c = a.f('convertirLeadACliente', l, false).clienteId;
  factura(a, c, null, { presupuestoRef: p.numero });
  assert.throws(() => factura(a, c, null, { presupuestoRef: p.numero }), /ya tiene la factura/);
});
test('un producto con IVA 0 % sigue con 0 % al leerlo', () => {
  const a = app(); a.f('saveProducto', { Nombre: 'Formación exenta', Precio: 50, IVA: 0 });
  assert.equal(a.f('getAllData').productos[0].IVA, 0);
});
test('un texto que parece fórmula no se ejecuta en la hoja', () => {
  const a = app(); cliente(a, { Nom: '=IMPORTXML("http://malo")', Notas: '+1' });
  assert.deepEqual(a.sim.hojas()['Clientes'].formulas, {});
});
test('se puede pasar de 1.000 filas', () => {
  const a = conEmpresa(), items = Array.from({ length: 1100 }, () => ({ descripcion: 'x', cantidad: 1, precio: 1, ivaPct: 21 }));
  assert.equal(factura(a, cliente(a), items).base, 1100);
});
test('el PDF se guarda y el correo sale con el nombre y la respuesta de la empresa', () => {
  const a = conEmpresa(), { numero } = factura(a, cliente(a));
  assert.throws(() => a.f('enviarPorEmail', numero, 'Factura', '', ''), /guarda el PDF/);
  a.f('guardarPdf', numero, 'Factura', 'JVBERi0='); a.f('enviarPorEmail', numero, 'Factura', 'Asunto', 'Hola');
  const m = a.sim.correos[0];
  assert.deepEqual([m.para, m.opc.name, m.opc.replyTo, m.opc.attachments[0].nombre], ['c@example.com', 'Ana Prueba', 'ana@example.com', numero + '.pdf']);
});
test('seguridad: ninguna función pública responde a otra persona', () => {
  const a = conEmpresa();
  const publicas = [...codigo.matchAll(/^function ([A-Za-z]\w*[A-Za-z0-9])\(/gm)].map(m => m[1]).filter(n => !['doGet', 'onOpen'].includes(n));
  assert.ok(publicas.length >= 20);
  for (const visitante of ['', 'intruso@example.com']) {
    a.sim.usuario.activo = visitante;
    publicas.forEach(n => assert.throws(() => a.f(n), /No tienes permiso/, n));
    assert.match(a.f('doGet').html, /privada/);
  }
  a.sim.props.USUARIOS_AUTORIZADOS = 'socia@example.com, otro@example.com'; a.sim.usuario.activo = 'socia@example.com';
  assert.ok(a.f('getAllData')); assert.equal(a.f('doGet').archivo, 'Index');
});
test('los datos de ejemplo solo entran en una hoja vacía', () => {
  const a = app(); a.f('cargarDatosEjemplo');
  const d = a.f('getAllData');
  assert.deepEqual([d.clientes.length, d.documentos.length, d.horas.length, d.horas[0].Cliente], [3, 8, 3, 'Comunidad Prueba 12']);
  assert.throws(() => a.f('cargarDatosEjemplo'), /ya tiene datos/);
});
test('lo que se escribe en la hoja está en español', () => {
  const a = app(); a.f('cargarDatosEjemplo');
  const n = a.f('getAllData').documentos.find(x => x.Tipo === 'Factura').Numero;
  a.f('rectificarFactura', n, 'Error');
  const h = a.sim.hojas(), txt = [...Object.keys(h), ...Object.values(h).flatMap(x => x.filas.flat())].join('|');
  assert.doesNotMatch(txt, /ç|·l|Pressup|Factures|Clients|Producte|Hores|Servei|Estat|Tipus|Pendent|Emissor|Adre|Raó|Import(\||$| I)|Preu|Dte_/);
});
const prov = x => ({ Numero: 'A-1', Fecha: '2026-11-30', Proveedor: 'Suministros', NIF: 'b-12345674', Base: 100, IVA: 21, IRPF: 0, Total: 121, ...x });
const PDF = { nombre: 'x.pdf', tipo: 'application/pdf', base64: 'JVBERi0=' };
/** Rutas de los archivos guardados en Drive. */
const archivos = a => { const r = []; (function ver(c, ruta) { c._archivos.forEach(f => r.push(ruta + '/' + f.getName())); c._subs.forEach(s => ver(s, ruta + '/' + s.getName())); })(a.sim.raiz(), ''); return r; };
const carpetas = a => { const r = []; (function ver(c, ruta) { c._subs.forEach(s => { r.push(ruta + s.getName()); ver(s, ruta + s.getName() + '/'); }); })(a.sim.raiz(), ''); return r; };

test('estado y enviada van de acuerdo', () => {
  const a = conEmpresa(), c = cliente(a), F = factura(a, c).numero;
  const P = a.f('guardarDocumento', { tipo: 'Presupuesto', fecha: '2026-12-28', clienteId: c, items: [{ descripcion: 'x', cantidad: 1, precio: 10, ivaPct: 21 }] }).numero;
  const ver = n => { const d = a.f('getAllData').documentos.find(x => x.Numero === n); return [d.Estado, d.Enviada]; };
  assert.deepEqual([ver(F), ver(P)], [['Pendiente de envío', 'No'], ['Pendiente de envío', 'No']]);
  a.f('actualizarEnviada', F, 'Factura', 'Sí'); a.f('actualizarEnviada', P, 'Presupuesto', 'Sí');
  assert.deepEqual([ver(F), ver(P)], [['Pendiente de cobro', 'Sí'], ['Pendiente de respuesta', 'Sí']]);
  a.f('actualizarEstado', F, 'Factura', 'Enviado'); assert.deepEqual(ver(F), ['Enviado', 'Sí']);
  a.f('actualizarEnviada', F, 'Factura', 'No'); assert.deepEqual(ver(F), ['Pendiente de envío', 'No']);
  a.f('actualizarEstado', F, 'Factura', 'Cobrada'); a.f('guardarPdf', F, 'Factura', 'JVBERi0='); a.f('enviarPorEmail', F, 'Factura', '', '');
  assert.deepEqual(ver(F), ['Cobrada', 'Sí']);
  assert.throws(() => a.f('actualizarEstado', P, 'Presupuesto', 'Cobrada'), /no válido/);
});
test('los estados de una hoja anterior se actualizan', () => {
  const a = conEmpresa(), n = factura(a, cliente(a)).numero, h = a.sim.hojas();
  h['Facturas'].filas[1][h['Facturas'].filas[0].indexOf('Estado')] = 'Emitida';
  const cfg = h['Configuración'].filas, c = cfg[0].indexOf('Estado factura');
  ['Borrador', 'Emitida', 'Pendiente de cobro', 'Cobrada', 'Anulada'].forEach((v, i) => { cfg[i + 1][c] = v; });
  assert.equal(a.f('getAllData').documentos.find(x => x.Numero === n).Estado, 'Pendiente de envío');
  assert.deepEqual(cfg.slice(1, 6).map(f => f[c]), ['Pendiente de envío', 'Enviado', 'Pendiente de cobro', 'Cobrada', 'Anulada']);
});
test('los PDF se archivan por año y mes, y solo se crean los meses con documentos', () => {
  const a = conEmpresa(), n = factura(a, cliente(a)).numero, M = 'Documentos_APP_GESTIONA_TU_NEGOCIO';
  a.f('guardarPdf', n, 'Factura', 'JVBERi0='); a.f('guardarPdf', n, 'Factura', 'JVBERi0=');
  assert.deepEqual(archivos(a), [`/${M}/Facturas/Facturas_clientes/2026/12/${n}.pdf`]);
  assert.deepEqual(carpetas(a).sort(), [M, M + '/Facturas', M + '/Facturas/Facturas_clientes', M + '/Facturas/Facturas_clientes/2026', M + '/Facturas/Facturas_clientes/2026/12',
    M + '/Facturas/Facturas_proveedores', M + '/Presupuestos', M + '/Presupuestos/Presupuestos_clientes', M + '/Presupuestos/Presupuestos_proveedores']);
});
test('facturas de proveedores: alta, archivo, corrección, duplicados y borrado', () => {
  const a = app(), R = '/Documentos_APP_GESTIONA_TU_NEGOCIO/Facturas/Facturas_proveedores/2026/', id = a.f('saveFacturaProv', prov({ Archivo: PDF })).id;
  let f = a.f('getAllData').facturasProv[0];
  assert.deepEqual([f.ID, f.Fecha, f.NIF, f.Base, f.IVAPct, f.Total], ['FPR-0001', '2026-11-30', 'B12345674', 100, 21, 121]);
  assert.deepEqual(archivos(a), [R + '11/2026-11-30_Suministros_A-1.pdf']);
  assert.throws(() => a.f('saveFacturaProv', prov({ Numero: 'a -1' })), /ya está registrada/);
  a.f('saveFacturaProv', prov({ ID: id, Fecha: '2026-12-01' }));
  assert.deepEqual(archivos(a), [R + '12/2026-11-30_Suministros_A-1.pdf']);
  a.f('saveFacturaProv', prov({ ID: id, Fecha: '2026-12-01', Archivo: { ...PDF, tipo: 'image/png' } }));
  assert.deepEqual(archivos(a), [R + '12/2026-12-01_Suministros_A-1.png']);
  [{ Numero: '' }, { Base: 'x' }, { Numero: 'A-2', Archivo: { ...PDF, tipo: 'text/html' } }].forEach(x => assert.throws(() => a.f('saveFacturaProv', prov(x))));
  a.f('deleteFacturaProv', id);
  assert.deepEqual([a.f('getAllData').facturasProv.length, archivos(a).length], [0, 1]);
});
test('la lectura con IA solo funciona con la clave del usuario y no guarda nada', () => {
  const pedidos = []; let leido, codigo = 200;
  const a = app(false, { fetch: (url, o) => { pedidos.push({ url, o }); return { getResponseCode: () => codigo, getContentText: () => JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(leido) }] } }] }) }; } });
  a.f('saveEmpresa', EMP);
  assert.equal(a.f('getAllData').lecturaIA, false);
  assert.throws(() => a.f('leerFacturaIA', PDF), /no está activada/); assert.equal(pedidos.length, 0);
  a.sim.props.GEMINI_API_KEY = 'clave-de-prueba';
  assert.equal(a.f('getAllData').lecturaIA, true);
  assert.doesNotMatch(JSON.stringify(a.f('getAllData')), /clave-de-prueba/);
  leido = { esFactura: true, numero: ' A-7 ', fecha: '2026-12-01', proveedor: 'Suministros', nif: 'ES B12345674', base: 100, iva: 21, irpf: 0, total: 121, moneda: 'EUR' };
  const f = a.f('leerFacturaIA', PDF);
  assert.deepEqual([f.Numero, f.Fecha, f.NIF, f.Total, f.Avisos.length], ['A-7', '2026-12-01', 'B12345674', 121, 0]);
  assert.equal(pedidos[0].o.headers['x-goog-api-key'], 'clave-de-prueba'); assert.doesNotMatch(pedidos[0].url, /clave/);
  leido = { ...leido, nif: '12345678Z', fecha: '01/12/2026', total: 130 };
  assert.deepEqual([...a.f('leerFacturaIA', PDF).Avisos], ['fecha', 'nif', 'importes']);
  leido = { esFactura: false }; assert.throws(() => a.f('leerFacturaIA', PDF), /no parece una factura/);
  codigo = 429; assert.throws(() => a.f('leerFacturaIA', PDF), /cupo/);
  assert.equal(a.f('getAllData').facturasProv.length, 0);
});
