/**
 * Simulador mínimo de Google (hoja, Drive, correo) para la DEMO y las pruebas.
 *
 * La demo ejecuta el MISMO Code.gs que se instala en la cuenta del cliente; lo único
 * que cambia es que aquí la "hoja de cálculo" vive en el navegador del visitante.
 * No sale ningún dato a internet y no se envía ningún correo.
 */
function crearSimulador(opciones) {
  opciones = opciones || {};
  var hojas = {}, orden = [], props = {}, carpetas = {}, ficheros = {}, nId = 0, correos = [];

  /* ---------- guardar y recuperar (las fechas se marcan con {$d}) ---------- */
  function volcar() {
    return JSON.stringify({ orden: orden, props: props, hojas: orden.map(function (n) {
      var h = hojas[n];
      return { filas: h.filas.map(function (f) { return f.map(function (v) { return v instanceof Date ? { $d: v.getTime() } : v; }); }), formulas: h.formulas, maxR: h.maxR, maxC: h.maxC };
    }) });
  }
  function cargar(txt) {
    var o = JSON.parse(txt);
    orden = o.orden; props = o.props || {}; delete props.CARPETA_DOCS_ID; hojas = {};
    orden.forEach(function (n, i) {
      var h = o.hojas[i];
      h.filas = h.filas.map(function (f) { return f.map(function (v) { return v && v.$d ? new Date(v.$d) : v; }); });
      hojas[n] = h;
    });
  }

  /* ---------- celdas ---------- */
  function get(h, r, c) {
    var f = h.formulas[r + ',' + c];
    if (f) return calcularFormula(f, h);
    var fila = h.filas[r - 1];
    return fila && fila[c - 1] !== undefined ? fila[c - 1] : '';
  }
  function set(h, r, c, v) {
    delete h.formulas[r + ',' + c];
    while (h.filas.length < r) h.filas.push([]);
    var fila = h.filas[r - 1];
    while (fila.length < c) fila.push('');
    if (typeof v === 'string' && v.charAt(0) === '=') { h.formulas[r + ',' + c] = v; fila[c - 1] = ''; } else fila[c - 1] = v === undefined || v === null ? '' : v;
  }
  function numCol(l) { return l.split('').reduce(function (a, x) { return a * 26 + x.charCodeAt(0) - 64; }, 0); }
  /** Solo entiende la fórmula que escribe la app: =IFERROR(INDEX(H!$B:$B,MATCH(C2,H!$A:$A,0)),"") */
  function calcularFormula(f, aqui) {
    var m = f.match(/INDEX\((.+?)!\$([A-Z]+):.*?MATCH\(([A-Z]+)(\d+),.+?!\$([A-Z]+):/);
    if (!m) return '#ERROR!';
    var origen = hojas[m[1]];
    var clave = get(aqui, Number(m[4]), numCol(m[3]));
    for (var r = 1; r <= origen.filas.length; r++) if (clave !== '' && get(origen, r, numCol(m[5])) === clave) return get(origen, r, numCol(m[2]));
    return '';
  }
  function ultimaFila(h) {
    for (var r = h.filas.length; r > 0; r--) if (h.filas[r - 1].some(function (v, i) { return v !== '' || h.formulas[r + ',' + (i + 1)]; })) return r;
    return 0;
  }
  function ultimaCol(h) {
    return h.filas.reduce(function (a, f) { for (var i = f.length; i > a; i--) if (f[i - 1] !== '') return i; return a; }, 0);
  }

  function rango(h, r, c, nr, nc) {
    nr = nr || 1; nc = nc || 1;
    if (r < 1 || c < 1 || r + nr - 1 > h.maxR || c + nc - 1 > h.maxC) throw new Error('Las coordenadas del intervalo están fuera de las dimensiones de la hoja.');
    var yo = {
      getValues: function () { var o = []; for (var i = 0; i < nr; i++) { o.push([]); for (var j = 0; j < nc; j++) o[i].push(get(h, r + i, c + j)); } return o; },
      getValue: function () { return get(h, r, c); },
      getDisplayValue: function () { return String(get(h, r, c)); },
      setValue: function (v) { set(h, r, c, v); return yo; },
      setValues: function (vs) {
        if (vs.length !== nr || vs.some(function (f) { return f.length !== nc; })) throw new Error('El número de filas o columnas no coincide con el intervalo.');
        vs.forEach(function (f, i) { f.forEach(function (v, j) { set(h, r + i, c + j, v); }); }); return yo;
      },
      getFormula: function () { return h.formulas[r + ',' + c] || ''; },
      setFormula: function (f) { set(h, r, c, f); return yo; },
      copyTo: function (dest) { dest._pegar(h.formulas[r + ',' + c], r); },
      _pegar: function (f, desde) { set(h, r, c, f.replace(/MATCH\(([A-Z]+)(\d+)/, function (_, l, n) { return 'MATCH(' + l + (Number(n) + r - desde); })); }
    };
    ['setNumberFormat', 'setFontWeight', 'setBackground', 'setFontColor'].forEach(function (k) { yo[k] = function () { return yo; }; });
    return yo;
  }
  function hoja(n) {
    var h = hojas[n];
    return {
      getName: function () { return n; },
      setName: function (nuevo) {   // como en Google, las fórmulas que apuntan a esta pestaña siguen funcionando
        hojas[nuevo] = h; delete hojas[n]; orden[orden.indexOf(n)] = nuevo;
        orden.forEach(function (o) { var f = hojas[o].formulas; Object.keys(f).forEach(function (k) { f[k] = f[k].split(n + '!').join(nuevo + '!'); }); });
        n = nuevo;
      },
      getLastRow: function () { return ultimaFila(h); }, getLastColumn: function () { return ultimaCol(h); },
      getMaxRows: function () { return h.maxR; }, getMaxColumns: function () { return h.maxC; },
      insertRowsAfter: function (_, k) { h.maxR += k; }, insertColumnsAfter: function (_, k) { h.maxC += k; },
      setFrozenRows: function () {},
      getRange: function (r, c, nr, nc) { return rango(h, r, c, nr, nc); },
      deleteRow: function (r) {
        h.filas.splice(r - 1, 1); h.maxR--;
        var nf = {};
        Object.keys(h.formulas).forEach(function (k) {
          var p = k.split(',').map(Number); if (p[0] === r) return;
          nf[(p[0] > r ? p[0] - 1 : p[0]) + ',' + p[1]] = p[0] > r ? h.formulas[k].replace(/MATCH\(([A-Z]+)(\d+)/, function (_, l, n) { return 'MATCH(' + l + (Number(n) - 1); }) : h.formulas[k];
        });
        h.formulas = nf;
      }
    };
  }

  /* ---------- Drive ---------- */
  function iterador(a) { var i = 0; return { hasNext: function () { return i < a.length; }, next: function () { return a[i++]; } }; }
  var raiz = null;
  function carpeta(nombre) {
    var id = 'c' + (++nId), subs = [], archivos = [];
    return carpetas[id] = {
      getId: function () { return id; }, getName: function () { return nombre; }, isTrashed: function () { return false; }, _subs: subs, _archivos: archivos,
      getFoldersByName: function (n) { return iterador(subs.filter(function (s) { return s.getName() === n; })); },
      createFolder: function (n) { var s = carpeta(n); subs.push(s); return s; },
      getFilesByName: function (n) { return iterador(archivos.filter(function (a) { return a.getName() === n; })); },
      createFile: function (b) {
        var fid = 'f' + (++nId), sitio = archivos;
        var a = ficheros[fid] = { getName: function () { return b.nombre; }, getUrl: function () { return opciones.demo ? '' : 'https://drive.google.com/' + b.nombre; }, getId: function () { return fid; }, getBlob: function () { return b; },
          moveTo: function (c) { sitio.splice(sitio.indexOf(a), 1); sitio = c._archivos; sitio.push(a); },
          getAs: function () { return b; }, isTrashed: function () { return false; }, setTrashed: function () { sitio.splice(sitio.indexOf(a), 1); } };
        archivos.push(a); return a;
      }
    };
  }
  function dos(n) { return (n < 10 ? '0' : '') + n; }
  var usuario = { activo: 'propietario@example.com', efectivo: 'propietario@example.com' };

  return {
    volcar: volcar, cargar: cargar, correos: correos, usuario: usuario, hojas: function () { return hojas; }, props: props, raiz: function () { return raiz; },
    servicios: {
      SpreadsheetApp: {
        getActiveSpreadsheet: function () {
          return {
            getId: function () { return 'hoja'; },
            getSheetByName: function (n) { return hojas[n] ? hoja(n) : null; },
            toast: function () {},
            getSheets: function () { return orden.map(hoja); },
            insertSheet: function (n) { hojas[n] = { filas: [], formulas: {}, maxR: 1000, maxC: 26 }; orden.push(n); return hoja(n); }
          };
        },
        flush: function () {}, CopyPasteType: {}, getUi: function () { var m = { createMenu: function () { return m; }, addItem: function () { return m; }, addToUi: function () {} }; return m; }
      },
      LockService: { getScriptLock: function () { return { waitLock: function () {}, releaseLock: function () {} }; } },
      PropertiesService: { getScriptProperties: function () { return { getProperty: function (k) { return props[k] || null; }, setProperty: function (k, v) { props[k] = v; } }; } },
      Session: {
        getActiveUser: function () { return { getEmail: function () { return usuario.activo; } }; },
        getEffectiveUser: function () { return { getEmail: function () { return usuario.efectivo; } }; }
      },
      Utilities: {
        formatDate: function (d) { return d.getFullYear() + '-' + dos(d.getMonth() + 1) + '-' + dos(d.getDate()); },
        base64Decode: function (b) { return b; }, newBlob: function (d, tipo, nombre) { return { datos: d, tipo: tipo, nombre: nombre }; }
      },
      DriveApp: { getFileById: function (id) { if (ficheros[id]) return ficheros[id]; if (id !== 'hoja') throw new Error('No existe'); return { getParents: function () { return iterador([raiz = raiz || carpeta('Mi carpeta')]); } }; },
        getRootFolder: function () { return raiz = raiz || carpeta('Mi carpeta'); }, getFolderById: function (id) { if (!carpetas[id]) throw new Error('No existe'); return carpetas[id]; } },
      MailApp: { sendEmail: function (para, asunto, cuerpo, opc) {
        if (opciones.demo) throw new Error('la demo no envía correos. En tu instalación saldría desde tu cuenta de Google.');
        correos.push({ para: para, asunto: asunto, cuerpo: cuerpo, opc: opc });
      } },
      UrlFetchApp: { fetch: function (url, o) { return opciones.fetch(url, o); } },
      HtmlService: {
        createHtmlOutput: function (h) { var o = { html: h, setTitle: function () { return o; } }; return o; },
        createHtmlOutputFromFile: function (f) { var o = { archivo: f, setTitle: function () { return o; }, addMetaTag: function () { return o; } }; return o; }
      }
    }
  };
}
if (typeof module !== 'undefined') module.exports = crearSimulador;
