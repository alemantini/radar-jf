// Radar JFlândia: recebe as respostas da enquete "O que mais atrapalha o seu dia a dia?"
// Cole este código em Extensões > Apps Script da planilha "Enquete JFlândia - respostas"
// e publique como App da Web (Executar como: eu; Quem pode acessar: Qualquer pessoa).
// A planilha guarda as respostas (anônimas). O site só recebe a contagem, nunca as linhas.

var PROBLEMAS = ['transito','onibus','buracos','saude','seguranca','escola','chuva','lixo','luz','agua','calcada','rua','outro'];
var FREQ = ['diario','semana','mes','raro'];
var EFEITOS = ['atraso_trab','atraso_esc','dinheiro','saude','compromisso','estresse'];
var REGIOES = ['Centro','Norte','Nordeste','Leste','Sudeste','Sul','Oeste','Zona rural','Não moro em JF'];
var CABECALHO = ['data_hora','problema_1','problema_2','problema_3','outro','frequencia','efeitos','regiao','onde','id_aparelho'];

function aba_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sh.getLastRow() === 0) sh.appendRow(CABECALHO);
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function limpa_(t, max) {
  t = String(t || '').replace(/[<>]/g, '').replace(/\d[\d\s().-]{7,}\d/g, '[número removido]');
  if (/^[=+\-@]/.test(t)) t = "'" + t; // evita fórmula na planilha
  return t.slice(0, max).trim();
}

function placar_() {
  var cache = CacheService.getScriptCache();
  var c = cache.get('placar');
  if (c) return JSON.parse(c);
  var sh = aba_();
  var n = sh.getLastRow() - 1;
  var cont = {};
  PROBLEMAS.forEach(function (p) { cont[p] = 0; });
  if (n > 0) {
    sh.getRange(2, 2, n, 1).getValues().forEach(function (r) { if (cont.hasOwnProperty(r[0])) cont[r[0]]++; });
  }
  var out = {total: Math.max(n, 0), problema_1: cont, atualizado: new Date().toISOString()};
  cache.put('placar', JSON.stringify(out), 60);
  return out;
}

function doGet() {
  return json_(placar_());
}

function doPost(e) {
  var d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ok: false, erro: 'formato'}); }
  var probs = (d.problemas || []).filter(function (p) { return PROBLEMAS.indexOf(p) > -1; }).slice(0, 3);
  var efs = (d.efeitos || []).filter(function (x) { return EFEITOS.indexOf(x) > -1; });
  if (!probs.length || FREQ.indexOf(d.frequencia) < 0 || !efs.length || REGIOES.indexOf(d.regiao) < 0) {
    return json_({ok: false, erro: 'incompleto'});
  }
  var id = String(d.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 40);
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = aba_();
    if (id) {
      var props = PropertiesService.getScriptProperties();
      if (props.getProperty('v_' + id)) return json_({ok: true, repetido: true, placar: placar_()});
      props.setProperty('v_' + id, '1');
    }
    sh.appendRow([new Date(), probs[0], probs[1] || '', probs[2] || '', limpa_(d.outro, 60),
      d.frequencia, efs.join(','), d.regiao, limpa_(d.onde, 140), id]);
    CacheService.getScriptCache().remove('placar');
  } finally {
    lock.releaseLock();
  }
  return json_({ok: true, placar: placar_()});
}
