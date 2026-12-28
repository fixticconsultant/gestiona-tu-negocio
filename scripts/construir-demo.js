// Construye la demo pública: app/Index.html + el mismo app/Code.gs + demo/simulador.js  ->  publico/
// Uso: npm run demo
const fs = require('fs'), path = require('path'), raiz = path.join(__dirname, '..');
const leer = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const out = path.join(raiz, 'publico');
fs.mkdirSync(out, { recursive: true });

let html = leer('app/Index.html');
const poner = (de, a) => { if (html.split(de).length !== 2) throw new Error('No encuentro una sola vez: ' + de); html = html.replace(de, () => a); };
poner('<base target="_top">', '<title>Gestiona tu negocio · Demo</title>\n<meta name="description" content="Demo con datos inventados de una app de presupuestos y facturas para autónomos.">');
// las librerías se sirven desde la propia demo
html = html.replace(/<script src="[^"]*\/(jspdf\.umd\.min\.js|xlsx\.full\.min\.js)"[^>]*>/g, '<script src="$1">');
poner('<body>', `<body>
<div style="max-width:1680px;margin:0 auto 14px;background:#FDE3C8;color:#5c2f05;border-radius:12px;padding:12px 18px;font-size:14px;display:flex;gap:14px;justify-content:space-between;align-items:center;flex-wrap:wrap;">
  <span><b>Demo.</b> La empresa y los clientes son inventados. Lo que escribas se queda en este navegador y no se envía ningún correo.</span>
  <span style="display:flex;gap:8px;flex-wrap:wrap;"><button class="mini-btn" type="button" onclick="reiniciarDemo(true)">Restablecer ejemplo</button><button class="mini-btn ghost" style="border-color:#5c2f05;color:#5c2f05;" type="button" onclick="reiniciarDemo(false)">Empezar vacía</button></span>
</div>
<script src="simulador.js"></script>
<script src="servidor.js"></script>`);
html = html.replace("Tus datos se guardan en tu propia cuenta de Google'", "Demo: en la versión instalada, tus datos se guardan en tu propia cuenta de Google'")
  .replace("Les teves dades es desen al teu propi compte de Google'", "Demo: a la versió instal·lada, les teves dades es desen al teu propi compte de Google'");
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.copyFileSync(path.join(raiz, 'demo/simulador.js'), path.join(out, 'simulador.js'));

const servidor = `(function () {
  var CLAVE = 'gestiona_demo_v1', sim = crearSimulador({ demo: true }), S = sim.servicios;
  var fn = (function (SpreadsheetApp, LockService, PropertiesService, Session, Utilities, DriveApp, MailApp, HtmlService) {
${leer('app/Code.gs')}
    return function (n) { return eval(n); };
  })(S.SpreadsheetApp, S.LockService, S.PropertiesService, S.Session, S.Utilities, S.DriveApp, S.MailApp, S.HtmlService);
  function guardar() { try { localStorage.setItem(CLAVE, sim.volcar()); } catch (e) {} }
  try { var g = localStorage.getItem(CLAVE); if (g) sim.cargar(g); else { fn('cargarDatosEjemplo')(); guardar(); } }
  catch (e) { console.error(e); }
  window.reiniciarDemo = function (conEjemplo) {
    if (!confirm('Se borrará lo que hayas escrito en esta demo. ¿Continuar?')) return;
    try { localStorage.removeItem(CLAVE); if (!conEjemplo) localStorage.setItem(CLAVE, '{"orden":[],"hojas":[]}'); } catch (e) {}
    location.reload();
  };
  // Igual que en Google: el navegador solo puede llamar a funciones que no acaban en "_"
  function ejecutor(ok, ko) {
    return new Proxy({}, { get: function (_, n) {
      if (n === 'withSuccessHandler') return function (f) { return ejecutor(f, ko); };
      if (n === 'withFailureHandler') return function (f) { return ejecutor(ok, f); };
      return function () {
        var a = JSON.parse(JSON.stringify([].slice.call(arguments)));
        setTimeout(function () {
          var r;
          try { if (!/^[A-Za-z]\\w*[A-Za-z0-9]$/.test(n)) throw new Error('Función no disponible'); r = JSON.parse(JSON.stringify(fn(n).apply(null, a))); guardar(); }
          catch (e) { if (ko) ko(e); return; }
          if (ok) ok(r);
        }, 60);
      };
    } });
  }
  window.google = { script: { run: ejecutor() } };
})();
`;
fs.writeFileSync(path.join(out, 'servidor.js'), servidor);
for (const [pkg, f] of [['jspdf', 'jspdf.umd.min.js'], ['xlsx', 'xlsx.full.min.js']]) {
  fs.copyFileSync(path.join(raiz, 'node_modules', pkg, 'dist', f), path.join(out, f));
}
console.log('Demo lista en publico/');
