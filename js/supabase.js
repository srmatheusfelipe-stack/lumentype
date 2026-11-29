// js/supabase.js

const SUPABASE_URL = 'https://gmolxsxxhkxrddywwwhm.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdtb2x4c3h4aGt4cmRkeXd3d2htIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODYzMTY3MjQsImV4cCI6MjEwMTg5MjcyNH0.eYRqPBcBY6RnYDTuQ_hihrNFXixhHbae6m9FAk2Iovg';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

console.log("🚀 Supabase conectado com sucesso!");

// ---------------------------------------------------------------
// Relogio unico da sala.
// Cada computador tem a hora um pouco diferente (ou muito). Como a rodada
// e marcada por horario (started_at / ends_at), um PC adiantado terminava a
// prova antes da hora e um atrasado comecava depois. Aqui medimos a diferenca
// para a hora do servidor do Supabase e todo mundo usa Relogio.agora().
// ---------------------------------------------------------------
const Relogio = (function () {
  var offset = 0, sincronizado = false;

  async function amostra() {
    var t0 = Date.now();
    var ctl = new AbortController();
    var to = setTimeout(function () { ctl.abort(); }, 4000);
    try {
      var r = await fetch(SUPABASE_URL + '/rest/v1/salas?select=id&limit=1', {
        headers: { apikey: SUPABASE_ANON_KEY }, cache: 'no-store', signal: ctl.signal
      });
      var t1 = Date.now();
      var d = r.headers.get('date');
      if (!d) return null;
      // o header Date vem truncado em segundos: soma meio segundo (erro max ~0,5s)
      var servidor = new Date(d).getTime() + 500;
      return { rtt: t1 - t0, off: servidor - (t0 + t1) / 2 };
    } catch (e) { return null; }
    finally { clearTimeout(to); }
  }

  async function sincronizar() {
    var as = [];
    for (var i = 0; i < 5; i++) { var a = await amostra(); if (a) as.push(a); }
    if (!as.length) return offset;
    as.sort(function (x, y) { return x.rtt - y.rtt; });
    var bons = as.slice(0, 3).map(function (a) { return a.off; }).sort(function (x, y) { return x - y; });
    offset = bons[Math.floor(bons.length / 2)];
    sincronizado = true;
    console.log('Relogio: diferenca para o servidor = ' + Math.round(offset) + ' ms');
    return offset;
  }

  return {
    sincronizar: sincronizar,
    ok: function () { return sincronizado; },
    agora: function () { return Date.now() + offset; },
    offset: function () { return offset; }
  };
})();
