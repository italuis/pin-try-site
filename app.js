const LOGO = 'logo.svg';
document.documentElement.style.setProperty("--logo-ar", "720/1290"); document.documentElement.style.setProperty("--logo", `url("${LOGO}")`);
const GOOGLE_CLIENT_ID = '580453617075-o3deu0sc9uffqlg51hpk72crqbj3ce0b.apps.googleusercontent.com';   // Client ID do Google OAuth (tipo Web)
const SYNC_URL = 'https://pin-try-sync1.onrender.com';           // URL do servidor no Render, ex.: https://estudo-sync.onrender.com
let VER = 'Pin&Try 1.2.0 (build 4)';
let subColor = null;   // cor escolhida no card "Nova matéria"
let esColor = null;    // cor escolhida no pop-up de editar matéria
const K = 'estudo.v1', COLORS = ['#0E7C9A','#2BB673','#E0A526','#E0703A','#7A5AF8','#D9488F','#3B8E4F','#4B6FD8'];
const $ = s => document.querySelector(s);
const uid = () => Math.random().toString(36).slice(2,9) + Date.now().toString(36);
const now = () => Date.now();
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ic = (n, cls='') => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const live = a => (a || []).filter(x => !x.del);
const def = () => ({
  profile:{name:'',nick:'',email:'',photo:'',goal:'',weekly:20,tz:Intl.DateTimeFormat().resolvedOptions().timeZone,
    syncUrl:SYNC_URL,clientId:GOOGLE_CLIENT_ID,mode:'',idToken:'',updatedAt:0},
  prefs:{dark:matchMedia('(prefers-color-scheme:dark)').matches,pomo:25,brk:5,cd:25,maxSub:2,updatedAt:0},
  subjects:[], notes:[], sessions:[], exams:[], cards:[], events:[], weekHours:20, ws:null, updatedAt:0, syncedAt:0
});
let S; try { S = Object.assign(def(), JSON.parse(localStorage.getItem(K) || '{}')); } catch(e) { S = def(); }
let tab = 'spaces', sy, ed = null, filt = {s:'', t:''};
let authKind = 'login';
let fpEmail = '', fpCode = '', recOn = false, recStep = 1, recMsg = '', recBusy = false;
const authFoot = () => `<footer class="foot auth-foot"><div class="foot-grid">
  <div class="foot-col"><strong class="foot-brand">Pin&amp;Try</strong><p>${esc(tx('footer_tagline'))}</p></div>
  <div class="foot-col"><h3>Contato</h3><a data-mail="footer" href="mailto:${esc(mailFor('footer'))}">${esc(mailFor('footer'))}</a><p>${esc(tx('footer_hours'))}</p></div>
  <div class="foot-col"><h3>Legal</h3><button data-act="legalModal">Termos de uso</button><button data-act="legalModal">Política de privacidade</button></div>
</div><div class="foot-bottom"><span class="foot-copy">© 2026 Pin&amp;Try. Todos os direitos reservados.</span><span class="foot-ver" data-act="ver">Versão ${esc(tx('version'))}</span></div></footer>`;
function renderRecover(){
  const body = recStep === 1
    ? `<p class="mut">Digite seu e-mail. Enviaremos um código de 6 dígitos.</p><label for="fp-e">E-mail</label><input id="fp-e" type="email" autocomplete="email" value="${esc(fpEmail)}"><div class="row" style="margin-top:16px"><button class="btn primary" data-act="fpSend" style="width:100%">Enviar código</button></div>`
    : recStep === 2
    ? `<p class="mut">Enviamos um código para ${esc(fpEmail)}. Ele vale por 15 minutos.</p><label for="fp-c">Código de 6 dígitos</label><input id="fp-c" inputmode="numeric" maxlength="6" autocomplete="one-time-code"><div class="row" style="margin-top:16px"><button class="btn primary" data-act="fpVerify" style="width:100%">Confirmar código</button></div>`
    : `<p class="mut">Crie uma nova senha para a sua conta.</p><label for="fp-p">Nova senha</label><input id="fp-p" type="password" autocomplete="new-password" placeholder="Mínimo de 8 caracteres"><div class="row" style="margin-top:16px"><button class="btn primary" data-act="fpReset" style="width:100%">Salvar nova senha</button></div>`;
  const msg = recMsg ? `<p class="note" role="alert" style="color:var(--accent-2);margin-top:12px">${esc(recMsg)}</p>` : '';
  return `<div class="wrap"><div class="card"><div class="row" style="margin-bottom:6px"><button class="btn icon ghost" data-act="recBack" aria-label="Voltar para entrar">${ic('x')}</button><h1 class="sp" style="margin:0;font-size:24px">Recuperar senha</h1></div>${body}${msg}</div></div>${authFoot()}`;
}
const fpBase = () => (S.profile.syncUrl || SYNC_URL || '').replace(/\/$/, '');
async function fpPost(path, body){
  if (!fpBase()) throw new Error('Servidor não configurado.');
  const r = await fetch(fpBase() + '/auth/' + path, {method: 'POST', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify(body)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Algo deu errado. Tente novamente?');
  return j;
}
const TERMS_VER = '2026.11';   // mude este número para pedir novo aceite a todos
const termsAccepted = () => S.profile.termsVer === TERMS_VER;
function acceptTerms(){
  const ck = $('#terms-ck');
  if (ck && ck.checked){ S.profile = {...S.profile, termsVer: TERMS_VER, termsAt: now()}; save(); return true; }
  toast('Aceite os termos para continuar!');
  return false;
}
const inAcc = () => S.profile.mode === 'google' || S.profile.mode === 'site';
function adoptAccount(info){
  obShown = false;
  tab = 'spaces';
  if (info.isNew) localStorage.removeItem('pt-consent');
  if (!inAcc()) localStorage.setItem('estudo.guest', JSON.stringify(S));
  let base = null;
  if (!info.isNew){ try { base = JSON.parse(localStorage.getItem(accKey(info.email)) || 'null'); } catch (e) { base = null; } }
  S = base && base.profile ? {...base, prefs: S.prefs} : {...def(), prefs: S.prefs};
  S.profile = {...S.profile, nick: '', ...info, owner: info.email, updatedAt: now()};
  localStorage.setItem(accKey(info.email), JSON.stringify(S));
  notifStart();
}
async function siteAuth(path, body){
  const u = (S.profile.syncUrl || SYNC_URL || '').replace(/\/$/, '');
  if (!u) throw new Error('Servidor não configurado.');
  if (!navigator.onLine) throw new Error('Você está offline. Conecte-se para entrar!');
  const r = await fetch(u + '/auth/' + path, {method: 'POST', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify(body)});
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Não foi possível entrar. Tente novamente?');
  if (j.admin){ sessionStorage.setItem('pt-admin-token', j.token); openAdminPanel(j.token); return; }
  if (path === 'register') S = {...def(), prefs: S.prefs};
  adoptAccount({mode: 'site', isNew: !!j.isNew, idToken: j.token, email: j.email, name: j.name || '', photo: j.photo || '', syncUrl: u, ...(path === 'register' && body.ageRange ? {ageRange: body.ageRange} : {})});
  save(); transition(() => render(), {ms: 1500}); toast('Conta conectada!'); sync(true);
}
function siteRevoke(){
  const u = (S.profile.syncUrl || '').replace(/\/$/, '');
  if (u && S.profile.idToken) fetch(u + '/auth/logout', {method: 'POST', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify({token: S.profile.idToken})}).catch(() => {});
}
function pub(){ const c = JSON.parse(JSON.stringify(S)); delete c.profile.idToken; c.ws = pubWs(); SEC.filter(k => k !== 'weekHours').forEach(k => { c[k] = []; }); return c; }
function save(){ S.updatedAt = now(); localStorage.setItem(K, JSON.stringify(S)); if (inAcc()) localStorage.setItem(accKey(), JSON.stringify(S)); setStatus(); clearTimeout(sy); sy = setTimeout(() => sync(true), 3000); }
function toast(m){ const t = $('#toast'); t.textContent = m; t.classList.add('on'); setTimeout(() => t.classList.remove('on'), 2200); }
const sod = (t = now()) => { const d = new Date(t); d.setHours(0,0,0,0); return +d; };
const wk = () => sod() - ((new Date().getDay() + 6) % 7) * 864e5;
const mins = (from, subj, to = 1e15) => Math.round(live(S.sessions).filter(x => x.ts >= from && x.ts < to && (!subj || x.subj === subj)).reduce((a,x) => a + x.min, 0));
const fmt = m => m < 60 ? m + 'min' : Math.floor(m/60) + 'h' + String(m % 60).padStart(2,'0');
const streak = () => { let n = 0, d = sod(); if (!mins(d, 0, d + 864e5)) d -= 864e5; while (mins(d, 0, d + 864e5) > 0) { n++; d -= 864e5; } return n; };
const subj = id => live(S.subjects).find(s => s.id === id);
const alloc = s => { const l = live(S.subjects), t = l.reduce((a,x) => a + x.w, 0); return t ? Math.round(S.weekHours * 60 * s.w / t) : 0; };
let ac;
const SFX = {
  tick: [[880, .05, .07]],
  start: [[523, .12, .09], [784, .16, .09]],
  done: [[523, .14, .1], [659, .14, .1], [784, .24, .12]],
};
function sfx(n){
  if (S.prefs.sound === false || !SFX[n]) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    let t = ac.currentTime;
    SFX[n].forEach(([f, d, g]) => {
      const o = ac.createOscillator(), v = ac.createGain();
      o.type = 'sine'; o.frequency.value = f;
      v.gain.setValueAtTime(0.0001, t);
      v.gain.exponentialRampToValueAtTime(g, t + .01);
      v.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(v).connect(ac.destination);
      o.start(t); o.stop(t + d + .02);
      t += d * .8;
    });
  } catch (e) {}
}
const motionOff = () => S.prefs.reduce ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
const T = {mode:'pomo', phase:'focus', run:false, acc:0, t0:0, subj:'', ov:false};
try { Object.assign(T, JSON.parse(localStorage.getItem('pt-timer') || '{}')); } catch (e) {}
function saveT(){ try { localStorage.setItem('pt-timer', JSON.stringify({mode: T.mode, phase: T.phase, run: T.run, acc: T.acc, t0: T.t0, subj: T.subj, ov: T.ov})); } catch (e) {} }
const el = () => T.acc + (T.run ? now() - T.t0 : 0);
const target = () => T.mode === 'pomo' ? (T.phase === 'focus' ? S.prefs.pomo : S.prefs.brk) * 6e4 : T.mode === 'count' ? (S.prefs.cd || 25) * 6e4 : T.mode === 'brk' ? (S.prefs.brk || 5) * 6e4 : 0;
function fitFlip(){
  return; // tamanho fixo: o texto rola dentro do cartão em vez de mudar a fonte
  document.querySelectorAll('.flip-face').forEach(face => {
    const p = face.querySelector('.fit'); if (!p) return;
    const MAX_H = 420;
    face.style.alignSelf = 'start';          // mede a altura real do lado, não a da grade
    face.style.maxHeight = '';
    let size = 22; p.style.fontSize = size + 'px';
    while (face.offsetHeight < MAX_H && size < 30){ size++; p.style.fontSize = size + 'px'; if (face.offsetHeight > MAX_H){ size--; p.style.fontSize = size + 'px'; break; } }
    while (face.offsetHeight > MAX_H && size > 12){ size--; p.style.fontSize = size + 'px'; }
    face.style.alignSelf = '';
  });
}
const FLAME_ICON = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2s5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 1 2 2 3 3 3-1-2-1-4 0-6z"/></svg>';
function ofensivaKeys(){
  const set = new Set(), d = new Date(); d.setHours(0, 0, 0, 0);
  for (let i = 0; i < 366; i++){
    const dt = new Date(d); dt.setDate(d.getDate() - i);
    if (!isStudyDay(dt)) continue;
    const met = dayMins(dt) >= dailyGoal();
    if (i === 0){ if (met) set.add(wsKey(dt)); continue; }
    if (met) set.add(wsKey(dt)); else break;
  }
  return set;
}
let flameTimer = null;
function flamePop(msg){
  let el = $('#flame-pop');
  if (!el){ el = document.createElement('div'); el.id = 'flame-pop'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  el.innerHTML = `<span class="fl">${FLAME_ICON}</span><strong>${esc(msg)}</strong>`;
  requestAnimationFrame(() => el.classList.add('in'));
  clearTimeout(flameTimer);
  flameTimer = setTimeout(() => el.classList.remove('in'), 3800);
}
const FLAME_MILESTONES = [1, 7, 14, 30, 60, 100, 180, 365];
function flameCheck(){
  const o = ofensiva(), key = wsKey(new Date());
  if (!o.todayMet || !FLAME_MILESTONES.includes(o.n)) return;
  let last = {}; try { last = JSON.parse(localStorage.getItem('pt-flame-last') || '{}'); } catch (e) {}
  if (last.n === o.n && last.day === key) return;
  localStorage.setItem('pt-flame-last', JSON.stringify({n: o.n, day: key}));
  flamePop(`Você está a ${o.n} ${o.n === 1 ? 'dia' : 'dias'} de ofensiva!`);
}
function rec(m){ if (m < 1) return; doneCard = {min: Math.round(m)}; S.sessions.push({id:uid(), subj:T.subj||'', min:Math.round(m), ts:now(), mode:T.mode, updatedAt:now()}); save(); flameCheck(); }
function reset(){ T.run = false; T.acc = 0; T.ov = false; }
function clock(ms){ const s = Math.max(0, Math.ceil(ms/1e3)), h = Math.floor(s/3600); return (h ? h + ':' : '') + String(Math.floor(s%3600/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0'); }
function tick(){
  const tv = $('#tv'); if (!tv) return;
  const e = el(), tg = target();
  const canOver = !!tg && (T.mode === 'count' || (T.mode === 'pomo' && T.phase === 'focus'));
  if (tg && e >= tg && canOver){
    if (!T.ov){
      T.ov = true; saveT(); sfx('done');
      toast(T.mode === 'pomo' ? 'Foco concluído! Continue no tempo extra ou toque em Finalizar para registrar.' : 'Meta atingida! Continue no tempo extra ou toque em Finalizar para registrar.');
    }
    tv.classList.add('over');
    tv.textContent = '-' + clock(e - tg);
    $('#tb').style.width = '100%';
    $('#th').textContent = 'Tempo extra';
    return;
  }
  if (tg && e >= tg){
    if (T.mode === 'pomo'){ T.phase = 'focus'; toast('Pausa encerrada! Vamos voltar aos estudos?'); }
    else toast('Pausa concluída! Hora de voltar.');
    reset(); sfx('done'); render(); return;
  }
  tv.classList.remove('over');
  tv.textContent = clock(tg ? tg - e : e);
  $('#tb').style.width = (tg ? e/tg*100 : Math.min(100, e/36e5*100)) + '%';
  $('#th').textContent = !tg ? 'Pausa sugerida ao finalizar: ' + Math.max(1, Math.round(e/5/6e4)) + ' min' : (T.phase === 'break' || T.mode === 'brk' ? 'Pausa' : 'Foco');
}
setInterval(tick, 250);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
const TABS = [['dash','home','Hoje'],['plan','book','Ciclo'],['notes','note','Notas'],['cards','book-open','Cartões'],['stats','chart','Calendário']];
let sup = 'help';
const supBtn = (k, icon, label) => `<button data-act="support" data-s="${k}">${ic(icon)}<span>${label}</span></button>`;
const topHtml = () => {
  const authed = !!S.profile.mode, nm = S.profile.nick || S.profile.name || 'Conta';
  const av = S.profile.photo ? `<img src="${esc(S.profile.photo)}" alt="">` : ic('user');
  const back = '';   // o botão Voltar agora fica acima do conteúdo da tela (ver render)
  return `<button class="btn icon ghost" data-act="menu" aria-label="Abrir menu" aria-controls="drawer">${ic('menu')}</button>${back}
    <button class="brand-slot" data-act="wsHome" aria-label="Voltar ao Workspace"><span class="brand" role="img" aria-label="Logo Pin&amp;Try"></span></button><span class="brand-name">Pin&amp;Try</span><span class="sp"></span>
    ${authed ? `<button class="avatar" data-act="profile" aria-label="Conta de ${esc(nm)}">${av}</button>` : ''}`;
};
const tog = (act, icon, label, on) => `<button data-act="${act}" role="switch" aria-checked="${on ? 'true' : 'false'}">${ic(icon)}<span>${label}</span><span class="switch ${on ? 'on' : ''}" aria-hidden="true"></span></button>`;
const panelHtml = () => {
  const authed = !!S.profile.mode;
  const nm = S.profile.nick || S.profile.name || (authed ? 'Minha conta' : 'Guest');
  const mail = S.profile.email || (authed ? '' : 'Toque para editar seu nome');
  const av = S.profile.photo ? `<img src="${esc(S.profile.photo)}" alt="" style="width:46px;height:46px;border-radius:50%;object-fit:cover">` : `<span class="avatar">${ic('user')}</span>`;
  const item = (act, icon, label, extra = '') => `<button data-act="${act}">${ic(icon)}<span>${label}</span>${extra}</button>`;
  const nav = TABS.map(t => `<button data-act="tab" data-v="${t[0]}" class="${tab === t[0] ? 'on' : ''}">${ic(t[1])}<span>${t[2]}</span></button>`).join('');
  const espacos = authed ? item('wsHome', 'home', 'Workspace') : '';
  const conta = authed
    ? item('profile', 'user', 'Perfil e conta') + item('sync', 'sync', 'Sincronizar agora') + item('logout', 'logout', 'Sair da conta')
    : item('profile', 'user', 'Perfil e preferências');
  return `<button class="who" data-act="profile" aria-label="Editar perfil">${av}<div><strong>${esc(nm)}</strong><div class="mut">${esc(mail)}</div></div></button>
    <h3>Navegação</h3>${nav}
    ${`<h3>Produtos</h3><button data-act="prodPage">${ic('book-open')}<span>Produtos</span></button>`}
    <h3>Novidades</h3><button data-act="clPage">${ic('info')}<span>Changelog</span></button>
    <h3>Preferências</h3>${tog('theme', S.prefs.dark ? 'sun' : 'moon', 'Modo escuro', !!S.prefs.dark)}
    ${tog('reduce', 'sync', 'Reduzir animações', !!motionOff())}${tog('sound', 'play', 'Sons', S.prefs.sound !== false)}${tog('notif', 'info', 'Lembrete diário de estudo', S.prefs.notif !== false)}${item('cycleNotifHour', 'info', 'Horário do lembrete: ' + String(S.prefs.notifHour || 12).padStart(2, '0') + ':00')}${item('cookiesReset', 'info', 'Cookies de anúncios')}
    <h3>Suporte</h3>${supBtn('help', 'help', 'Ajuda')}${supBtn('about', 'info', 'Sobre o Pin&amp;Try')}${supBtn('legal', 'shield', 'Termos e privacidade')}${supBtn('tour', 'help', 'Tour do app')}
    <h3>Conta</h3>${espacos}${conta}`;
};
const TRANSITION_MS = 3000;
let trBusy = false;
let products = (() => { try { return JSON.parse(localStorage.getItem('pt-products') || '[]'); } catch (e) { return []; } })();
const TXT_DEF = {
  help: 'Em Hoje, você inicia o timer e vê o que tem para fazer. Em Ciclo, conta suas horas e escolhe os dias. Em Notas, escreve e revisa. Em Calendário, acompanha tudo.\nSeus dados ficam neste aparelho. Com uma conta, eles também são sincronizados.',
  about: 'Um jeito mais leve de organizar seus estudos.',
  privacy: 'Texto provisório. Substitua pela política de privacidade oficial antes de publicar.',
  terms: 'Texto provisório. Substitua pelos termos de uso oficiais antes de publicar.',
  contact: 'pintrystudy@gmail.com',
  version: '1.2.0 (build 4)',
  auth_tagline: 'Organize matérias, ciclos e revisões em um só lugar!',
  footer_tagline: 'Organize seus estudos com planejamento automático, timer e revisões espaçadas.',
  footer_hours: 'Atendimento 100% online'};
let TXT = (() => { try { return JSON.parse(localStorage.getItem('pt-texts') || '{}'); } catch (e) { return {}; } })();
const tx = k => TXT[k] || TXT_DEF[k] || '';
const mailFor = pl => tx(tx('map_' + pl) || 'contact') || tx('contact');
const txHtml = k => tx(k).split('\n').filter(Boolean).map(l => `<p class="mut">${esc(l)}</p>`).join('');
function applyTexts(){
  document.querySelectorAll('[data-txt]').forEach(el => { el.textContent = tx(el.dataset.txt); });
  VER = 'Pin&Try ' + tx('version');
  document.querySelectorAll('.foot-ver').forEach(el => { el.textContent = 'Versão ' + tx('version'); });
  document.querySelectorAll('a[data-mail]').forEach(a => { const e = mailFor(a.dataset.mail); a.href = 'mailto:' + e; a.textContent = e; });
}
async function fetchTexts(){
  const u = (S.profile.syncUrl || SYNC_URL || '').replace(/\/$/, '');
  if (!u || !navigator.onLine) return;
  try {
    const r = await fetch(u + '/config/texts');
    if (!r.ok) return;
    const j = await r.json();
    TXT = j.texts || {}; localStorage.setItem('pt-texts', JSON.stringify(TXT));
    applyTexts(); if (!trBusy) render();
  } catch (e) { /* segue com o cache */ }
}
function trackEv(id, kind, tabName = ''){
  const u = (S.profile.syncUrl || SYNC_URL || '').replace(/\/$/, '');
  if (!u || !navigator.onLine || !id) return;
  fetch(u + '/events', {method: 'POST', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify({id, kind, tab: tabName})}).catch(() => {});
}
function viewOnce(id, tabName){
  const k = 'v:' + id + ':' + tabName;
  if (sessionStorage.getItem(k)) return;
  sessionStorage.setItem(k, '1'); trackEv(id, 'view', tabName);
}
function printHtml(html){
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  f.contentDocument.open(); f.contentDocument.write(html); f.contentDocument.close();
  setTimeout(() => {
    try { f.contentWindow.focus(); f.contentWindow.print(); }
    catch (e) { toast('Não foi possível abrir a impressão neste aparelho. Tente pelo navegador.'); }
    setTimeout(() => f.remove(), 4000);
  }, 400);
}
function reportHtml(title, body){
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title}</title><style>
    body{font-family:Arial,Helvetica,sans-serif;color:#2A2629;padding:24px;max-width:760px;margin:auto}
    h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:22px 0 8px}
    table{width:100%;border-collapse:collapse;font-size:13px}td,th{border-bottom:1px solid #ddd;padding:6px;text-align:left}
    .k{font-size:18px;font-weight:700;margin:6px 0}.muted{color:#6F6353;font-size:12px}
    .bar{height:12px;background:#36707F;border-radius:6px}.pg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}
</style></head><body>${body}</body></html>`;
}
function statsPdf(){
  const subs = live(S.subjects).map(x => ({name: x.name, min: mins(0, x.id)}));
  const max = Math.max(1, ...subs.map(x => x.min));
  const rows = subs.map(x => `<tr><td>${esc(x.name)}</td><td>${fmt(x.min)}</td><td style="width:50%"><div class="bar" style="width:${Math.round(x.min / max * 100)}%"></div></td></tr>`).join('');
  const days = [];
  for (let i = 6; i >= 0; i--){ const st = sod() - i * 864e5; days.push({d: new Date(st).toLocaleDateString('pt-BR', {weekday: 'short', day: 'numeric'}), m: mins(st, 0, st + 864e5)}); }
  const dmax = Math.max(1, ...days.map(x => x.m));
  const week = days.map(x => `<div style="display:inline-block;width:12%;margin:0 0.5% ;vertical-align:bottom;text-align:center"><div style="background:#36707F;height:${Math.round(x.m / dmax * 120)}px;border-radius:6px 6px 0 0"></div><div style="font-size:11px">${esc(x.d)}</div><div style="font-size:11px">${fmt(x.m)}</div></div>`).join('');
  const total = live(S.sessions).reduce((a, x) => a + (Number(x.min) || 0), 0);
  const o = ofensiva();
  printHtml(reportHtml('Relatório de estudos', `<h1>Relatório de estudos</h1><p class="muted">Pin&amp;Try · gerado em ${new Date().toLocaleDateString('pt-BR')}</p>
    <p class="k">${fmt(total)} estudados no total</p><p class="k">Ofensiva: ${o.n} ${o.n === 1 ? 'dia' : 'dias'} seguidos</p>
    <h2>Últimos 7 dias</h2><div style="height:160px;border-bottom:1px solid #ccc;white-space:nowrap">${week}</div>
    <h2>Por matéria</h2><table><tr><th>Matéria</th><th>Tempo</th><th></th></tr>${rows || '<tr><td colspan="3">Sem registros ainda.</td></tr>'}</table>`));
}
let askRes = null;
function askConfirm(title, msg){
  return new Promise(res => {
    askRes = res;
    modal(`<h2>${esc(title)}</h2><p class="mut">${esc(msg)}</p><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn ghost" data-act="askNo">Cancelar</button><button class="btn danger" data-act="askYes">Confirmar</button></div>`);
  });
}
let prodKind = 'todos';
let adGlobal = Number(localStorage.getItem('pt-ad-chance') ?? 0);
let adNoAdSec = Number(localStorage.getItem('pt-ad-noad') ?? 60);   // sem cache, não mostra anúncio até o servidor informar a chance
let bannerSt = {count: 0, lastId: ''};
let adRoll = [];   // anúncios sorteados nesta abertura do site (banner)
let adSt = (() => { try { const o = JSON.parse(sessionStorage.getItem('pt-ad-st') || 'null') || {}; return {wasNoAd: !!o.wasNoAd, noAdUntil: Number(o.noAdUntil) || 0, lastId: o.lastId || '', recent: Array.isArray(o.recent) ? o.recent : []}; } catch (e) { return {wasNoAd: false, noAdUntil: 0, lastId: '', recent: []}; } })();
const saveAdSt = () => sessionStorage.setItem('pt-ad-st', JSON.stringify(adSt));
function pickAd(){
  const pool = products.filter(p => p.show_in_transition !== false && p.active !== false);
  if (!pool.length) return null;
  if (!(Math.random() * 100 < adGlobal)){ saveAdSt(); return null; }   // esta troca de tela não mostra anúncio
  const cand = pool.filter(p => Math.random() * 100 < (p.chance ?? 100));
  if (!cand.length){ saveAdSt(); return null; }
  let pick = cand.filter(p => p.id !== adSt.lastId);                   // não repete o último, se houver outra opção
  if (!pick.length) pick = cand;
  const fresh = pick.filter(p => !adSt.recent.includes(p.id));          // só repete quando o grupo se esgota
  if (fresh.length) pick = fresh;
  const p = pick[Math.floor(Math.random() * pick.length)];
  adSt.lastId = p.id;
  const win = Math.max(0, pool.length - 1);
  adSt.recent = win ? [...adSt.recent.filter(x => x !== p.id), p.id].slice(-win) : [];
  saveAdSt(); return p;
}
bannerRoll();
const adBlob = {};
const adSrc = u => (u && adBlob[u]) || u || '';
async function loadAdAssets(list){
  if (!('caches' in window)) return;
  let c; try { c = await caches.open('pt-ads-v1'); } catch (e) { return; }
  const urls = [...new Set(list.flatMap(p => [p.banner_url, p.icon_url]).filter(u => u && /^https?:/.test(u)))];
  let changed = false;
  for (const u of urls){
    if (adBlob[u]) continue;
    try {
      let res = await c.match(u);
      if (!res && navigator.onLine){ const net = await fetch(u, {mode: 'cors'}); if (net.ok){ await c.put(u, net.clone()); res = net; } }
      if (res){ adBlob[u] = URL.createObjectURL(await res.blob()); changed = true; }
    } catch (e) { /* sem permissão de download desse endereço: fica só online */ }
  }
  if (changed && !trBusy) refreshAdsView();
}
let bannerTimer = null;
let bannerHideTimer = null;
const bannerShowSec = p => Number(pLayout(p, 'banner_layout').show_s) || 0;
function hideBanner(){
  const el = document.querySelector('#view .home-banner');
  adRoll = [];
  if (!el){ return; }
  el.classList.add('out');
  setTimeout(() => { if (!trBusy) refreshAdsView(); }, 300);
}
function armBannerHide(){
  clearTimeout(bannerHideTimer); bannerHideTimer = null;
  if (!adRoll.length) return;
  const sec = bannerShowSec(adRoll[0]), interval = Math.max(5, Number(adNoAdSec) || 60);
  if (sec > 0 && sec < interval) bannerHideTimer = setTimeout(hideBanner, sec * 1000);
}
function scheduleBanner(){
  clearInterval(bannerTimer);
  const sec = Math.max(5, Number(adNoAdSec) || 60);
  bannerTimer = setInterval(() => {
    if (document.hidden || trBusy) return;
    clearTimeout(bannerHideTimer);
    const before = adRoll.map(p => p.id).join();
    bannerRoll();
    if (adRoll.map(p => p.id).join() !== before) refreshAdsView();
    armBannerHide();
  }, sec * 1000);
  armBannerHide();
}
function bannerRoll(){
  const pool = products.filter(p => p.show_in_banner && p.show_page !== false && p.banner_url);
  if (!pool.length){ adRoll = []; return; }
  const forced = bannerSt.count >= 5;
  const show = !forced && Math.random() * 100 < adGlobal;
  if (!show){
    adRoll = [];
    if (forced || bannerSt.count >= 2) bannerSt.count = 0;          // intervalo sem anúncio
    return;
  }
  const cand = pool.filter(p => Math.random() * 100 < (p.chance ?? 100));
  if (!cand.length){ adRoll = []; return; }
  let pick = pool.length >= 3 ? cand.filter(p => p.id !== bannerSt.lastId) : cand;
  if (!pick.length) pick = cand;
  const chosen = pick[Math.floor(Math.random() * pick.length)];
  bannerSt.count += 1; bannerSt.lastId = chosen.id;
  adRoll = [chosen];
}
let adHash = '';
function refreshAdsView(){
  const v = $('#view'); if (!v) return;
  const old = v.querySelector('.home-banner');
  const html = bannerHtml(tab);
  if (old){ if (html) old.outerHTML = html; else old.remove(); }
  else if (html) v.insertAdjacentHTML('afterbegin', html);
  if (tab === 'products' && $('#pgrid')) $('#pgrid').innerHTML = gridHtml();
}
async function fetchProducts(){
  const u = (S.profile.syncUrl || SYNC_URL || '').replace(/\/$/, '');
  if (!u || !navigator.onLine) return;
  try {
    const r = await fetch(u + '/products');
    if (!r.ok) return;
    const j = await r.json();
    if (!Array.isArray(j.products)) return;
    const hash = JSON.stringify([j.products, j.ad_chance, j.no_ad_seconds]);
    if (hash === adHash) return;                       // nada mudou no admin
    adHash = hash;
    products = j.products; localStorage.setItem('pt-products', JSON.stringify(products));
    adGlobal = Number(j.ad_chance ?? 0); localStorage.setItem('pt-ad-chance', String(adGlobal));
    adNoAdSec = Number(j.no_ad_seconds ?? 60); localStorage.setItem('pt-ad-noad', String(adNoAdSec));
    bannerRoll();
    if (!trBusy) refreshAdsView();
    scheduleBanner(); loadAdAssets(products);
  } catch (e) { /* sem rede: segue com o cache */ }
}
let changelog = (() => { try { return JSON.parse(localStorage.getItem('pt-changelog') || '[]'); } catch (e) { return []; } })();
async function fetchChangelog(){
  const u = (S.profile.syncUrl || SYNC_URL || '').replace(/\/$/, '');
  if (!u || !navigator.onLine) return;
  try {
    const r = await fetch(u + '/changelog');
    if (!r.ok) return;
    const j = await r.json();
    if (Array.isArray(j.entries)) { changelog = j.entries; localStorage.setItem('pt-changelog', JSON.stringify(changelog)); if (!trBusy) render(); }
  } catch (e) { /* segue com o cache */ }
}
const pLayout = (p, k) => { try { return JSON.parse((p && p[k]) || '{}') || {}; } catch (e) { return {}; } };
function pillCss(l){
  const x = l.x || 'center', y = l.y || 'bottom', w = (l.w ? `width:min(${l.w}px, calc(100% - 32px));` : '') + (l.h ? `height:${l.h}px;` : '');
  const h = x === 'left' ? 'left:16px;right:auto;' : x === 'right' ? 'right:16px;left:auto;' : 'left:50%;right:auto;';
  const v = y === 'top' ? 'top:max(28px,env(safe-area-inset-top));bottom:auto;' : y === 'middle' ? 'top:50%;bottom:auto;' : 'bottom:max(28px,env(safe-area-inset-bottom));top:auto;';
  const t = [x === 'center' ? 'translateX(-50%)' : '', y === 'middle' ? 'translateY(-50%)' : ''].filter(Boolean).join(' ');
  return `${w}max-width:calc(100% - 32px);${h}${v}transform:${t || 'none'};`;
}
function fitEllipsis(el){
  const full = el.dataset.full || (el.dataset.full = el.textContent);
  const fits = () => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1;
  el.textContent = full;
  if (fits()) return;
  let lo = 0, hi = full.length;
  while (lo < hi){ const mid = (lo + hi + 1) >> 1; el.textContent = full.slice(0, mid).trimEnd() + '...'; if (fits()) lo = mid; else hi = mid - 1; }
  el.textContent = full.slice(0, lo).trimEnd() + '...';
}
function addProductPill(o){
  const p = pickAd();
  if (!p) return;
  const a = document.createElement('a');
  a.className = 'trans-pill'; a.href = p.url;
  a.style.cssText = pillCss(pLayout(p, 'pill_layout'));
  if (p.open_mode !== 'same_tab'){ a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  const pl = pLayout(p, 'pill_layout');
  const pDesc = pl.desc && p.description ? `<span class="tp-desc" data-fit>${esc(p.description)}</span>` : '';
  const imgOnly = pl.mode === 'imagem' && !!(p.banner_url || p.icon_url);
  if (imgOnly){ a.classList.add('img-only'); a.innerHTML = `<img src="${esc(adSrc(p.banner_url || p.icon_url))}" alt="${esc(p.title)}" style="display:block;width:100%;height:${pl.h ? '100%' : 'auto'};object-fit:cover">${p.has_badge ? `<span class="pill-badge">${esc(p.badge)}</span>` : ''}`; }
  else a.innerHTML = `<div class="tp-top">${p.icon_url ? `<img src="${esc(adSrc(p.icon_url))}" alt="">` : ''}<div class="tp-head"><small>${esc(p.badge || 'Conheça também')}</small><strong data-fit>${esc(p.title)}</strong></div></div>${pDesc}<span class="tp-tag" data-fit>${esc(p.tagline)}</span>`;
  a.addEventListener('click', () => trackEv(p.id, 'click', 'transicao'));
  a.insertAdjacentHTML('beforeend', '<span class="ad-tag">anúncio</span>');
  viewOnce(p.id, 'transicao');
  o.appendChild(a);
  const fits = [...a.querySelectorAll('[data-fit]')];
  if (fits.length){ requestAnimationFrame(() => fits.forEach(fitEllipsis)); if (window.ResizeObserver){ const ro = new ResizeObserver(() => requestAnimationFrame(() => fits.forEach(fitEllipsis))); ro.observe(a); setTimeout(() => ro.disconnect(), 4000); } }
}
// Indicador da aba atual: uma faixa só que desliza suavemente até a aba escolhida
let navPos = null;
function placeNavInd(){
  const nav = $('#nav'), on = nav && nav.querySelector('button.on'); if (!on) return;
  let ind = nav.querySelector('.nav-ind');
  if (!ind){ ind = document.createElement('span'); ind.className = 'nav-ind'; ind.setAttribute('aria-hidden', 'true'); nav.prepend(ind); }
  const col = getComputedStyle(nav).flexDirection === 'column';
  const pos = {x: on.offsetLeft, y: on.offsetTop, w: on.offsetWidth, h: on.offsetHeight};
  const apply = (p, anim) => { ind.style.transition = anim ? '' : 'none'; ind.style.transform = `translate(${p.x}px,${p.y}px)`; ind.style.width = p.w + 'px'; ind.style.height = p.h + 'px'; };
  if (navPos && navPos.col === col){ apply(navPos, false); void ind.offsetWidth; apply(pos, true); }   // parte da posição anterior
  else apply(pos, false);
  navPos = {...pos, col};
}
window.addEventListener('resize', placeNavInd);
function transition(fn, opts = {}){
  if (trBusy) return fn();
  trBusy = true;
  const ms = opts.ms ?? TRANSITION_MS;
  const cover = 600;                              // tempo da entrada: a tela só é trocada depois que está coberta
  const o = document.createElement('div');
  o.className = 'trans'; o.setAttribute('role', 'status'); o.setAttribute('aria-label', 'Carregando');
  o.innerHTML = `<span class="brand trans-logo" role="img" aria-label="Pin&amp;Try"></span><div class="trans-bar"><i style="--dur:${Math.max(300, ms - cover)}ms"></i></div>`;
  document.body.appendChild(o);
  addProductPill(o);
  setTimeout(() => fn(), cover);                  // troca o conteúdo por baixo da cobertura
  setTimeout(() => {
    o.classList.add('out');
    setTimeout(() => { o.remove(); trBusy = false; if (opts.ad && typeof adAfter === 'function' && !S.prefs.adLess && Math.random() < 0.3) adAfter(); }, 600);
  }, ms);
}
function fromPanel(t, go){ (t && t.closest && t.closest('#panel')) ? transition(go) : go(); }
const ADSENSE_CLIENT = '';   // ex.: 'ca-pub-1234567890123456'
const ADSENSE_SLOT = '';     // ID do bloco de anúncio criado no painel do AdSense
const AD_PLACEHOLDER = true;   // espaço visível para ajustar o layout. Troque para false antes de publicar.
const adHtml = () => ADSENSE_CLIENT && ADSENSE_SLOT
  ? `<aside class="ad-slot" aria-label="Publicidade"><span class="ad-label">Publicidade</span><ins class="adsbygoogle" style="display:block" data-ad-client="${ADSENSE_CLIENT}" data-ad-slot="${ADSENSE_SLOT}" data-ad-format="auto" data-full-width-responsive="true"></ins></aside>`
  : (AD_PLACEHOLDER ? `<aside class="ad-slot ad-ph" aria-label="Espaço de publicidade"><span class="ad-label">Publicidade</span><div class="ad-box">Espaço para anúncio · 320 × 100</div></aside>` : '');
function loadAds(){
  if (!ADSENSE_CLIENT || !document.querySelector('ins.adsbygoogle') || !consentChoice()) return;
  window.adsbygoogle = window.adsbygoogle || [];
  if (consentChoice() === 'essential') window.adsbygoogle.requestNonPersonalizedAds = 1;
  if (!document.getElementById('adsense-js')){
    const sc = document.createElement('script');
    sc.id = 'adsense-js'; sc.async = true; sc.crossOrigin = 'anonymous';
    sc.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + ADSENSE_CLIENT;
    document.head.appendChild(sc);
  }
  try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) {}
}
const rid = () => Math.random().toString(36).slice(2, 10);
const examsCard = () => {
  const ex = live(S.exams).slice().sort((a, b) => a.date.localeCompare(b.date));
  const rows = ex.map(e => {
    const d = Math.round((new Date(e.date + 'T00:00').getTime() - sod()) / 864e5), s = subj(e.subj);
    const when = d < 0 ? 'passou' : d === 0 ? 'hoje' : d === 1 ? 'amanhã' : `em ${d} dias`;
    return `<div class="row" style="margin:8px 0"><span class="dot" style="background:${s ? s.c : 'var(--muted)'}"></span><span class="sp"><strong>${esc(e.title)}</strong> <span class="mut">· ${s ? esc(s.name) : 'Geral'}</span></span><span class="chip">${when}</span><button class="btn icon ghost" data-act="delExam" data-id="${e.id}" aria-label="Remover">${ic('trash')}</button></div>`;
  }).join('');
  return foldCard('exams', 'Provas e prazos', `${rows || '<p class="mut">Nenhum prazo cadastrado ainda. Que tal adicionar o primeiro?</p>'}
    <div class="form-grid" style="margin-top:14px"><label class="fg">Matéria<select id="ex-s">${subOpts('', 'Geral')}</select></label><label class="fg">Nome da prova ou entrega<input id="ex-t" placeholder="Ex.: Prova 1"></label><label class="fg">Data<input id="ex-d" type="date"></label><div class="fg fg-btn"><button class="btn primary" data-act="addExam">Adicionar prazo</button></div></div>`);
};
let rv = null, flipped = false;               // fila da revisão atual e se a resposta está visível
const dueCards = () => live(S.cards).filter(c => c.due <= now());
let cdOpen = false, cdEdit = null;
function vCards(){
  if (rv){
    const c = S.cards.find(x => x.id === rv[0]);
    if (!c || !rv.length){ rv = null; return vCards(); }
    return `<div class="row"><button class="btn icon ghost" data-act="endReview" aria-label="Sair da revisão">${ic('x')}</button><h1 class="sp" style="margin:0">Revisão</h1><span class="mut">${rv.length} restantes</span></div>
      <div class="flip-card" data-act="flipToggle" role="button" tabindex="0" aria-label="Virar cartão" style="margin-top:14px;cursor:pointer">
        <div class="flip-inner ${flipped ? 'on' : ''}">
          <div class="flip-face flip-front">
            <p class="fit" style="margin:0">${esc(c.front)}</p>
          </div>
          <div class="flip-face flip-back">
            <span class="flip-pill">Resposta</span>
            <p class="fit" style="margin:0 0 6px">${esc(c.back)}</p>
            <div class="row" style="justify-content:center"><button class="btn danger" data-act="grade" data-q="1">Errei</button><button class="btn primary" data-act="grade" data-q="2">Acertei</button></div>
          </div>
        </div>
      </div>`;
  }
  const due = dueCards().length, all = live(S.cards);
  const cardHtml = c => {
    const d = Math.max(1, Math.ceil((c.due - now()) / 864e5)), s = subj(c.subj);
    return `<div class="card-item"><span class="dot" style="background:${s ? s.c : 'var(--muted)'}"></span><div class="card-body"><span class="card-q">${esc(c.front)}</span><div class="card-acts"><button class="chip" data-act="reviewOne" data-id="${c.id}">${c.due <= now() ? 'revisar' : 'revisar agora · em ' + d + ' d'}</button><button class="chip" data-act="editCard" data-id="${c.id}">editar</button><button class="btn icon ghost" data-act="delCard" data-id="${c.id}" aria-label="Remover">${ic('trash')}</button></div></div></div>`;
  };
  const gkey = c => c.subj || 'geral';
  const order = [...live(S.subjects).map(x => x.id), 'geral'];
  const gmap = new Map();
  all.forEach(c => { const k = gkey(c); if (!gmap.has(k)) gmap.set(k, []); gmap.get(k).push(c); });
  const gname = k => { if (k === 'geral') return 'Geral'; const x = subj(k); return x ? x.name : 'Geral'; };
  const gcolor = k => { if (k === 'geral') return 'var(--muted)'; const x = subj(k); return x ? x.c : 'var(--muted)'; };
  const groupsHtml = order.filter(k => gmap.has(k)).map(k => `<div class="card-group" id="sub-${k}"><h3 class="grp-h"><span class="dot" style="background:${gcolor(k)}"></span>${esc(gname(k))} <span class="mut">· ${gmap.get(k).length}</span></h3>${gmap.get(k).map(cardHtml).join('')}</div>`).join('');
  const list = groupsHtml;
  return `<h1>Cartões</h1>
    <div class="card row"><div class="sp"><strong>${due} para revisar hoje</strong><div class="mut">Acertos aumentam o intervalo; erros voltam para amanhã.</div></div><button class="btn primary" data-act="review" ${all.length ? '' : 'disabled'}>${due ? 'Revisar' : 'Revisar novamente'}</button></div>
    <div class="card"><div class="row"><h2 class="sp" style="margin:0">${cdEdit ? 'Editar cartão' : 'Novo cartão'}</h2><button class="btn small" data-act="cardToggle">${cdOpen ? 'Fechar' : '+ Criar'}</button></div>${cdOpen ? `
      <select id="cd-s" aria-label="Matéria">${subOpts(cdEdit ? (S.cards.find(x => x.id === cdEdit) || {}).subj : '', 'Geral')}</select>
      <label for="cd-f">Pergunta</label><textarea id="cd-f" rows="2" maxlength="600">${esc(cdEdit ? ((S.cards.find(x => x.id === cdEdit) || {}).front || '') : '')}</textarea>
      <label for="cd-b">Resposta</label><textarea id="cd-b" rows="2" maxlength="1200">${esc(cdEdit ? ((S.cards.find(x => x.id === cdEdit) || {}).back || '') : '')}</textarea>
      <div class="row" style="margin-top:12px">${cdEdit ? `<button class="btn primary" data-act="saveCard" data-id="${cdEdit}">Salvar alterações</button><button class="btn ghost" data-act="cancelCard">Cancelar</button>` : '<button class="btn primary" data-act="addCard">Adicionar cartão</button>'}</div>` : ''}</div>
    <div class="card"><div class="row"><h2 class="sp" style="margin:0">Seus cartões</h2>${all.length ? '<button class="btn small" data-act="subjMenu">Matérias</button>' : ''}</div>${list || '<p class="mut">Nenhum cartão ainda. Crie o primeiro acima!</p>'}</div>`;
}
let obShown = false;   // o onboarding aparece uma vez por sessão de conta nova
const ETAPAS = ['Ensino fundamental', 'Ensino médio', 'Cursinho ou ENEM', 'Graduação', 'Pós-graduação', 'Concurso ou certificação', 'Outro'];
let obSaved = (() => { try { return JSON.parse(localStorage.getItem('pt-ob') || 'null'); } catch (e) { return null; } })();
let obStep = obSaved && obSaved.obStep !== undefined && obSaved.obStep < 5 ? obSaved.obStep : 1;
let obData = obSaved && obSaved.obData ? obSaved.obData : { e: '', g: '', a: '', s: '', h: 10 };
const GENEROS = ['Mulher', 'Homem', 'Pessoa não-binária', 'Outro', 'Prefiro não informar'];
const FAIXAS = ['Até 17 anos', '18 a 24 anos', '25 a 34 anos', '35 a 44 anos', '45 a 59 anos', '60 anos ou mais', 'Prefiro não informar'];
const OB_MSGS = ['Estamos configurando a melhor experiência para você…', 'Organizando suas matérias…', 'Preparando seu ciclo de estudos…'];
function readOb(){
  const g = (id, k) => { const el = $('#' + id); if (el) obData[k] = el.value; };
  g('ob-e', 'e'); g('ob-g', 'g'); g('ob-a', 'a'); g('ob-s', 's'); g('ob-h', 'h');
}
function vOnboard(){
  localStorage.setItem('pt-ob', JSON.stringify({obStep, obData}));
  if (!obData.a && S.profile.ageRange) obData.a = S.profile.ageRange;
  if (obStep === 0) return `<div class="card ob-card"><h1>Qual é a sua faixa etária?</h1><p class="mut">Ela é obrigatória para continuar. O resto da configuração você pode pular.</p><label for="ob-a0">Faixa etária (obrigatória)</label><select id="ob-a0"><option value="" disabled ${obData.a ? '' : 'selected'}>Selecione</option>${FAIXAS.map(f => `<option ${obData.a === f ? 'selected' : ''}>${f}</option>`).join('')}</select><div class="row" style="margin-top:18px;justify-content:flex-end"><button class="btn primary" data-act="obAgeOnly">Continuar</button></div></div>`;
  if (obStep === 5) return `<div class="card ob-load"><div class="ob-spin"></div><h1 style="font-size:22px">Estamos configurando a melhor experiência para você</h1><p class="mut" id="ob-msg">${OB_MSGS[0]}</p><div class="trans-bar" style="margin:18px auto 0"><i></i></div></div>`;
  const dots = `<div class="ob-dots">${[1, 2, 3, 4].map(i => `<i class="${i <= obStep ? 'on' : ''}"></i>`).join('')}</div>`;
  const steps = {
    1: `<h1>Em que etapa você está?</h1><p class="mut">Assim sugerimos um ritmo parecido com o seu.</p><label for="ob-e">Etapa</label><select id="ob-e">${ETAPAS.map(e => `<option ${obData.e === e ? 'selected' : ''}>${e}</option>`).join('')}</select>`,
    2: `<h1>Um pouco sobre você</h1><p class="mut">A faixa etária é obrigatória. O gênero é opcional e pode ser mudado depois no perfil.</p><label for="ob-g">Gênero</label><select id="ob-g">${GENEROS.map(g => `<option ${(obData.g || 'Prefiro não informar') === g ? 'selected' : ''}>${g}</option>`).join('')}</select><label for="ob-a">Faixa etária (obrigatória)</label><select id="ob-a"><option value="" disabled ${obData.a ? '' : 'selected'}>Selecione</option>${FAIXAS.map(f => `<option ${obData.a === f ? 'selected' : ''}>${f}</option>`).join('')}</select>`,
    3: `<h1>O que você quer estudar?</h1><p class="mut">Separe por vírgula. Pode ser só uma matéria.</p><label for="ob-s">Matérias</label><textarea id="ob-s" rows="3">${esc(obData.s)}</textarea>`,
    4: `<h1>Quantas horas por semana?</h1><p class="mut">Pode ajustar depois no Ciclo.</p><label for="ob-h">Horas</label><select id="ob-h">${Array.from({ length: 60 }, (_, i) => i + 1).map(h => `<option value="${h}" ${h === Math.round(obData.h || 10) ? 'selected' : ''}>${h} h</option>`).join('')}</select>`
  }[obStep];
  const act = obStep === 4 ? '<button class="btn primary" data-act="obFinish">Concluir</button>' : '<button class="btn primary" data-act="obNext">Continuar</button>';
  const back = obStep > 1 ? '<button class="btn ghost" data-act="obBack">Voltar</button>' : '<button class="btn ghost" data-act="obSkip">Pular por agora</button>';
  return `<div class="card ob-card">${dots}${steps}<div class="row" style="margin-top:18px;justify-content:space-between">${back}${act}</div></div>`;
}
function applyOb(){
  const names = String(obData.s || '').split(/[,\n]/).map(x => x.trim()).filter(Boolean).slice(0, 20);
  S.profile = {...S.profile, course: obData.e, gender: obData.g, ageRange: obData.a, onboarded: true, updatedAt: now()};
  S.weekHours = +obData.h || 10;
  names.forEach((n, i) => {
    if (!live(S.subjects).some(x => x.name.toLowerCase() === n.toLowerCase()))
      S.subjects.push({id: rid(), name: n.slice(0, 40), w: 3, c: COLORS[i % COLORS.length], updatedAt: now(), del: false});
  });
  save(); obStep = 1; localStorage.removeItem('pt-ob');
  transition(() => { tab = 'dash'; render(); }, {ms: 1500});
  setTimeout(tourOffer, 1800);
}
const CONSENT_KEY = 'pt-consent';           // 'all' | 'essential' | ausente (ainda não escolheu)
const consentChoice = () => localStorage.getItem(CONSENT_KEY);
const consentHtml = () => consentChoice() ? '' : `<div class="consent-wrap"><div class="consent" role="dialog" aria-modal="true" aria-label="Cookies de anúncios">
  <p><strong>Cookies de anúncios</strong><br>Usamos cookies para medir e mostrar anúncios. Você escolhe se quer anúncios personalizados.</p>
  <div class="row" style="justify-content:flex-end"><button class="btn ghost" data-act="consentSet" data-v="essential">Só essenciais</button><button class="btn primary" data-act="consentSet" data-v="all">Aceitar</button></div></div></div>`;
let prodId = null;   // produto aberto na página própria
function vProductPage(){
  const p = products.find(x => x.id === prodId);
  const head = `<div class="row"><button class="btn icon ghost" data-act="tab" data-v="products" aria-label="Voltar aos produtos">${ic('x')}</button><span class="mut">Produtos</span></div>`;
  if (!p) return `${head}<div class="card" style="margin-top:14px"><p class="mut">Este produto não está mais disponível.</p></div>`;
  const gal = String(p.gallery || '').split('\n').filter(Boolean);
  const feats = String(p.features || '').split('\n').map(x => x.trim()).filter(Boolean);
  const same = p.open_mode === 'same_tab';
  return `${head}<div class="pp" style="margin-top:14px">
    ${gal.length ? `<div class="pp-gal">${gal.map(g => `<img src="${esc(g)}" alt="">`).join('')}</div>` : (p.banner_url ? `<img class="pp-cover" src="${esc(adSrc(p.banner_url))}" alt="">` : '')}
    <div class="card pp-main">
      ${p.badge ? `<span class="cl-tag">${esc(p.badge)}</span>` : ''}
      <h1 class="pp-title">${esc(p.title)}</h1>
      <p class="mut" style="margin:0 0 4px">${esc(p.tagline)}</p>
      ${p.price ? `<div class="pp-price">${esc(p.price)}</div>` : ''}
      <a class="btn primary pp-cta" href="${esc(p.url)}" ${same ? '' : 'target="_blank" rel="noopener noreferrer"'}>${esc(p.cta_text || 'Abrir')}</a>
    </div>
    ${feats.length ? `<div class="card"><h2>Destaques</h2><ul class="cl-list">${feats.map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
    ${p.description ? `<div class="card"><h2>Sobre</h2><p>${esc(p.description)}</p></div>` : ''}
    ${p.page_body ? `<div class="card"><h2>Detalhes</h2>${clBody(p.page_body)}</div>` : ''}
  </div>`;
}
function bannerHtml(tabKey){
  const list = adRoll.filter(p => p.show_in_banner && p.show_page !== false && (pLayout(p, 'banner_layout').tabs || ['dash']).includes(tabKey));
  if (!list.length) return '';
  const p = list[0];
  if (!p.banner_url) return '';                            // banner é só imagem: sem texto nem link visível
  const l = pLayout(p, 'banner_layout');
  const maxW = Math.max(120, window.innerWidth - 32);
  const w = Math.min(Number(l.w) || maxW, maxW);
  const hStyle = Number(l.h) ? Math.min(Number(l.h), 600) + 'px' : 'auto';
  const x = l.x || 'center';
  const box = `width:${w}px;max-width:100%;margin-left:${x === 'right' ? 'auto' : x === 'left' ? '0' : 'auto'};margin-right:${x === 'left' ? 'auto' : x === 'right' ? '0' : 'auto'};`;
  return `<button class="home-banner" style="${box}" data-act="prodOpen" data-id="${esc(p.id)}" aria-label="${esc(p.title)}"><span class="ad-tag">anúncio</span><img src="${esc(adSrc(p.banner_url))}" alt="" style="display:block;width:100%;height:${hStyle};object-fit:cover;border-radius:16px"></button>`;
}
async function openAdminPanel(token){
  const u = (SYNC_URL || '').replace(/\/$/, '');
  let html = '';
  try {
    const r = await fetch(u + '/admin/panel', {headers: {'Authorization': 'Bearer ' + token}});
    if (!r.ok) return toast('Não foi possível abrir o painel.');
    html = await r.text();
  } catch (e) { return toast('Sem conexão com o servidor.'); }
  const w = document.createElement('div');
  w.id = 'adminwrap';
  w.style.cssText = 'position:fixed;inset:0;z-index:60;background:var(--bg);display:flex;flex-direction:column';
  w.innerHTML = '<div style="display:flex;justify-content:flex-end;align-items:center;padding:8px 12px;background:var(--surface);border-bottom:2px solid var(--line)"><button id="adminclose" style="border:0;border-radius:999px;padding:8px 16px;background:var(--accent);color:var(--on-accent);font-weight:700;cursor:pointer">Fechar</button></div><iframe title="Painel" style="border:0;width:100%;flex:1;min-height:0"></iframe>';
  document.body.appendChild(w);
  w.querySelector('iframe').srcdoc = html;
  w.querySelector('#adminclose').onclick = () => { w.remove(); sessionStorage.removeItem('pt-admin-token'); };
}
function closeDrawer(){
  const d = $('#drawer'); if (!d || !d.classList.contains('on') || d.classList.contains('closing')) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches){ d.classList.remove('on'); return; }
  d.classList.add('closing');
  setTimeout(() => { d.classList.remove('on', 'closing'); }, 500);
}
const accKey = em => 'estudo.acc.' + String(em || S.profile.owner || S.profile.email || '').toLowerCase();
let deferredInstall = null, installTries = 0;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; });
window.addEventListener('appinstalled', () => { localStorage.setItem('pt-install', 'ignored'); });
const isInstalled = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true || !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
function installModal(){
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  const body = deferredInstall ? '<p class="mut">Instale o Pin&amp;Try na tela inicial para abrir mais rápido, inclusive sem internet.</p>'
    : (ios ? '<p class="mut">No iPhone: toque em Compartilhar e depois em <b>Adicionar à Tela de Início</b>.</p>'
           : '<p class="mut">No navegador, abra o menu (⋮) e escolha <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.</p>');
  modal(`<h2>Instalar o Pin&amp;Try</h2>${body}<div class="row" style="justify-content:flex-end;margin-top:14px;gap:8px;flex-wrap:wrap">
    <button class="btn ghost" data-act="installIgnore">Não mostrar mais</button>
    <button class="btn" data-act="installLater">Lembrar mais tarde</button>
    ${deferredInstall ? '<button class="btn primary" data-act="installNow">Instalar</button>' : ''}</div>`);
}
function maybeInstallPrompt(){
  if (isInstalled() || localStorage.getItem('pt-install') === 'ignored') return;
  if (!consentChoice() || tab === 'onboard'){ if (++installTries < 20) setTimeout(maybeInstallPrompt, 4000); return; }
  installModal();
}
const SEC = ['subjects', 'notes', 'sessions', 'exams', 'cards', 'events', 'weekHours'];
const blankSec = () => ({subjects: [], notes: [], sessions: [], exams: [], cards: [], events: [], weekHours: 20});
const wsKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function ensureWs(){
  if (S.ws && Array.isArray(S.ws.list)) S.ws.list.forEach(e => { if (e.name === 'Meu espaço' || e.name === 'Workspace' || e.name === 'Espaço') e.name = 'Espaço 1'; });
  if (S.ws && Array.isArray(S.ws.list) && S.ws.list.length && S.ws.list.some(e => e.id === S.ws.active)) return;
  S.ws = {active: 's1', list: [{id: 's1', name: 'Espaço 1', data: null}]};
}
const pickSec = () => { const o = {}; SEC.forEach(k => o[k] = S[k]); o.updatedAt = S.updatedAt || 0; return o; };
const wsData = e => e.id === S.ws.active ? {subjects: S.subjects, exams: S.exams, events: S.events, sessions: S.sessions} : (e.data || {});
function wsSwitch(id){
  ensureWs();
  if (id === S.ws.active) return;
  const cur = S.ws.list.find(e => e.id === S.ws.active), next = S.ws.list.find(e => e.id === id);
  if (!next) return;
  if (cur) cur.data = pickSec();
  const {updatedAt, ...rest} = next.data || {};
  Object.assign(S, blankSec(), rest);
  next.data = null;
  S.ws.active = id;
  save();
}
const wsMax = () => inAcc() ? 4 : 3;
const guestRenameBlock = () => { if (inAcc()) return false; toast('Crie uma conta para renomear espaços e ganhar mais 1 espaço.'); return true; };
const autoName = () => { let n = 1; while (S.ws.list.some(e => e.name === 'Espaço ' + n)) n++; return 'Espaço ' + n; };
function wsRemove(id){
  ensureWs();
  if (S.ws.list.length <= 1) return toast('Mantenha pelo menos um espaço.');
  if (id === S.ws.active){ const other = S.ws.list.find(e => e.id !== id); wsSwitch(other.id); }
  S.ws.list = S.ws.list.filter(e => e.id !== id);
  S.ws.at = now();
  S.ws.gone = [...(S.ws.gone || []), id];
  S.updatedAt = now(); save(); render();
}
function wsTodayItems(sd, key){
  const out = [];
  (sd.exams || []).filter(x => !x.del && x.date === key).forEach(x => out.push('Prova: ' + x.title));
  (sd.events || []).filter(x => !x.del && x.date === key).forEach(x => out.push(x.title));
  if (!out.length) (sd.subjects || []).filter(x => !x.del).slice(0, 4).forEach(x => out.push(x.name));
  return out.slice(0, 6);
}
function wsNameModal(id){
  const e = id ? S.ws.list.find(x => x.id === id) : null;
  modal(`<h2>${e ? 'Renomear espaço' : 'Novo espaço'}</h2>
    <label class="fg" style="display:block;margin-top:16px">Nome<input id="ws-name" maxlength="40" value="${esc(e ? e.name : '')}" placeholder="Ex.: Escola, Curso, Estudos pessoais"></label>
    <div class="row" style="justify-content:flex-end;margin-top:14px;gap:8px"><button class="btn ghost" data-act="close">Cancelar</button><button class="btn primary" data-act="wsSave" data-id="${id || ''}">Salvar</button></div>`);
}
let wsMonOff = 0;
function vSpacesCal(){
  ensureWs();
  const base = new Date(), ref = new Date(base.getFullYear(), base.getMonth() + wsMonOff, 1);
  const y = ref.getFullYear(), m = ref.getMonth(), days = new Date(y, m + 1, 0).getDate(), lead = ref.getDay();
  const today = wsKey(new Date());
  let cells = '';
  for (let i = 0; i < lead; i++) cells += '<span></span>';
  for (let d = 1; d <= days; d++){
    const dt = new Date(y, m, d), key = wsKey(dt), s0= dt.getTime();
    let mn = 0, ev = 0;
    S.ws.list.forEach(e => {
      const sd = wsData(e);
      mn += (sd.sessions || []).filter(x => x.ts >= s0 && x.ts < s0 + 864e5).reduce((a, x) => a + (Number(x.min) || 0), 0);
      ev += (sd.events || []).filter(x => x.date === key && !x.del).length + (sd.exams || []).filter(x => x.date === key && !x.del).length;
    });
    cells += `<button class="gc ${key === today ? 'today' : ''} ${mn ? 'on' : ''}" data-act="wsDay" data-d="${key}"><b>${d}</b>${mn ? `<small>${fmt(mn)}</small>` : ''}${ev ? '<i class="ws-dot"></i>' : ''}</button>`;
  }
  return `<div class="row" style="margin-bottom:8px"><button class="btn small ghost" data-act="wsMon" data-v="-1" aria-label="Mês anterior">‹</button>
    <strong class="sp" style="text-align:center;text-transform:capitalize">${ref.toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'})}</strong>
    <button class="btn small ghost" data-act="wsMon" data-v="1" aria-label="Próximo mês">›</button></div>
    <div class="gcal gcal-h">${['D','S','T','Q','Q','S','S'].map(x => `<span>${x}</span>`).join('')}</div>
    <div class="gcal">${cells}</div>`;
}
function wsDayModal(key){
  const [y, mo, d] = key.split('-').map(Number);
  const s0 = new Date(y, mo - 1, d).getTime();
  const rows = S.ws.list.map(e => {
    const sd = wsData(e);
    const mn = (sd.sessions || []).filter(x => x.ts >= s0 && x.ts < s0 + 864e5).reduce((a, x) => a + (Number(x.min) || 0), 0);
    const ex = (sd.exams || []).filter(x => x.date === key && !x.del).map(x => 'Prova: ' + esc(x.title));
    const evs = (sd.events || []).filter(x => x.date === key && !x.del).map(x => esc(x.title));
    const all = [...ex, ...evs];
    if (!mn && !all.length) return '';
    return `<div class="ws-card card"><strong>${esc(e.name)}</strong>
      <div class="mut">${mn ? 'Estudo: ' + fmt(mn) : 'Sem estudo'}</div>
      ${all.length ? `<div class="ws-pill">${all.map(x => `<span>${x}</span>`).join('')}</div>` : ''}</div>`;
  }).join('');
  modal(`<h2 class="sp">${new Date(y, mo - 1, d).toLocaleDateString('pt-BR', {weekday: 'long', day: 'numeric', month: 'long'})}</h2>
    ${rows || '<p class="mut">Nada registrado neste dia em nenhum espaço.</p>'}
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn ghost" data-act="close">Fechar</button></div>`);
}
function vSpaces(){
  ensureWs();
  const list = S.ws.list, today = wsKey(new Date());
  const start = new Date(); start.setDate(start.getDate() - start.getDay());
  const cards = list.map(e => {
    const items = wsTodayItems(wsData(e), today);
    return `<div class="card ws-card">
      <div class="row"><strong class="sp">${esc(e.name)}</strong>${e.id === S.ws.active ? '<span class="cl-tag">Atual</span>' : ''}</div>
      <div class="ws-pill">${items.length ? items.map(x => `<span>${esc(x)}</span>`).join('') : '<span class="mut">Nada para hoje</span>'}</div>
      <div class="row" style="margin-top:10px;gap:8px;flex-wrap:wrap"><button class="btn small primary" data-act="wsOpen" data-id="${e.id}">Abrir</button><button class="btn small ghost" data-act="wsRename" data-id="${e.id}">Renomear</button>${list.length > 1 ? `<button class="btn small ghost" data-act="wsDelete" data-id="${e.id}">Excluir</button>` : ''}</div>
    </div>`;
  }).join('');
  return `${vSpacesCal()}
    <div class="row" style="margin:14px 0 4px"><h2 class="sp">Workspace</h2><span class="mut">${list.length} de ${wsMax()}</span></div>
    ${cards}
    ${list.length < wsMax() ? '<div style="margin-top:12px"><button class="btn" data-act="wsNew">+ Novo espaço</button></div>' : ''}`;
}
const TOUR = [
  {tab: 'dash', sel: '#tv', t: 'Cronômetro: escolha Pomodoro, Flowtime, Tempo livre ou Pausa e toque em Iniciar. Aqui você vê o tempo e a matéria.'},
  {tab: 'dash', sel: '#view .card', t: 'Plano de hoje: toque no nome de uma matéria do plano e o cronômetro já vai configurado com ela.'},
  {tab: 'plan', sel: '#view h1', t: 'Ciclo: defina suas horas por semana e o peso de cada matéria. O app monta o seu ciclo sozinho.'},
  {tab: 'plan', sel: '#view .card', t: 'Toque no nome da matéria ou no texto "X de Y nesta semana" para usar essa matéria no cronômetro.'},
  {tab: 'plan', sel: '#view .chip', t: 'Em "Dia a dia", cada matéria é um botão. Toque nela e o cronômetro já vai com a matéria e o tempo daquele dia.'},
  {tab: 'notes', sel: '#view h1', t: 'Notas: anotações por matéria. Toque no cartão de uma nota para abri-la.'},
  {tab: 'cards', sel: '#view h1', t: 'Cartões: crie perguntas e respostas. Toque em "+ Criar" para abrir o formulário.'},
  {tab: 'cards', sel: '#view .chip', t: 'Na lista "Seus cartões", toque em "revisar" para revisar só aquele cartão.'},
  {tab: 'cards', sel: '#view .flip-face', t: 'Na revisão, toque em "Ver resposta" para virar o cartão. "Voltar à pergunta" desfaz.'},
  {tab: 'stats', sel: '#view h1', t: 'Calendário: veja os dias em que estudou, a sequência e os eventos. Toque num dia para ver os detalhes.'},
  {tab: 'spaces', sel: '#view h1', t: 'Workspace: organize seus espaços (escola, curso, pessoal). Toque em "Abrir" para entrar em um.'},
  {tab: 'spaces', sel: '#view .card', t: 'Dentro de um espaço, o botão "‹ Voltar" no topo leva você de volta ao Workspace.'}
];
let tourI = -1, tourAuto = null, tourScrolling = false;
const tourKey = () => 'pt-tour:' + ((S.profile && (S.profile.owner || S.profile.email)) || 'guest');
function tourOffer(){
  if (localStorage.getItem(tourKey())) return;
  modal(`<h2>Quer um tour rápido?</h2><p class="mut">Mostro para que serve cada parte do app. O tour troca de aba sozinho enquanto ensina.</p>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn ghost" data-act="tourSkip">Agora não</button><button class="btn primary" data-act="tourStart">Mostrar</button></div>`);
}
function tourBuild(){
  if (!$('#tour-hl')){
    const hl = document.createElement('div'); hl.id = 'tour-hl'; document.body.appendChild(hl);
    const tip = document.createElement('div'); tip.id = 'tour-tip'; document.body.appendChild(tip);
  }
}
let tourFrame = null;
const tourFollow = () => { if (tourI < 0 || tourFrame) return; tourFrame = requestAnimationFrame(() => { tourFrame = null; tourPlace(false); }); };
function tourBegin(){
  tourBuild(); tourI = 0; tourGo();
  window.addEventListener('scroll', tourFollow, {capture: true, passive: true});
  window.addEventListener('resize', tourFollow);
}
function tourGo(){
  clearTimeout(tourAuto);
  const st = TOUR[tourI]; if (!st) return tourEnd();
  const show = () => { tourPlace(true); tourAuto = setTimeout(tourNextStep, 6000); };
  if (tab !== st.tab) transition(() => { tab = st.tab; render(); show(); }, {ms: 900});
  else show();
}
function tourNextStep(){ tourI++; if (tourI >= TOUR.length) tourEnd(); else tourGo(); }
function tourPrevStep(){ if (tourI > 0){ tourI--; tourGo(); } }
function tourPlace(auto){
  const st = TOUR[tourI], hl = $('#tour-hl'), tip = $('#tour-tip'); if (!st || !hl || !tip) return;
  const el = document.querySelector(st.sel);
  if (el){
    let r = el.getBoundingClientRect();
    if (auto && (r.top < 70 || r.bottom > window.innerHeight - 150) && !tourScrolling){
      tourScrolling = true;
      el.scrollIntoView({block: 'center', behavior: 'smooth'});
      setTimeout(() => { tourScrolling = false; }, 700);
      r = el.getBoundingClientRect();
    }
    Object.assign(hl.style, {display: 'block', left: (r.left - 6) + 'px', top: (r.top - 6) + 'px', width: (r.width + 12) + 'px', height: (r.height + 12) + 'px'});
  } else hl.style.display = 'none';
  if (!tip.dataset.ready){
    tip.dataset.ready = '1';
    tip.innerHTML = `<p id="tour-txt"></p><div class="row" style="justify-content:space-between;margin-top:12px"><button class="btn small ghost" data-act="tourPrev">Anterior</button><span class="mut" id="tour-n"></span><button class="btn small primary" data-act="tourNext" id="tour-next"></button></div><button class="btn small ghost" data-act="tourEnd" style="margin-top:8px">Encerrar tour</button>`;
  }
  const rr = el ? el.getBoundingClientRect() : null;
  const th = tip.offsetHeight || 120, vh = window.innerHeight;
  tip.style.bottom = 'auto';
  if (!rr) tip.style.top = Math.max(8, vh - th - 16) + 'px';
  else {
    const below = rr.bottom + 12 + th <= vh - 8, above = rr.top - th - 12 >= 8;
    const top = below ? rr.bottom + 12 : above ? rr.top - th - 12 : vh - th - 16;
    tip.style.top = Math.max(8, Math.min(vh - th - 8, top)) + 'px';
  }
  $('#tour-txt').textContent = st.t;
  $('#tour-n').textContent = (tourI + 1) + ' de ' + TOUR.length;
  $('#tour-next').textContent = tourI === TOUR.length - 1 ? 'Concluir' : 'Próximo';
}
function tourEnd(){
  clearTimeout(tourAuto); tourAuto = null; tourI = -1;
  window.removeEventListener('scroll', tourFollow, {capture: true});
  window.removeEventListener('resize', tourFollow);
  localStorage.setItem(tourKey(), 'done');
  const hl = $('#tour-hl'), tip = $('#tour-tip');
  if (hl) hl.remove(); if (tip) tip.remove();
}
let prodQ = '', prodFilt = [], prodPanelOpen = false, prodSort = 'padrao';
const prodMatch = p => { const q = prodQ.trim().toLowerCase(); if (!q) return true;
  return [p.title, p.tagline, p.description, p.tags, p.badge].some(v => String(v || '').toLowerCase().includes(q)); };
const prodFiltersOf = p => String(p.filters || '').split(',').map(t => t.trim().toLowerCase()).filter(Boolean);
const cfgFilters = () => tx('filter_tags').split(',').map(t => t.trim()).filter(Boolean);
const SORTS = [['padrao', 'Padrão'], ['az', 'A → Z'], ['za', 'Z → A'], ['preco_asc', 'Menor preço'], ['preco_desc', 'Maior preço']];
const precoNum = p => { const m = String(p.price || '').replace(/\./g, '').replace(',', '.').match(/\d+(\.\d+)?/); return m ? parseFloat(m[0]) : null; };
function sortProds(list){
  const byName = (a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'pt-BR', {sensitivity: 'base'});
  if (prodSort === 'az') list.sort(byName);
  else if (prodSort === 'za') list.sort((a, b) => byName(b, a));
  else if (prodSort === 'preco_asc' || prodSort === 'preco_desc'){
    const dir = prodSort === 'preco_asc' ? 1 : -1;
    list.sort((a, b) => { const x = precoNum(a), y = precoNum(b); if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1; return (x - y) * dir; });
  }
  return list;
}
function prodCard(p){
  const img = p.banner_url || p.icon_url;
  const cl = pLayout(p, 'catalog_layout'), jx = cl.x === 'left' ? 'start' : cl.x === 'right' ? 'end' : 'center';
  const cw = Number(cl.w) || 0, ch = Number(cl.h) || 0;
  const cs = `width:${cw ? `min(${cw}px, 100%)` : '100%'};max-width:100%;justify-self:${jx};`;
  const imgCss = ch ? ` style="height:${ch}px;aspect-ratio:auto"` : '';
  const inner = `${img ? `<img class="pq-img"${imgCss} src="${esc(adSrc(img))}" alt="">` : `<div class="pq-img pq-ph"${imgCss}>${esc((p.title || '?').charAt(0))}</div>`}
    <div class="pq-t">${p.badge ? `<span class="pq-b">${esc(p.badge)}</span>` : ''}<strong>${esc(p.title)}</strong><span>${esc(p.tagline)}</span></div>`;
  const cls = `pq pq-${p.catalog_size || 'md'}`;
  return p.show_page !== false
    ? `<button class="${cls}" style="${cs}" data-act="prodOpen" data-id="${esc(p.id)}">${inner}</button>`
    : `<a class="${cls}" style="${cs}" href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">${inner}</a>`;
}
function gridHtml(){
  const sel = prodFilt.map(f => f.toLowerCase());
  const list = products.filter(p => p.show_in_catalog !== false
    && (prodKind === 'todos' || (p.kind || 'produto') === prodKind)
    && (!sel.length || prodFiltersOf(p).some(f => sel.includes(f)))
    && prodMatch(p));
  sortProds(list);
  return list.length ? `<div class="pg">${list.map(prodCard).join('')}</div>`
    : '<div class="card" style="margin-top:14px"><p class="mut">Nada encontrado. Tente outra busca ou outro filtro.</p></div>';
}
function bindProdSearch(){
  const i = $('#pq'); if (!i) return;
  i.addEventListener('input', () => { prodQ = i.value; $('#pgrid').innerHTML = gridHtml(); });
}
function vProducts(){
  const kinds = [['todos', 'Todos'], ['produto', 'Produtos'], ['servico', 'Serviços']]
    .map(([k, l]) => `<button class="${prodKind === k ? 'on' : ''}" data-act="prodKind" data-v="${k}">${l}</button>`).join('');
  const filters = cfgFilters();
  const sortBtns = SORTS.map(([k, l]) => `<button class="${prodSort === k ? 'on' : ''}" data-act="prodSort" data-v="${k}">${l}</button>`).join('');
  const n = prodFilt.length;
  const panel = prodPanelOpen ? `<div class="card" style="margin-top:10px"><strong>Ordenar por</strong><div class="seg" style="flex-wrap:wrap;margin:8px 0 12px">${sortBtns}</div><strong>Filtrar por</strong>
      <div class="seg" style="flex-wrap:wrap;margin-top:8px">${filters.map(f => `<button class="${prodFilt.includes(f) ? 'on' : ''}" data-act="prodFilt" data-v="${esc(f)}">${esc(f)}</button>`).join('')}</div>
      ${filters.length ? '' : '<p class="mut" style="margin:8px 0 0">Nenhum filtro configurado pelo admin.</p>'}
      <div class="row" style="justify-content:flex-end;margin-top:10px"><button class="btn small ghost" data-act="prodFiltClear">Limpar</button></div></div>` : '';
  const pageBtns = products.filter(p => p.show_in_catalog === false && p.page_button)
    .map(p => `<button class="btn primary prod-cta" data-act="prodOpen" data-id="${esc(p.id)}">${esc(p.cta_text || 'Abrir')}</button>`).join('');
  return `<div class="row"><button class="btn icon ghost" data-act="tab" data-v="dash" aria-label="Voltar">${ic('x')}</button><h1 class="sp" style="margin:0">Produtos</h1></div>
    <div class="card adv" style="margin-top:14px"><strong>Anuncie no Pin&amp;Try</strong>${txHtml('advertise')}<p class="mut" style="margin:8px 0 0">Contato: <a data-mail="advertise" href="mailto:${esc(mailFor('advertise'))}">${esc(mailFor('advertise'))}</a></p></div>
    <div class="row" style="margin-top:14px;align-items:center">
      <input id="pq" type="search" placeholder="Buscar produtos e serviços" value="${esc(prodQ)}" style="flex:1;min-width:0">
      <button class="btn small ${n ? 'primary' : ''}" data-act="prodFilterOpen">Filtros${n ? ` (${n})` : ''}</button>
    </div>
    ${panel}
    <div class="seg" style="margin-top:10px">${kinds}</div>
    <div id="pgrid">${gridHtml()}</div>
    ${pageBtns ? `<div class="row" style="margin-top:14px">${pageBtns}</div>` : ''}`;
}
function vChangelog(){
  const cards = changelog.map(e => `<article class="card cl-card">
      <div class="cl-meta"><span class="cl-ver">${esc(e.version || '')}</span><span class="cl-tag">${esc(e.category || 'Novidade')}</span><span class="mut">${new Date(e.published_at).toLocaleDateString('pt-BR')}</span></div>
      <h2 style="margin:6px 0 4px">${esc(e.title)}</h2>
      ${e.summary ? `<p class="mut" style="margin:0 0 10px">${esc(e.summary)}</p>` : ''}
      ${clBody(e.body)}</article>`).join('');
  return `<div class="row"><button class="btn icon ghost" data-act="tab" data-v="dash" aria-label="Voltar">${ic('x')}</button><h1 class="sp" style="margin:0">Changelog</h1></div>
    <div style="margin-top:14px">${cards || '<div class="card"><p class="mut">Nenhuma novidade publicada ainda.</p></div>'}</div>`;
}
function clBody(t){
  let out = '', list = false;
  for (const raw of String(t || '').split('\n')){
    const l = raw.trim();
    if (/^[-*] /.test(l)){ if (!list){ out += '<ul class="cl-list">'; list = true; } out += `<li>${esc(l.slice(2))}</li>`; continue; }
    if (list){ out += '</ul>'; list = false; }
    if (l) out += `<p>${esc(l)}</p>`;
  }
  return out + (list ? '</ul>' : '');
}
function vSupport(){
  const secs = {
    help: ['Ajuda', txHtml('help')],
    about: ['Sobre o Pin&amp;Try', txHtml('about') + `<p class="mut">Versão ${esc(tx('version'))}</p>`],
    legal: ['Termos e privacidade', txHtml('terms') + txHtml('privacy')]
  };
  const sections = [['help','Ajuda'],['about','Sobre'],['legal','Termos'],['tour','Tour']].map(([k, l]) => `<button class="${sup === k ? 'on' : ''}" data-act="support" data-s="${k}">${l}</button>`).join('');
  return `<div class="row"><button class="btn icon ghost" data-act="tab" data-v="dash" aria-label="Voltar">${ic('x')}</button><h1 class="sp" style="margin:0">Suporte</h1></div>
    <div class="tabs" style="margin-top:14px">${sections}</div>
    <div class="card"><h2>${secs[sup][0]}</h2>${secs[sup][1]}</div>`;
}
function render(){
  const y0 = window.scrollY; let keepY = true;   // atualizar a tela (salvar, marcar etc.) mantém a posição da rolagem
  ensureWs();
  saveT();
  document.documentElement.dataset.t = S.prefs.dark ? 'd' : 'l';
  if (inAcc() && !S.profile.onboarded && !obShown && !live(S.subjects).length){ obShown = true; tab = 'onboard'; }
  document.documentElement.classList.toggle('hide-nav', tab === 'product');
  document.documentElement.classList.toggle('nosec', tab === 'spaces');
  document.documentElement.classList.toggle('onb', tab === 'onboard' && inAcc());
  document.documentElement.dataset.reduce = motionOff() ? '1' : '0';
  if (!splashLock) $('#top').innerHTML = topHtml();   // durante a abertura o cabeçalho não é reconstruído (a logo que voa é a mesma)
  $('#panel').innerHTML = panelHtml(); noAutofillOutsideLogin(); $('#consent').innerHTML = consentHtml(); $('#top').hidden = !S.profile.mode;
  const authed = !!S.profile.mode;
  $('#auth').classList.toggle('on', !authed && !recOn);
  $('#recover').hidden = authed || !recOn;
  $('#app').classList.toggle('on', authed);
  if (!authed){ renderAuth(); $('#authfoot').innerHTML = adHtml() + authFoot(); loadAds(); if (recOn) $('#recover').innerHTML = renderRecover(); return; }
  clearAuthFields();
  $('#nav').innerHTML = TABS.map(t => `<button data-act="tab" data-v="${t[0]}" class="${tab===t[0]?'on':''}" aria-current="${tab===t[0]?'page':'false'}">${ic(t[1])}<span>${t[2]}</span></button>`).join('');
  placeNavInd();
  $('#view').innerHTML = ({dash:vDash, spaces:vSpaces, plan:vPlan, notes:vNotes, cards:vCards, stats:vStats, support:vSupport, profile:vProfile, onboard:vOnboard, products:vProducts, changelog:vChangelog, product:vProductPage})[tab]();
  if (authed && tab !== 'spaces' && tab !== 'onboard'){
    const vw = $('#view'), btn = '<button class="btn small ghost back-btn" data-act="wsHome" aria-label="Voltar ao Workspace">‹ Voltar</button>';
    const title = vw.firstElementChild && vw.firstElementChild.classList.contains('sp-title') ? vw.firstElementChild : null;
    if (title){ const row = document.createElement('div'); row.className = 'back-row'; row.innerHTML = btn; title.parentNode.insertBefore(row, title); row.appendChild(title); }
    else vw.insertAdjacentHTML('afterbegin', '<div class="back-row">' + btn + '</div>');
  }
  requestAnimationFrame(fitFlip);
  if (tab === 'products') bindProdSearch();
  const bh = bannerHtml(tab); $('#view').insertAdjacentHTML('afterbegin', bh);
  { const bid = (bh.match(/data-id="([^"]+)"/) || [])[1]; if (bid) viewOnce(bid, tab); }
  if (['dash','plan','notes','cards','stats'].includes(tab)) $('#view').insertAdjacentHTML('beforeend', adHtml());
  loadAds();
  const vw = $('#view');
  if (vw.dataset.tab !== tab){ keepY = false; closeDrawer(); vw.dataset.tab = tab; window.scrollTo(0, 0); vw.classList.remove('enter'); void vw.offsetWidth; vw.classList.add('enter'); setTimeout(() => vw.classList.remove('enter'), 900); }
  if (keepY) window.scrollTo(0, y0);
  setStatus(); tick();
}
function clearAuthFields(){ ['s-email', 's-pass', 's-name'].forEach(id => { const el = $('#' + id); if (el) el.value = ''; }); }
document.addEventListener('visibilitychange', () => { if (document.hidden) clearAuthFields(); });
window.addEventListener('pagehide', clearAuthFields);
function noAutofillOutsideLogin(){ document.querySelectorAll('#view input, #view textarea, #panel input, #panel textarea').forEach(i => i.setAttribute('autocomplete', 'off')); }
function renderAuth(){
  const b = $('#gbtn'), n = $('#gnote');
  $('#terms-box').hidden = false;
  if ($('#terms-ck')) $('#terms-ck').checked = termsAccepted();
  const id = S.profile.clientId || GOOGLE_CLIENT_ID;
  if (!id){
    n.hidden = false;
    n.textContent = 'Login com Google indisponível. Informe o Client ID no código para ativar!';
    b.innerHTML = `<button class="btn" disabled style="width:100%">${ic('google')} Continuar com Google</button>`;
    return;
  }
  n.hidden = true;
  if (!b.dataset.ready){ b.dataset.ready = 1; gInit(); }
}
const subOpts = (sel, all) => (all ? `<option value="">${all}</option>` : '') + live(S.subjects).map(s => `<option value="${s.id}" ${s.id===sel?'selected':''}>${esc(s.name)}</option>`).join('');
const dueList = () => { const o = []; live(S.notes).forEach(n => { if (!n.rev) return; [1,7,30].forEach(d => { if (!n.rev.done.includes(d) && now() >= n.rev.base + d*864e5) o.push({n, d}); }); }); return o; };
const tzSafe = () => { try { new Intl.DateTimeFormat('pt-BR', {timeZone: S.profile.tz}); return S.profile.tz || undefined; } catch { return undefined; } };
const hourNow = () => { const tz = tzSafe(); if (!tz) return new Date().getHours(); try { return +new Intl.DateTimeFormat('en-US', {hour: 'numeric', hour12: false, timeZone: tz}).format(new Date()) % 24; } catch { return new Date().getHours(); } };
const TZ_LIST = (() => { try { return Intl.supportedValuesOf('timeZone'); } catch { return ['America/Sao_Paulo','America/Manaus','America/Fortaleza','America/Recife','America/Noronha','America/Rio_Branco','America/Cuiaba','America/Belem','America/Argentina/Buenos_Aires','America/Santiago','America/Bogota','America/Lima','America/New_York','America/Chicago','America/Denver','America/Los_Angeles','Europe/Lisbon','Europe/London','Europe/Paris','Europe/Berlin','Asia/Tokyo','Asia/Shanghai','Australia/Sydney','UTC']; } })();
const gmtOf = tz => { try { const part = new Intl.DateTimeFormat('en-US', {timeZone: tz, timeZoneName: 'shortOffset'}).formatToParts(new Date()).find(x => x.type === 'timeZoneName'); return part ? part.value.replace('GMT', 'GMT') : ''; } catch { return ''; } };
const tzLabel = tz => `${gmtOf(tz) || 'GMT'} · ${tz.replace(/_/g, ' ')}`;
const tzField = () => {
  const auto = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const cur = S.profile.tz || '', isAuto = !cur || cur === auto;
  const opts = [`<option value="" ${isAuto ? 'selected' : ''}>Automático (fuso do aparelho: ${esc(tzLabel(auto))})</option>`]
    .concat(TZ_LIST.map(z => `<option value="${esc(z)}" ${!isAuto && z === cur ? 'selected' : ''}>${esc(tzLabel(z))}</option>`)).join('');
  return `<label for="p-tz">Fuso horário</label><select id="p-tz" data-p="tz" aria-label="Fuso horário">${opts}</select>`;
};
const cfg = () => {
  if (T.mode === 'pomo') return `<div class="row" style="margin:4px 0 6px"><div class="sp"><label for="pf">Foco (min)</label><input id="pf" type="number" min="1" max="240" data-pr="pomo" value="${S.prefs.pomo}"></div><div class="sp"><label for="pb">Pausa (min)</label><input id="pb" type="number" min="1" max="120" data-pr="brk" value="${S.prefs.brk}"></div></div>`;
  if (T.mode !== 'count') return '';
  const v = S.prefs.cd || 25, h = Math.floor(v/60), m = v % 60, s = subj(T.subj), rest = s ? Math.max(0, alloc(s) - mins(wk(), s.id)) : 0;
  const hs = Array.from({length:13}, (_, i) => `<option value="${i}" ${i===h?'selected':''}>${i} h</option>`).join('');
  const ms = Array.from({length:60}, (_, i) => `<option value="${i}" ${i===m?'selected':''}>${String(i).padStart(2,'0')} min</option>`).join('');
  return `<p class="mut" style="margin:6px 0 4px">Quanto tempo você quer estudar?</p>
    <div class="row"><select data-in="cdh" aria-label="Horas" class="sp">${hs}</select><select data-in="cdm" aria-label="Minutos" class="sp">${ms}</select></div>
    ${s ? `<p class="mut" style="margin:8px 0 0">Ciclo: faltam ${fmt(rest)} desta matéria nesta semana.</p>` : ''}`;
};
const doneHtml = () => doneCard
  ? `<div class="card"><div class="row"><div class="sp"><strong>Sessão de ${fmt(doneCard.min)} concluída!</strong><div class="mut">Bom trabalho, continue assim.</div></div><button class="btn icon ghost" data-act="doneClose" aria-label="Fechar">${ic('x')}</button></div></div>`
  : '';
let doneCard = null;   // sessão concluída, mostrada na aba Hoje
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const isFolded = k => !!(S.prefs.fold && S.prefs.fold[k]);
// animação da seção retrátil (altura + opacidade), com a curva de abrir ou fechar
function animateFold(wrap, open, done){
  const h = wrap.scrollHeight;
  const from = open ? {height: '0px', opacity: 0} : {height: h + 'px', opacity: 1};
  const to = open ? {height: h + 'px', opacity: 1} : {height: '0px', opacity: 0};
  const opts = open ? {duration: 480, easing: 'cubic-bezier(.16,1,.3,1)'} : {duration: 420, easing: 'cubic-bezier(.5,0,.75,0)'};
  wrap.style.overflow = 'hidden';
  const a = wrap.animate([from, to], opts);
  a.onfinish = () => { wrap.style.overflow = ''; if (done) done(); };
}
const foldCard = (k, title, body) => `<div class="card">
    <button class="fold-h" data-act="fold" data-k="${k}" aria-expanded="${!isFolded(k)}">
      <h2>${title}</h2><span class="chev ${isFolded(k) ? '' : 'open'}" aria-hidden="true">▾</span>
    </button>${isFolded(k) ? '' : `<div class="fold-wrap">${body}</div>`}</div>`;
const planBody = () => {
  const items = live(S.events).filter(e => e.kind === 'plan' && e.date === todayKey());
  const list = items.map(e => { const s = subj(e.subj); return `<div class="row" style="margin:8px 0"><span class="dot" style="background:${s ? s.c : 'var(--muted)'}"></span><span class="sp" data-act="planStart" data-s="${esc(e.subj || '')}" style="cursor:pointer"><strong>${esc(s ? s.name : 'Geral')}</strong> <span class="mut">· ${esc(e.title)}</span></span><button class="btn icon ghost" data-act="planDel" data-id="${e.id}" aria-label="Remover">${ic('trash')}</button></div>`; }).join('');
  return `<p class="mut" style="margin-top:-6px">Diga o que vai estudar hoje. Fica salvo no calendário.</p>
    ${list || '<p class="mut">Nenhum plano para hoje ainda.</p>'}
    <div class="form-grid" style="margin-top:12px"><label class="fg">Matéria<select id="pl-s">${subOpts('', 'Geral')}</select></label><label class="fg">O que vai fazer<input id="pl-d" placeholder="Ex.: Exercícios de funções 1 a 10"></label><div class="fg fg-btn"><button class="btn primary" data-act="planAdd">Adicionar ao plano</button></div></div>`;
};
const isStudyDay = dt => days().includes(dt.getDay());
const dayMins = dt => { const st = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate()).getTime(); return mins(st, 0, st + 864e5); };
const dailyGoal = () => Math.max(10, Math.round(S.weekHours * 60 / days().length));
function ofensiva(){
  let n = 0, todayMet = false;
  const d = new Date(); d.setHours(0, 0, 0, 0);
  for (let i = 0; i < 366; i++){
    const dt = new Date(d); dt.setDate(d.getDate() - i);
    if (!isStudyDay(dt)) continue;
    const met = dayMins(dt) >= dailyGoal();
    if (i === 0){ todayMet = met; if (met) n++; continue; }
    if (met) n++; else break;
  }
  return {n, todayMet};
}
const ofensivaHtml = () => { const o = ofensiva(); return `<span class="ofn ${o.todayMet ? 'lit' : ''}" title="Ofensiva: ${o.n} ${o.n === 1 ? 'dia' : 'dias'} seguidos">${ic('flame')} ${o.n}</span>`; };
function vDash(){
  const spName = (S.ws && S.ws.list || []).find(e => e.id === (S.ws && S.ws.active))?.name || '';
  const goal = Math.max(1, dailyGoal()), td = mins(sod()), pct = Math.min(100, Math.round(td/goal*100));
  const due = dueList(), nm = S.profile.nick || S.profile.name, h = hourNow();
  const avatar = S.profile.photo ? `<img src="${esc(S.profile.photo)}" alt="">` : ic('user');
  return `
  ${spName ? `<div class="sp-title">${esc(spName)}</div>` : ''}
  ${doneHtml()}
  <div class="row" style="margin-bottom:4px">
    <div class="sp"><span class="mut">${new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',timeZone:tzSafe()})}</span>
    <h1>${h<12?'Bom dia':h<18?'Boa tarde':'Boa noite'}${nm?', '+esc(nm.split(' ').slice(0, 2).join(' ')):''}!</h1></div>
  </div>
  ${foldCard('plan', 'Plano de hoje', planBody())}
  ${examsCard()}
  <div class="card">
    <div class="tabs" role="tablist">${[['pomo','Pomodoro'],['flow','Flowtime'],['count','Tempo livre'],['brk','Pausa']].map(m => `<button role="tab" data-act="mode" data-v="${m[0]}" class="${T.mode===m[0]?'on':''}">${m[1]}</button>`).join('')}</div>
    <select id="tsub" data-in="tsub" aria-label="Matéria" style="width:100%">${subOpts(T.subj,'Estudo geral')}</select>
    <div id="tv" class="clock">00:00</div>
    ${T.run ? '' : cfg()}
    <div class="bar"><div id="tb" style="width:0"></div></div>
    <p class="mut" style="text-align:center;margin:8px 0 14px" id="th"></p>
    <div class="row" style="justify-content:center">
      ${T.run ? `<button class="btn" data-act="pause">${ic('pause')} Pausar</button>` : (el()>0 ? `<button class="btn primary" data-act="start">${ic('play')} Retomar</button>` : `<button class="btn primary" data-act="start">${ic('play')} Iniciar estudo</button>`)}
      ${el()>0 ? `<button class="btn" data-act="finish">${ic('check')} Finalizar</button>` : ''}
    </div>
  </div>
  <div class="card">
    <h2>Meta de hoje</h2>
    <div class="bar"><div style="width:${pct}%"></div></div>
    <p class="mut" style="margin:10px 0 0">${fmt(td)} de ${fmt(goal)} · ${ofensivaHtml()} dia(s) seguidos</p>
  </div>
  <div class="card">
    <h2>Revisões pendentes</h2>
    ${due.length ? due.map(x => `<div class="row" style="margin-bottom:10px"><span class="sp">${esc(x.n.title||'Sem título')} <span class="chip">${x.d} dia(s)</span></span><button class="btn" data-act="revok" data-id="${x.n.id}" data-v="${x.d}">${ic('review')} Revisei</button></div>`).join('') : '<p class="mut">Nenhuma revisão pendente. Ative a revisão espaçada nas notas.</p>'}
  </div>`;
}
const DN = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'], WEEK = [1,2,3,4,5,6,0];
const days = () => (S.prefs.days && S.prefs.days.length ? S.prefs.days.slice() : WEEK.slice()).sort((a,b) => WEEK.indexOf(a) - WEEK.indexOf(b));
function plan(){
  // Passo 1: cada matéria recebe um número de dias proporcional ao peso/tempo, respeitando o limite de matérias por dia.
  // Passo 2: o tempo da matéria é dividido entre esses dias, indo para os dias mais leves.
  const ds = days(), L = live(S.subjects).filter(s => alloc(s) >= 1);
  const cap = Math.max(S.prefs.maxSub || 2, Math.ceil(L.length / ds.length));   // máximo de matérias por dia (escolhido pelo usuário)
  const load = Object.fromEntries(ds.map(d => [d, 0])), grid = Object.fromEntries(ds.map(d => [d, {}])), slots = Object.fromEntries(ds.map(d => [d, 0]));
  const byDay = (x, y) => (load[x] - load[y]) || (ds.indexOf(x) - ds.indexOf(y));
  const sorted = L.slice().sort((a, b) => b.w - a.w);
  sorted.forEach((s, idx) => {
    const a = alloc(s), n = Math.max(1, Math.round(a / 30));
    const free = ds.reduce((t, d) => t + (cap - slots[d]), 0);
    const reserve = sorted.length - idx - 1;                  // espaço que as próximas matérias ainda precisam
    const k = Math.max(1, Math.min(n, ds.length, free - reserve));
    let chosen = ds.filter(d => slots[d] < cap).sort(byDay).slice(0, k);
    if (chosen.length < k) chosen = ds.slice().sort(byDay).slice(0, k);
    chosen.sort((x, y) => ds.indexOf(x) - ds.indexOf(y));
    const c = Math.round(a / chosen.length);
    chosen.forEach((d, i) => {
      const m = i === chosen.length - 1 ? a - c * (chosen.length - 1) : c;
      grid[d][s.id] = (grid[d][s.id] || 0) + m; load[d] += m; slots[d]++;
    });
  });
  return {ds, grid, load};
}
function daysCard(){
  const on = days();
  return `<div class="card"><h2>Dias de estudo</h2><p class="mut" style="margin-top:-6px">Desmarque os dias em que você não consegue estudar.</p>
    <div class="row" style="gap:6px">${WEEK.map(d => `<button class="btn ${on.includes(d)?'primary':''}" data-act="day" data-v="${d}" aria-pressed="${on.includes(d)}" style="min-width:52px;padding:8px 0">${DN[d]}</button>`).join('')}</div>
    <label for="wh">Horas disponíveis na semana</label>
    ${whSel()}
    <label for="maxsub">Máximo de matérias por dia</label>
    <select id="maxsub" data-in="maxsub" aria-label="Máximo de matérias por dia">${[1,2,3,4,5,6].map(n => `<option value="${n}" ${(S.prefs.maxSub||2)===n?'selected':''}>${n} ${n===1?'matéria':'matérias'}</option>`).join('')}</select></div>`;
}
function schedHtml(l){
  const {ds, grid, load} = plan();
  const per = l.map(s => { const dd = ds.filter(d => grid[d][s.id]); return `<div class="row" style="margin-bottom:8px"><span class="dot" style="background:${s.c}"></span><span class="sp">${esc(s.name)} <span class="mut">· ${fmt(alloc(s))}/semana</span></span><span class="mut">${dd.map(d => DN[d]).join(', ') || '—'}</span></div>`; }).join('');
  const byDay = ds.map(d => { const e = Object.entries(grid[d]); return `<div style="margin-bottom:12px"><div class="row"><strong class="sp">${DN[d]}</strong><span class="mut">${e.length ? fmt(load[d]) : 'livre'}</span></div>${e.map(([id,m]) => { const s = subj(id); return `<button class="chip" data-act="planStartDay" data-s="${id}" data-m="${Math.round(m)}"><span class="dot" style="background:${s.c};margin:0"></span>${esc(s.name)} · ${fmt(m)}</button>`; }).join('')}</div>`; }).join('');
  return `<h2 style="margin-top:14px">Horas por matéria</h2>${per}<h2 style="margin-top:14px">Dia a dia</h2>${byDay}`;
}
const whSel = () => {
  const v = S.weekHours, h = Math.floor(v), m = Math.round((v - h) * 60);
  const hs = Array.from({length: 81}, (_, i) => `<option value="${i}" ${i === h ? 'selected' : ''}>${i} h</option>`).join('');
  const ms = Array.from({length: 60}, (_, i) => `<option value="${i}" ${i === m ? 'selected' : ''}>${String(i).padStart(2, '0')} min</option>`).join('');
  return `<div class="row"><select id="wh" data-in="wh_h" aria-label="Horas por semana" class="sp">${hs}</select><select data-in="wh_m" aria-label="Minutos por semana" class="sp">${ms}</select></div>`;
};
function vPlan(){
  const l = live(S.subjects), wm = mins(wk());
  return `
  <h1>Ciclo de estudos</h1>
  ${daysCard()}
  <div class="card">
    <label for="sn">Nova matéria</label>
    <div class="row"><input id="sn" placeholder="Ex.: Matemática" class="sp" style="min-width:160px"><select id="sw" aria-label="Peso">${[1,2,3,4,5].map(n => `<option value="${n}" ${n===3?'selected':''}>Peso ${n}</option>`).join('')}</select>
    <button class="btn primary" data-act="addSub">${ic('plus')} Adicionar</button></div>
    <label>Cor</label>
    <div class="swc-row" role="radiogroup" aria-label="Cor da matéria">${COLORS.map(c => `<button type="button" class="swc ${(subColor || COLORS[S.subjects.length % COLORS.length]) === c ? 'on' : ''}" data-act="pickColor" data-c="${c}" style="background:${c}" role="radio" aria-checked="${(subColor || COLORS[S.subjects.length % COLORS.length]) === c}" aria-label="Cor ${c}"></button>`).join('')}</div>
  </div>
  ${l.length ? `
  <div class="card">
    <h2>Tempo por matéria</h2>
    ${l.map(s => { const a = alloc(s), d = mins(wk(), s.id); return `
      <div style="margin-bottom:16px">
        <div class="row"><span class="dot" style="background:${s.c}"></span><strong class="sp" data-act="planStart" data-s="${s.id}" style="cursor:pointer">${esc(s.name)}</strong>
          <button class="btn icon ghost" data-act="editSub" data-id="${s.id}" aria-label="Editar ${esc(s.name)}">${ic('pencil')}</button>
          <button class="btn icon ghost danger" data-act="delSub" data-id="${s.id}" aria-label="Remover ${esc(s.name)}">${ic('trash')}</button></div>
        <div class="bar" style="margin-top:8px"><div style="width:${a?Math.min(100,d/a*100):0}%"></div></div>
        <span class="mut" data-act="planStart" data-s="${s.id}" style="cursor:pointer;text-decoration:underline">${fmt(d)} de ${fmt(a)} nesta semana</span>
      </div>`; }).join('')}
  </div>
  <div class="card">
    <h2>Ciclo da semana</h2>
    <p class="mut" style="margin-top:-6px">O tempo é dividido pelo peso e cada dia recebe poucas matérias, para não estudar tudo no mesmo dia.</p>
    ${schedHtml(l)}
    <p class="mut" style="margin-top:12px">Estudado nesta semana: ${fmt(wm)} de ${fmt(S.weekHours*60)}</p>
  </div>` : `<div class="card mut">Cadastre matérias com peso de 1 (mais fácil) a 5 (mais difícil) para gerar seu ciclo!</div>`}`;
}
function vNotes(){
  const l = live(S.notes).filter(n => (!filt.s || n.subj === filt.s) && (!filt.t || (n.topic||'').toLowerCase().includes(filt.t.toLowerCase()))).sort((a,b) => b.updatedAt - a.updatedAt);
  return `
  <div class="row" style="margin-bottom:6px"><h1 class="sp">Caderno</h1><button class="btn primary" data-act="newNote">${ic('plus')} Nova nota</button></div>
  <div class="row" style="margin-bottom:14px"><select data-in="fs" aria-label="Filtrar por matéria" class="sp" style="min-width:150px">${subOpts(filt.s,'Todas as matérias')}</select><input data-in="ft" placeholder="Filtrar por tópico" value="${esc(filt.t)}" class="sp" aria-label="Filtrar por tópico"></div>
  ${l.map(n => { const s = subj(n.subj), td = n.blocks.filter(b => b.t === 'todo'); return `
    <div class="card note-card" role="button" tabindex="0" data-act="note" data-id="${n.id}">
      <strong style="font-family:var(--serif);font-size:18px">${esc(n.title || 'Sem título')}</strong>
      <div class="mut" style="margin-top:4px">${s ? `<span class="dot" style="background:${s.c};margin-right:6px"></span>${esc(s.name)}` : 'Geral'}${n.topic ? ' · ' + esc(n.topic) : ''}${td.length ? ` · ${td.filter(b => b.done).length}/${td.length} tarefas` : ''}${n.rev ? ` · ${ic('review')} revisão` : ''}</div>
    </div>`; }).join('') || `<div class="card mut">Nenhuma nota ainda. Crie a primeira e vincule a uma matéria.</div>`}`;
}
let calOff = 0;   // meses em relação ao atual
function calHtml(){
  const base = new Date(); base.setDate(1); base.setMonth(base.getMonth() + calOff); base.setHours(0, 0, 0, 0);
  const y = base.getFullYear(), m = base.getMonth(), days = new Date(y, m + 1, 0).getDate();
  const exDates = new Set(live(S.exams).map(e => e.date));
  const evDates = new Set(live(S.events).map(e => e.date));
  let cells = '';
  for (let i = 0; i < base.getDay(); i++) cells += '<span class="cal-d empty"></span>';
  const fireSet = ofensivaKeys();
  for (let d = 1; d <= days; d++){
    const start = new Date(y, m, d).getTime(), mn = mins(start, 0, start + 864e5);
    const key = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const lvl = mn === 0 ? 0 : mn < 30 ? 1 : mn < 60 ? 2 : mn < 120 ? 3 : 4;
    const today = start === sod() ? ' today' : '';
    const met = isStudyDay(new Date(y, m, d)) && mn >= dailyGoal();
    cells += `<span class="cal-d l${lvl}${today}${fireSet.has(key) ? ' fire-day' : ''}" data-act="calDay" data-d="${key}" title="${mn ? fmt(mn) + ' de estudo' : 'Sem estudo'}">${fireSet.has(key) ? `<span class="cal-fire" aria-label="Dia de ofensiva">${FLAME_ICON}</span>` : ''}${evDates.has(key) ? '<i class="cal-evm" aria-label="Evento"></i>' : ''}${d}${exDates.has(key) ? '<i class="cal-ex" aria-label="Prova ou prazo"></i>' : ''}</span>`;
  }
  const total = mins(new Date(y, m, 1).getTime(), 0, new Date(y, m + 1, 1).getTime());
  const legend = [0, 1, 2, 3, 4].map(l => `<i class="cal-d l${l}"></i>`).join('');
  return `<div class="card">
    <div class="row cal-head">
      <button class="btn icon ghost" data-act="calNav" data-v="-1" aria-label="Mês anterior">‹</button>
      <h2 class="sp cal-title">${base.toLocaleDateString('pt-BR', {month: 'long', year: 'numeric'})}</h2>
      <button class="btn icon ghost" data-act="calNav" data-v="1" aria-label="Próximo mês">›</button>
    </div>
    <div class="cal-grid cal-wk">${['D','S','T','Q','Q','S','S'].map(x => `<span>${x}</span>`).join('')}</div>
    <div class="cal-grid">${cells}</div>
    <div class="row cal-foot"><span>Estudo no mês: <strong>${fmt(total)}</strong></span><span class="cal-legend">menos ${legend} mais</span></div>
  </div>`;
}
function openDay(key){
  const [y, m, d] = key.split('-').map(Number);
  const start = new Date(y, m - 1, d).getTime(), end = start + 864e5;
  const title = new Date(y, m - 1, d).toLocaleDateString('pt-BR', {weekday: 'long', day: 'numeric', month: 'long'});
  const bySub = {};
  live(S.sessions).filter(x => x.ts >= start && x.ts < end).forEach(x => { const k = (subj(x.subj) || {}).name || 'Geral'; bySub[k] = (bySub[k] || 0) + (Number(x.min) || 0); });
  const studyHtml = Object.keys(bySub).length
    ? Object.entries(bySub).map(([n, v]) => `<div class="row" style="margin:6px 0"><span class="sp">${esc(n)}</span><span class="mut">${fmt(v)}</span></div>`).join('')
    : '<p class="mut" style="margin:6px 0">Nenhum estudo registrado neste dia.</p>';
  const exams = live(S.exams).filter(e => e.date === key);
  const examHtml = exams.map(e => `<div class="row" style="margin:6px 0"><span class="sp"><strong>${esc(e.title)}</strong>${e.subj ? ` <span class="mut">· ${esc((subj(e.subj) || {}).name || '')}</span>` : ''}</span></div>`).join('');
  const evs = live(S.events).filter(e => e.date === key).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  const evHtml = evs.map(e => `<div class="row" style="margin:6px 0"><span class="dot" style="background:var(--accent)"></span><span class="sp"><strong>${esc(e.title)}</strong>${e.time ? ` <span class="mut">· ${esc(e.time)}</span>` : ''}</span><button class="btn icon ghost" data-act="delEvent" data-id="${e.id}" aria-label="Remover evento">${ic('trash')}</button></div>`).join('');
  modal(`<div class="row" style="margin-bottom:8px"><h2 class="sp" style="text-transform:capitalize">${title}</h2><button class="btn icon ghost" data-act="close" aria-label="Fechar">${ic('x')}</button></div>
    <strong>Estudo</strong>${studyHtml}
    ${examHtml ? `<strong style="display:block;margin-top:10px">Provas</strong>${examHtml}` : ''}
    <strong style="display:block;margin-top:10px">Eventos</strong>${evHtml || '<p class="mut" style="margin:6px 0">Nenhum evento.</p>'}
    <div style="margin-top:14px"><button class="btn" data-act="evToggle">+ Adicionar evento</button></div>
    <div id="ev-form" hidden class="form-grid" style="margin-top:12px"><label class="fg">Evento<input id="ev-t" placeholder="Ex.: Aula de cálculo"></label><label class="fg">Horário (opcional)<input id="ev-h" type="time"></label><div class="fg fg-btn"><button class="btn primary" data-act="addEvent" data-d="${key}">Salvar evento</button></div></div>`);
}
function vStats(){
  const calendar = calHtml();
  const l = live(S.subjects), w = [];
  for (let i = 6; i >= 0; i--){ const d = sod() - i*864e5; w.push({l:['D','S','T','Q','Q','S','S'][new Date(d).getDay()], v:mins(d,0,d+864e5)}); }
  const mx = Math.max(1, ...w.map(x => x.v)), goal = Math.round(S.weekHours*60), wm = mins(wk());
  const data = l.map(s => ({l:s.name.slice(0,16), v:mins(0, s.id), c:s.c}));
  const mxd = Math.max(1, ...data.map(x => x.v));
  return `
  <div class="page-head"><h1>Calendário</h1><div class="actions"><button class="btn" data-act="csv">Exportar CSV</button><button class="btn primary" data-act="statsPdf">Baixar PDF</button></div></div>
   ${calendar}
   <h2 class="sec">Estatísticas</h2>
  <div class="card row" style="justify-content:space-around;text-align:center">
    <div><div class="stat" style="color:var(--accent-2)">${streak()}</div><span class="mut">dias seguidos</span></div>
    <div><div class="stat">${fmt(wm)}</div><span class="mut">de ${fmt(goal)} na semana</span></div>
  </div>
  <div class="card"><h2>Últimos 7 dias</h2>
    <svg viewBox="0 0 320 130" width="100%" role="img" aria-label="Minutos estudados por dia">
      <defs><linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#20B2D6"/><stop offset="1" stop-color="#0E7C9A"/></linearGradient></defs>
      ${w.map((x,i) => { const h = x.v/mx*78; return `<rect x="${i*45+8}" y="${94-h}" width="30" height="${h}" rx="10" fill="${x.v?'url(#gb)':'var(--line)'}"/><text x="${i*45+23}" y="118" font-size="11" text-anchor="middle" fill="var(--muted)">${x.l}</text>${x.v?`<text x="${i*45+23}" y="${88-h}" font-size="10" text-anchor="middle" fill="var(--ink)">${fmt(x.v)}</text>`:''}`; }).join('')}
    </svg>
  </div>
  <div class="card"><h2>Horas por matéria</h2>
    ${data.length ? `<svg viewBox="0 0 320 ${data.length*34}" width="100%">${data.map((d,i) => { const y = i*34, bw = Math.max(4, 180*d.v/mxd); return `<text x="0" y="${y+17}" font-size="12.5" fill="var(--ink)">${esc(d.l)}</text><rect x="110" y="${y+3}" width="${bw}" height="22" rx="11" fill="${d.c}"/><text x="${118+bw}" y="${y+18}" font-size="11.5" fill="var(--muted)">${fmt(d.v)}</text>`; }).join('')}</svg>` : '<p class="mut">Cadastre matérias e conclua uma sessão para ver o gráfico.</p>'}
  </div>`;
}
function modal(h){ const m = $('#modal'); m.innerHTML = `<div role="dialog" aria-modal="true">${h}</div>`; m.classList.add('on'); }
function close(){ $('#modal').classList.remove('on'); ed = null; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') close(); });
function noteView(n){
  const sj = subj(n.subj);
  const body = (n.blocks || []).map(b => {
    const x = esc(b.x);
    if (b.t === 'h') return `<h3 class="nv-h">${x}</h3>`;
    if (b.t === 'todo') return `<div class="nv-todo${b.done ? ' done' : ''}"><span aria-hidden="true">${b.done ? '☑' : '☐'}</span><span>${x}</span></div>`;
    if (b.t === 'quote') return `<blockquote class="nv-q">${x}</blockquote>`;
    return `<p class="nv-p">${x}</p>`;
  }).join('') || '<p class="mut">Esta nota está vazia.</p>';
  modal(`<div class="row" style="margin-bottom:6px"><span class="mut sp">${sj ? `<span class="dot" style="background:${sj.c};margin-right:6px"></span>${esc(sj.name)}` : 'Geral'}${n.topic ? ' · ' + esc(n.topic) : ''}</span><button class="btn icon ghost" data-act="close" aria-label="Fechar">${ic('x')}</button></div>
    <h2 class="nv-t">${esc(n.title || 'Sem título')}</h2>
    <div class="nv-body">${body}</div>
    <div class="row nv-acts"><button class="btn primary" data-act="noteEdit" data-id="${n.id}">${ic('note')} Editar</button><button class="btn danger" data-act="noteDel" data-id="${n.id}">${ic('trash')} Excluir</button><button class="btn" data-act="close">Fechar</button></div>`);
}
function noteModal(){
  const bt = {h:'Título', p:'Texto', todo:'Tarefa', quote:'Destaque'};
  modal(`
    <div class="row" style="margin-bottom:6px"><h2 class="sp">${ed.isNew ? 'Nova nota' : 'Editar nota'}</h2><button class="btn icon ghost" data-act="close" aria-label="Fechar">${ic('x')}</button></div>
    <input data-b="title" placeholder="Título da nota" value="${esc(ed.title)}" style="width:100%;font-family:var(--serif);font-size:20px;font-weight:600">
    <div class="row" style="margin-top:10px"><select data-b="subj" aria-label="Matéria">${subOpts(ed.subj,'Geral')}</select><input data-b="topic" placeholder="Tópico" value="${esc(ed.topic)}" class="sp" aria-label="Tópico"></div>
    <div style="margin-top:8px">${ed.blocks.map((b,i) => `
      <div class="blk">
        ${b.t==='todo' ? `<input type="checkbox" data-bd="${i}" ${b.done?'checked':''} aria-label="Concluída" style="margin-top:12px;accent-color:var(--accent)">` : ''}
        ${b.t==='h' || b.t==='todo' ? `<input type="text" data-bi="${i}" value="${esc(b.x)}" placeholder="${bt[b.t]}" ${b.t==='h'?'style="font-family:var(--serif);font-weight:600;font-size:18px"':''}>`
          : `<textarea data-bi="${i}" rows="2" placeholder="${bt[b.t]}" class="${b.t==='quote'?'quote':''}">${esc(b.x)}</textarea>`}
        <button class="btn icon ghost" data-act="delBlock" data-v="${i}" aria-label="Remover bloco">${ic('x')}</button>
      </div>`).join('')}</div>
    <div class="row" style="margin:10px 0">${Object.entries(bt).map(([k,v]) => `<button class="btn" data-act="addBlock" data-v="${k}">${ic('plus')} ${v}</button>`).join('')}</div>
    <label style="display:flex;gap:10px;align-items:center;color:var(--ink);margin-top:14px"><input type="checkbox" data-b="review" ${ed.review?'checked':''} style="accent-color:var(--accent)"> Revisão espaçada (1, 7 e 30 dias)</label>
    <div class="row" style="margin-top:18px"><button class="btn primary" data-act="saveNote">Salvar</button><button class="btn" data-act="close">Cancelar</button><span class="sp"></span>${ed.isNew ? '' : `<button class="btn danger" data-act="delNote">${ic('trash')} Excluir</button>`}</div>`);
}
const guestField = () => `<label for="p-name-g">Nome de exibição</label><input id="p-name-g" value="Guest" readonly style="opacity:.75"><div class="note" style="margin-top:8px">Crie uma conta para alterar o nome de usuário. É rápido! <button class="link" data-act="goSignup">Criar conta</button></div>`;
function vProfile(){
  const p = {...S.profile, weekly:S.weekHours};
  const f = (l, k, t = 'text') => `<label for="p-${k}">${l}</label><input id="p-${k}" data-p="${k}" type="${t}" value="${esc(p[k])}">`;
  const inAccount = inAcc();
  return `
    <div class="row" style="margin-bottom:8px"><h2 class="sp">Perfil e conta</h2><button class="btn icon ghost" data-act="tab" data-v="dash" aria-label="Voltar">${ic('x')}</button></div>
    <div class="row" style="margin-bottom:6px"><div class="avatar" style="width:64px;height:64px">${p.photo ? `<img src="${esc(p.photo)}" alt="">` : ic('user','lg')}</div>
      <div class="sp"><strong>${esc(p.name || 'Sem nome')}</strong><div class="mut">${inAccount ? esc(p.email) : 'Uso sem conta, somente neste dispositivo'}</div></div>
      <span class="mut" id="st"></span></div>
    <label for="photo">Foto de perfil</label>${inAcc() ? '<input id="photo" type="file" accept="image/*" data-act="photo">' : '<p class="mut">Crie uma conta para trocar a foto de perfil.</p>'}
    ${inAcc() ? f('Nome de exibição','name') : guestField()}${inAcc() ? f('Apelido ou nome social','nick') : ''}${f('E-mail','email','email')}${f('Curso, exame ou objetivo','goal')}${tzField()}${f('Meta semanal (horas)','weekly','number')}
    <div class="row" style="margin-top:14px"><div class="sp"><label for="pomo">Foco (min)</label><input id="pomo" data-pr="pomo" type="number" min="1" value="${S.prefs.pomo}"></div><div class="sp"><label for="brk">Pausa (min)</label><input id="brk" data-pr="brk" type="number" min="1" value="${S.prefs.brk}"></div></div>
    <label style="display:flex;gap:10px;align-items:center;color:var(--ink);margin-top:14px"><input type="checkbox" data-pr="dark" ${S.prefs.dark?'checked':''} style="accent-color:var(--accent)"> Modo escuro</label>
    ${inAccount ? `<h2 style="margin-top:22px">Sincronização</h2>
      <div class="row" style="margin-top:12px"><button class="btn" data-act="sync">${ic('sync')} Sincronizar agora</button><span class="mut" id="ss"></span></div>` : ''}
    <div class="row" style="margin-top:22px">
      <button class="btn primary" data-act="saveProf">Salvar</button>
      ${inAccount ? `<button class="btn" data-act="logoutAsk">${ic('logout')} Sair da conta</button><button class="btn danger" data-act="delAccount">Excluir minha conta</button>` : `<button class="btn" data-act="toLogin">${ic('cloud')} Criar conta ou entrar</button>`}
    </div>
    <p class="mut" data-act="ver" style="text-align:center;margin-top:22px;user-select:none">${VER}</p>`;
}
function bkModal(){
  modal(`
    <div class="row" style="margin-bottom:6px"><h2 class="sp">Backup</h2><button class="btn icon ghost" data-act="close" aria-label="Fechar">${ic('x')}</button></div>
    <p class="mut">Exporta ou restaura todos os seus dados em um arquivo .json.</p>
    <div class="row" style="margin-top:14px"><button class="btn primary" data-act="exp">Exportar backup (.json)</button></div>
    <label for="imp">Importar backup (.json)</label><input id="imp" type="file" accept=".json,application/json" data-act="imp">
    <div class="row" style="margin-top:18px"><button class="btn" data-act="swdl">Baixar sw.js (uso offline)</button></div>`);
}
const notifKey = () => 'pt-notif-ask:' + S.profile.owner;
let notifIv = null;
function notifTick(){
  if (!inAcc() || !S.profile.owner) return;
  const k = notifKey();
  if (localStorage.getItem(k) || localStorage.getItem(k + ':shown')) { clearInterval(notifIv); return; }
  if (!localStorage.getItem(k + ':start')) localStorage.setItem(k + ':start', String(Date.now()));
  if (Date.now() - Number(localStorage.getItem(k + ':start')) < 60000) return;
  if (tab === 'onboard' || tourI >= 0 || $('#modal').classList.contains('on')) return;
  localStorage.setItem(k + ':shown', '1');
  clearInterval(notifIv);
  modal(`<h2>Quer lembretes de estudo?</h2><p class="mut">Te aviso às ${String(S.prefs.notifHour || 12).padStart(2, '0')}:00 o que estudar no dia. Você pode mudar isso depois em Preferências.</p>
    <div class="row" style="justify-content:flex-end;gap:8px;margin-top:14px"><button class="btn ghost" data-act="notifNo">Não, obrigado</button><button class="btn primary" data-act="notifYes">Sim, quero</button></div>`);
}
function notifStart(){ clearInterval(notifIv); notifIv = setInterval(notifTick, 3000); notifTick(); }
let vc = 0, vt;
const A = {
  menu(){ const d = $('#drawer'); if (d.classList.contains('on')) closeDrawer(); else d.classList.add('on'); const b = $('#top [data-act=menu]'); if (b) b.setAttribute('aria-expanded', d.classList.contains('on')); },
  reduce(){ S.prefs.reduce = !motionOff(); S.prefs.updatedAt = now(); save(); render(); },
  sound(){ S.prefs.sound = S.prefs.sound === false; S.prefs.updatedAt = now(); save(); render(); },
  theme(t){ fromPanel(t, () => { S.prefs.dark = !S.prefs.dark; S.prefs.updatedAt = now(); save(); render(); }); },
  support(t){ if (t.dataset.s === 'tour'){ closeDrawer(); tourBegin(); return; } sup = t.dataset.s; fromPanel(t, () => { tab = 'support'; render(); }); },
  addExam(){
    const t = $('#ex-t').value.trim(), d = $('#ex-d').value;
    if (!t || !d) return toast('Preencha o nome e a data, por favor!');
    S.exams.push({id: rid(), subj: $('#ex-s').value, title: t, date: d, updatedAt: now(), del: false});
    save(); render(); toast('Prazo adicionado!');
  },
  delExam(t){ const e = S.exams.find(x => x.id === t.dataset.id); if (e){ e.del = true; e.updatedAt = now(); save(); render(); } },
  addCard(){
    const f = $('#cd-f').value.trim().slice(0, 600), b = $('#cd-b').value.trim().slice(0, 1200);
    if (!f || !b) return toast('Preencha a pergunta e a resposta!');
    S.cards.push({id: rid(), subj: $('#cd-s').value, front: f, back: b, due: 0, ivl: 0, ef: 2.5, reps: 0, updatedAt: now(), del: false});
    save(); render(); toast('Cartão criado!');
  },
  delCard(t){ const c = S.cards.find(x => x.id === t.dataset.id); if (c){ c.del = true; c.updatedAt = now(); save(); render(); } },
  review(){ window.scrollTo(0, 0); const base = dueCards().length ? dueCards() : live(S.cards); if (!base.length) return; rv = base.map(c => c.id).sort(() => Math.random() - .5); flipped = false; render(); },
  planStart(t){
    const sid = t.dataset.s || ''; T.subj = sid; T.mode = 'count';
    const s = subj(sid), rest = s ? Math.max(0, alloc(s) - mins(wk(), s.id)) : 0;
    if (rest > 0) S.prefs.cd = Math.min(720, Math.round(rest));
    T.phase = 'focus'; reset(); save(); tab = 'dash'; render();
  },
  reviewOne(t){ window.scrollTo(0, 0); rv = [t.dataset.id]; flipped = false; render(); },
  planStartDay(t){
    const sid = t.dataset.s || '', m = Number(t.dataset.m) || 0;
    T.subj = sid; T.mode = 'count';
    if (m > 0) S.prefs.cd = Math.min(720, m);
    T.phase = 'focus'; reset(); save(); tab = 'dash'; render();
  },
  notif(){ S.prefs.notif = S.prefs.notif === false; S.updatedAt = now(); save(); render(); },
  cycleNotifHour(){ const hs = [8, 10, 12, 14, 16, 18, 20]; const cur = S.prefs.notifHour || 12; S.prefs.notifHour = hs[(hs.indexOf(cur) + 1) % hs.length]; S.updatedAt = now(); save(); render(); },
  notifYes(){
    S.prefs.notif = true; S.updatedAt = now(); save();
    localStorage.setItem(notifKey(), 'yes'); close();
    if (typeof notifInit === 'function') notifInit().then(notifDaily);
  },
  notifNo(){ S.prefs.notif = false; S.updatedAt = now(); save(); localStorage.setItem(notifKey(), 'no'); close(); },
  tourStart(){ close(); tourBegin(); },
  tourSkip(){ localStorage.setItem(tourKey(), 'skipped'); close(); },
  tourNext(){ tourNextStep(); },
  tourPrev(){ tourPrevStep(); },
  tourEnd(){ tourEnd(); },
  tourReplay(){ closeDrawer(); tourBegin(); },
  cardToggle(){ cdOpen = !cdOpen; cdEdit = null; render(); },
  subjMenu(){
    const all = live(S.cards), gk = c => c.subj || 'geral';
    const counts = new Map(); all.forEach(c => counts.set(gk(c), (counts.get(gk(c)) || 0) + 1));
    const order = [...live(S.subjects).map(x => x.id), 'geral'].filter(k => counts.has(k));
    const rows = order.map(k => {
      const x = k === 'geral' ? null : subj(k);
      return `<button class="subj-pick" data-act="jumpSub" data-id="${k}"><span class="dot" style="background:${x ? x.c : 'var(--muted)'}"></span><span class="sp">${esc(x ? x.name : 'Geral')}</span><span class="mut">${counts.get(k)}</span></button>`;
    }).join('');
    modal(`<div class="row" style="margin-bottom:8px"><h2 class="sp" style="margin:0">Matérias</h2><button class="btn icon ghost" data-act="close" aria-label="Fechar">${ic('x')}</button></div><div class="subj-list">${rows}</div>`);
  },
  jumpSub(t){
    close();
    const el = document.getElementById('sub-' + t.dataset.id);
    if (el) requestAnimationFrame(() => {
      const y0 = window.scrollY, y1 = Math.max(0, el.getBoundingClientRect().top + y0 - 12);
      const dist = y1 - y0, dur = Math.min(900, Math.max(380, Math.abs(dist) * 0.45)), t0 = performance.now();
      const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const step = now => {
        const t = Math.min(1, (now - t0) / dur);
        window.scrollTo(0, y0 + dist * ease(t));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  },
  editCard(t){
    const c = S.cards.find(x => x.id === t.dataset.id); if (!c) return;
    cdEdit = c.id; cdOpen = false;
    modal(`<div class="row" style="margin-bottom:8px"><h2 class="sp" style="margin:0">Editar cartão</h2><button class="btn icon ghost" data-act="cancelCard" aria-label="Fechar">${ic('x')}</button></div>
      <select id="ce-s" aria-label="Matéria">${subOpts(c.subj, 'Geral')}</select>
      <label for="ce-f">Pergunta</label><textarea id="ce-f" rows="2" maxlength="600">${esc(c.front)}</textarea>
      <label for="ce-b">Resposta</label><textarea id="ce-b" rows="2" maxlength="1200">${esc(c.back)}</textarea>
      <div class="row" style="margin-top:12px"><button class="btn primary" data-act="saveCard" data-id="${c.id}">Salvar alterações</button><button class="btn ghost" data-act="cancelCard">Cancelar</button></div>`);
  },
  cancelCard(){ cdEdit = null; cdOpen = false; close(); render(); },
  saveCard(t){
    const c = S.cards.find(x => x.id === t.dataset.id); if (!c) return;
    const f = ($('#ce-f') || $('#cd-f')).value.trim().slice(0, 600), b = ($('#ce-b') || $('#cd-b')).value.trim().slice(0, 1200);
    if (!f || !b) return toast('Preencha a pergunta e a resposta!');
    c.front = f; c.back = b; c.subj = ($('#ce-s') || $('#cd-s')).value; c.updatedAt = now();
    cdEdit = null; cdOpen = false; save(); close(); render(); toast('Cartão atualizado!');
  },
  unflip(){ flipped = false; const i = document.querySelector('.flip-inner'); if (i) i.classList.remove('on'); else render(); },
  flipToggle(){ if (performance.now() - (window.reviewDragEnd ? window.reviewDragEnd() : 0) < 300) return; flipped = !flipped; const i = document.querySelector('.flip-inner'); if (i) i.classList.toggle('on', flipped); else render(); },
  flip(){ flipped = true; const i = document.querySelector('.flip-inner'); if (i) i.classList.add('on'); else render(); },
  endReview(){ window.scrollTo(0, 0); rv = null; render(); },
  grade(t){
    const c = S.cards.find(x => x.id === rv[0]), ok = t.dataset.q === '2';
    c.ef = ok ? Math.min(3, c.ef + .05) : Math.max(1.3, c.ef - .2);
    c.ivl = ok ? (c.reps ? Math.max(1, Math.round(c.ivl * c.ef)) : 1) : 1;
    c.reps = ok ? c.reps + 1 : 0;
    c.due = now() + c.ivl * 864e5; c.updatedAt = now();
    window.scrollTo(0, 0); rv.shift(); flipped = false; if (!rv.length) rv = null;
    save(); render();
  },
  print(){ window.print(); },
  csv(){
    const rows = [['data','materia','minutos','modo'], ...live(S.sessions).map(x => [new Date(x.ts).toLocaleDateString('pt-BR'), (subj(x.subj) || {}).name || 'Geral', x.min, x.mode])];
    const txt = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + txt], {type: 'text/csv'}));
    a.download = 'estudos-' + new Date().toISOString().slice(0, 10) + '.csv'; a.click();
  },
  legalModal(){ modal(`<div class="row" style="margin-bottom:8px"><h2 class="sp">Termos e privacidade</h2><button class="btn icon ghost" data-act="close" aria-label="Fechar">${ic('x')}</button></div>
    ${txHtml('terms')}${txHtml('privacy')}`); },
  fpStart(){ transition(() => { recOn = true; recStep = 1; recMsg = ''; render(); }, {ms: 1500}); },
  recBack(){ transition(() => { recOn = false; render(); }, {ms: 1500}); },
  async fpSend(){
    if (recBusy) return;
    const e = $('#fp-e').value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) { recMsg = 'Digite um e-mail válido.'; return render(); }
    recBusy = true; recMsg = 'Enviando…'; render();
    try { await fpPost('forgot-password', {email: e}); fpEmail = e; recStep = 2; recMsg = 'Se o e-mail estiver cadastrado, o código foi enviado. Confira a caixa de spam.'; }
    catch (err) { recMsg = err instanceof TypeError ? 'Não foi possível conectar ao servidor. Verifique sua internet e tente de novo.' : err.message; }
    recBusy = false; render();
  },
  async fpVerify(){
    if (recBusy) return;
    const code = $('#fp-c').value.trim();
    recBusy = true; recMsg = 'Verificando…'; render();
    try { await fpPost('verify-reset-code', {email: fpEmail, code}); fpCode = code; recStep = 3; recMsg = ''; }
    catch (err) { recMsg = err instanceof TypeError ? 'Não foi possível conectar ao servidor.' : err.message; }
    recBusy = false; render();
  },
  async fpReset(){
    if (recBusy) return;
    const pass = $('#fp-p').value;
    recBusy = true; recMsg = 'Salvando…'; render();
    try { await fpPost('reset-password', {email: fpEmail, code: fpCode, password: pass});
      recBusy = false; recMsg = '';
      transition(() => { recOn = false; render(); }, {ms: 1500}); toast('Senha criada! Entre com seu e-mail e a nova senha.');
    } catch (err) { recMsg = err instanceof TypeError ? 'Não foi possível conectar ao servidor.' : err.message; recBusy = false; render(); }
  },
  authTab(t){
    authKind = t.dataset.v;
    const card = t.closest('.card');
    card.querySelectorAll('[data-act=authTab]').forEach(b => b.classList.toggle('on', b === t));
    card.querySelector('#s-name').hidden = authKind !== 'signup';
    card.querySelector('#s-age-wrap').hidden = authKind !== 'signup';
    card.querySelector('#s-go').textContent = authKind === 'signup' ? 'Criar conta' : 'Entrar';
    card.querySelector('#s-err').hidden = true;
  },
  async siteSubmit(t){
    if (!acceptTerms()) return;
    const card = t.closest('.card');
    const email = card.querySelector('#s-email').value.trim(), pass = card.querySelector('#s-pass').value, name = card.querySelector('#s-name').value.trim();
    const err = card.querySelector('#s-err');
    const show = m => { err.textContent = m; err.hidden = false; };
    if (authKind === 'signup' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return show('Digite um e-mail válido.');
    if (!pass) return show('Digite sua senha.');
    const age = card.querySelector('#s-age') ? card.querySelector('#s-age').value : '';
    if (authKind === 'signup' && !age) return show('Escolha sua faixa etária para criar a conta.');
    if (authKind === 'signup' && pass.length < 8) return show('A senha precisa ter pelo menos 8 caracteres.');
    t.disabled = true;
    try { await siteAuth(authKind === 'signup' ? 'register' : 'login', {email, password: pass, name, terms: termsAccepted(), ageRange: age}); }
    catch (e) { show(e.message); }
    finally { t.disabled = false; }
  },
  calDay(t){ openDay(t.dataset.d); },
  evToggle(){ const f = $('#ev-form'); if (f){ f.hidden = !f.hidden; if (!f.hidden) $('#ev-t').focus(); } },
  addEvent(t){
    const title = $('#ev-t').value.trim();
    if (!title) return toast('Qual é o evento?');
    const key = t.dataset.d;
    S.events.push({id: rid(), date: key, title, time: $('#ev-h').value, updatedAt: now(), del: false});
    save(); render(); openDay(key); toast('Evento adicionado!');
  },
  delEvent(t){
    const e = S.events.find(x => x.id === t.dataset.id);
    if (e){ e.del = true; e.updatedAt = now(); save(); render(); openDay(e.date); }
  },
  doneClose(){ doneCard = null; render(); },
  obNext(){
    readOb();
    if (obStep === 2 && !obData.a) return toast('Escolha sua faixa etária para continuar.');
    obStep = Math.min(4, obStep + 1); render();
  },
  obBack(){ readOb(); obStep = Math.max(1, obStep - 1); render(); },
  obFinish(){
    readOb(); obStep = 5; render();
    let i = 0; const msg = setInterval(() => { const el = $('#ob-msg'); if (!el) return clearInterval(msg); el.textContent = OB_MSGS[(++i) % OB_MSGS.length]; }, 1100);
    setTimeout(() => { clearInterval(msg); applyOb(); }, 3300);
  },
  goSignup(){
    transition(() => { S.profile.mode = ''; render(); }, {ms: 1500});
    setTimeout(() => document.querySelector('[data-act="authTab"][data-v="signup"]')?.click(), 1900);
  },
  obSkip(){ obStep = 0; render(); },
  obAgeOnly(){
    const el = $('#ob-a0'); if (el) obData.a = el.value;
    if (!obData.a) return toast('A faixa etária é obrigatória.');
    applyOb();
  },
  consentSet(t){ localStorage.setItem(CONSENT_KEY, t.dataset.v); render(); },
  cookiesReset(){ localStorage.removeItem(CONSENT_KEY); render(); },
  fold(t){
    // Abrir: curva de início rápido e fim devagar. Fechar: início devagar e fim rápido (suave).
    const k = t.dataset.k, f = S.prefs.fold || {}, wasFolded = !!f[k];
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const card = t.closest('.card'), wrap = card && card.querySelector('.fold-wrap');
    t.setAttribute('aria-expanded', String(wasFolded));
    if (wasFolded){
      S.prefs.fold = {...f, [k]: false}; S.prefs.updatedAt = now(); save(); render();
      const nw = document.querySelector(`[data-act="fold"][data-k="${k}"]`)?.closest('.card')?.querySelector('.fold-wrap');
      if (nw && !reduce) animateFold(nw, true);
    } else {
      t.querySelector('.chev')?.classList.remove('open');
      const done = () => { S.prefs.fold = {...(S.prefs.fold || {}), [k]: true}; S.prefs.updatedAt = now(); save(); render(); };
      if (wrap && !reduce) animateFold(wrap, false, done); else done();
    }
  },
  planAdd(){
    const desc = $('#pl-d').value.trim(), subjId = $('#pl-s').value;
    if (!desc) return toast('Descreva o que vai estudar hoje!');
    S.events.push({id: rid(), date: todayKey(), title: desc, subj: subjId, time: '', kind: 'plan', updatedAt: now(), del: false});
    save(); render(); toast('Plano salvo no calendário!');
  },
  planDel(t){ const e = S.events.find(x => x.id === t.dataset.id); if (e){ e.del = true; e.updatedAt = now(); save(); render(); } },
  prodPage(t){ fromPanel(t, () => { tab = 'products'; render(); }); },
  clPage(t){ fromPanel(t, () => { tab = 'changelog'; render(); }); },
  prodOpen(t){ const id = t.dataset.id; trackEv(id, 'click', tab); transition(() => { prodId = id; tab = 'product'; render(); }); },
  async delAccount(){
    if (!(await askConfirm('Excluir sua conta?', 'Seus dados no servidor serão apagados e não dá para desfazer.'))) return;
    if (!(await askConfirm('Tem certeza?', 'Esta ação é definitiva.'))) return;
    const u = (S.profile.syncUrl || SYNC_URL || '').replace(/\/$/, '');
    try {
      const r = await fetch(u + '/account/delete', {method: 'POST', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify({idToken: S.profile.idToken})});
      if (!r.ok) { const er = await r.json().catch(() => ({})); throw new Error(er.error || 'falhou'); }
    } catch (e) { return toast(e.message && e.message !== 'falhou' ? e.message : 'Não foi possível excluir agora. Tente de novo.'); }
    S = {...def(), prefs: S.prefs}; save();
    transition(() => { tab = 'profile'; render(); }, {ms: 1500});
    toast('Sua conta foi excluída.');
  },
  askYes(){ const r = askRes; askRes = null; close(); if (r) r(true); },
  askNo(){ const r = askRes; askRes = null; close(); if (r) r(false); },
  prodKind(t){ prodKind = t.dataset.v; render(); },
  prodSort(t){ prodSort = t.dataset.v; render(); },
  prodFilterOpen(){ prodPanelOpen = !prodPanelOpen; render(); },
  prodFilt(t){ const v = t.dataset.v; prodFilt = prodFilt.includes(v) ? prodFilt.filter(x => x !== v) : [...prodFilt, v]; render(); },
  prodFiltClear(){ prodFilt = []; render(); },
  installNow(){
    if (deferredInstall){ deferredInstall.prompt(); deferredInstall.userChoice.then(c => { if (c.outcome === 'accepted') localStorage.setItem('pt-install', 'ignored'); deferredInstall = null; }); }
    close();
  },
  installLater(){ localStorage.setItem('pt-install', 'later'); close(); },
  installIgnore(){ localStorage.setItem('pt-install', 'ignored'); close(); },
  wsOpen(t){ ensureWs(); transition(() => { wsSwitch(t.dataset.id); tab = 'dash'; render(); }, {ms: 1500}); },
  wsHome(){ closeDrawer(); transition(() => { tab = 'spaces'; render(); }, {ms: 1500}); },
  wsNew(){
    if (!inAcc()){
      ensureWs();
      if (S.ws.list.length >= wsMax()) return toast('Limite de ' + wsMax() + ' espaços.');
      S.ws.list.push({id: 's' + Date.now().toString(36), name: autoName(), data: blankSec()});
      S.ws.at = now(); save(); render(); return;
    }
    wsNameModal('');
  },
  wsRename(t){ if (guestRenameBlock()) return; wsNameModal(t.dataset.id); },
  wsSave(t){
    const name = ($('#ws-name').value || '').trim().slice(0, 40);
    ensureWs();
    const id = t.dataset.id;
    S.ws.at = now();
    if (id){ const e = S.ws.list.find(x => x.id === id); if (e) e.name = name || e.name; }
    else {
      if (S.ws.list.length >= wsMax()) return toast('Limite de ' + wsMax() + ' espaços.');
      S.ws.list.push({id: 's' + Date.now().toString(36), name: name || autoName(), data: blankSec()});
    }
    save(); close(); render();
  },
  wsDelete(t){ askConfirm('Excluir espaço?', 'Os dados deste espaço serão apagados.').then(ok => { if (ok) wsRemove(t.dataset.id); }); },
  wsMon(t){ wsMonOff += Number(t.dataset.v); render(); },
  wsDay(t){ wsDayModal(t.dataset.d); },
  calNav(t){ calOff += +t.dataset.v; render(); },
  tab(t){
    const go = () => { tab = t.dataset.v; sfx('tick'); render(); };
    const leavingSecondary = ['support', 'profile', 'onboard', 'products', 'changelog', 'product'].includes(tab);   // sair de Termos, Conta, Perfil etc.
    (t.closest('#view') || leavingSecondary) ? transition(go) : go();
  },
  day(t){
    const d = +t.dataset.v, on = days();
    const next = on.includes(d) ? on.filter(x => x !== d) : [...on, d];
    if (!next.length) return toast('Escolha pelo menos um dia de estudo!');
    S.prefs.days = next; S.prefs.updatedAt = now(); save(); render();
  },
  mode(t){ if (el() >= 6e4 && T.mode !== 'brk' && (T.mode !== 'pomo' || T.phase === 'focus')) rec(el()/6e4); T.mode = t.dataset.v; T.phase = 'focus'; reset(); render(); },
  start(){ T.t0 = now(); T.run = true; sfx('start'); render(); },
  pause(){ T.acc = el(); T.run = false; render(); },
  finish(){
    const m = el()/6e4;
    const wasOver = T.ov && T.mode === 'pomo' && T.phase === 'focus';
    if (T.mode !== 'pomo' || T.phase === 'focus') rec(m);
    if (m >= 1) toast(`Sessão de ${fmt(Math.round(m))} registrada. Bom trabalho!`);
    reset(); T.phase = wasOver ? 'break' : 'focus'; sfx('done'); render();
  },
  addSub(){
    const n = $('#sn').value.trim(); if (!n) return toast('Qual é o nome da matéria?');
    S.subjects.push({id:uid(), name:n, w:+$('#sw').value, c:subColor || COLORS[S.subjects.length % COLORS.length], updatedAt:now()});
    subColor = null; save(); render();
  },
  pickColor(t){
    subColor = t.dataset.c;
    document.querySelectorAll('.swc').forEach(b => { const on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  },
  editSub(t){
    const s = S.subjects.find(x => x.id === t.dataset.id); if (!s) return;
    esColor = s.c;
    modal(`<div class="row" style="margin-bottom:8px"><h2 class="sp" style="margin:0">Editar matéria</h2><button class="btn icon ghost" data-act="close" aria-label="Fechar">${ic('x')}</button></div>
      <label for="es-n">Nome</label><input id="es-n" value="${esc(s.name)}" maxlength="40">
      <label for="es-w">Peso</label><select id="es-w">${[1,2,3,4,5].map(n => `<option value="${n}" ${n===s.w?'selected':''}>Peso ${n}</option>`).join('')}</select>
      <label>Cor</label>
      <div class="swc-row" role="radiogroup" aria-label="Cor da matéria">${COLORS.map(c => `<button type="button" class="swc ${c === s.c ? 'on' : ''}" data-act="pickEditColor" data-c="${c}" style="background:${c}" role="radio" aria-checked="${c === s.c}" aria-label="Cor ${c}"></button>`).join('')}</div>
      <div class="row" style="margin-top:12px"><button class="btn primary" data-act="saveSub" data-id="${s.id}">Salvar</button><button class="btn ghost" data-act="close">Cancelar</button></div>`);
  },
  pickEditColor(t){
    esColor = t.dataset.c;
    document.querySelectorAll('#modal .swc').forEach(b => { const on = b === t; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  },
  saveSub(t){
    const s = S.subjects.find(x => x.id === t.dataset.id); if (!s) return;
    const n = $('#es-n').value.trim(); if (!n) return toast('Qual é o nome da matéria?');
    s.name = n.slice(0, 40); s.w = +$('#es-w').value; s.c = esColor || s.c; s.updatedAt = now();
    esColor = null; save(); close(); render(); toast('Matéria atualizada!');
  },
  delSub(t){ const s = S.subjects.find(x => x.id === t.dataset.id); s.del = true; s.updatedAt = now(); save(); render(); },
  newNote(){ ed = {isNew:1, id:uid(), title:'', subj:filt.s, topic:'', blocks:[{t:'p', x:''}], review:false}; noteModal(); },
  note(t){ const n = S.notes.find(x => x.id === t.dataset.id); if (n) noteView(n); },
  noteEdit(t){ const n = S.notes.find(x => x.id === t.dataset.id); if (!n) return; ed = {...n, blocks:n.blocks.map(b => ({...b})), review:!!n.rev}; noteModal(); },
  noteDel(t){ if (!confirm('Excluir esta nota?')) return; const o = S.notes.find(x => x.id === t.dataset.id); if (o){ o.del = true; o.updatedAt = now(); } save(); close(); render(); },
  addBlock(t){ ed.blocks.push({t:t.dataset.v, x:''}); noteModal(); },
  delBlock(t){ ed.blocks.splice(+t.dataset.v, 1); noteModal(); },
  saveNote(){
    let o = S.notes.find(x => x.id === ed.id);
    if (!o){ o = {id:ed.id, rev:null}; S.notes.push(o); }
    Object.assign(o, {title:ed.title, subj:ed.subj, topic:ed.topic, blocks:ed.blocks, updatedAt:now(), del:false});
    if (ed.review && !o.rev) o.rev = {base:now(), done:[]};
    if (!ed.review) o.rev = null;
    save(); close(); render();
  },
  delNote(){ const o = S.notes.find(x => x.id === ed.id); o.del = true; o.updatedAt = now(); save(); close(); render(); },
  revok(t){ const n = S.notes.find(x => x.id === t.dataset.id); n.rev.done.push(+t.dataset.v); n.updatedAt = now(); save(); render(); },
  profile(t){ transition(() => { tab = 'profile'; render(); }); },
  close,
  saveProf(){
    S.profile.updatedAt = now();
    if (!S.profile.mode) S.profile.mode = 'local';
    save(); close(); render(); toast('Perfil salvo!');
  },
  local(){ if (!acceptTerms()) return; if (inAcc()) { const g = localStorage.getItem('estudo.guest'); S = {...(g ? JSON.parse(g) : def()), prefs: S.prefs}; } S.profile = {...S.profile, mode: 'local', name: 'Guest', nick: '', email: '', photo: '', owner: ''}; save(); transition(() => { tab = 'spaces'; render(); }, {ms: 1500}); },
  toLogin(){ close(); S.profile.mode = ''; localStorage.setItem(K, JSON.stringify(S)); render(); },
  logoutAsk(){
    const off = !navigator.onLine;
    askConfirm('Sair da conta?', off ? 'Tem certeza que quer sair? Você não poderá mais acessar a conta estando offline.' : 'Seus dados continuam salvos na conta. Você pode entrar de novo quando quiser.').then(ok => { if (ok) A.logout(); });
  },
  logout(){ siteRevoke(); try { google.accounts.id.disableAutoSelect(); } catch (e) {} closeDrawer(); S = {...def(), prefs: S.prefs}; S.profile.updatedAt = now(); localStorage.setItem(K, JSON.stringify(S)); close(); transition(() => render()); toast('Você saiu da conta. Até logo!'); },
  sync(){ S.profile.updatedAt = now(); sync(false); },
  ver(){ clearTimeout(vt); if (++vc >= 5){ vc = 0; bkModal(); } else vt = setTimeout(() => vc = 0, 1500); },
  exp(){
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(pub(),null,1)], {type:'application/json'}));
    a.download = 'estudo-backup-' + new Date().toISOString().slice(0,10) + '.json'; a.click();
  },
  swdl(){ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([SW], {type:'text/javascript'})); a.download = 'sw.js'; a.click(); },
  photo(t){
    const f = t.files[0]; if (!f) return;
    const im = new Image();
    im.onload = () => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const x = c.getContext('2d'), s = Math.min(im.width, im.height);
      x.drawImage(im, (im.width-s)/2, (im.height-s)/2, s, s, 0, 0, 128, 128);
      S.profile.photo = c.toDataURL('image/jpeg', .8); S.profile.updatedAt = now(); save(); render();
    };
    im.src = URL.createObjectURL(f);
  },
  imp(t){
    const f = t.files[0]; if (!f) return;
    f.text().then(x => {
      try {
        const d = JSON.parse(x);
        if (!d || typeof d.profile !== 'object' || !['subjects','notes','sessions'].every(k => Array.isArray(d[k]))) throw 0;
        if (!confirm('Substituir todos os dados atuais pelo backup?')) return;
        const k = S.profile; S = Object.assign(def(), d);
        S.profile = {...S.profile, mode:k.mode, idToken:k.idToken, syncUrl:k.syncUrl, clientId:k.clientId};
        S.subjects = S.subjects.filter(x => x && typeof x.id === 'string').map(x => ({...x, w:Math.min(5, Math.max(1, +x.w || 3)), c:/^#[0-9a-f]{6}$/i.test(x.c) ? x.c : COLORS[0]}));
        S.notes = S.notes.filter(x => x && typeof x.id === 'string' && Array.isArray(x.blocks));
        S.sessions = S.sessions.filter(x => x && typeof x.id === 'string' && +x.min > 0);
        save(); close(); render(); toast('Backup restaurado!');
      } catch(e){ toast('Arquivo inválido. Escolha um backup do Pin&Try, por favor!'); }
    });
  }
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]');
  if (t && t.type !== 'file') A[t.dataset.act]?.(t, e);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.matches('.note-card[data-act]')) A.note(e.target);
  if (e.ctrlKey && e.altKey && e.key.toLowerCase() === 'b'){ e.preventDefault(); bkModal(); }
  if (e.key === 'Escape') close();
});
document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.act === 'photo' || d.act === 'imp') return A[d.act](t);
  if (d.p === 'name' || d.p === 'nick'){ render(); }
  else if (d.in === 'cdh' || d.in === 'cdm'){
    const tot = (+$('[data-in=cdh]').value || 0) * 60 + (+$('[data-in=cdm]').value || 0);
    S.prefs.cd = tot || 1; S.prefs.updatedAt = now(); save(); render();
  }
  else if (d.in === 'wh_h' || d.in === 'wh_m'){ const h = +$('[data-in=wh_h]').value || 0, m = +$('[data-in=wh_m]').value || 0; S.weekHours = Math.max(0.5, h + m / 60); save(); render(); }
  else if (d.in === 'maxsub'){ S.prefs.maxSub = +t.value; S.prefs.updatedAt = now(); save(); render(); }
  else if (d.in === 'sw'){ const s = S.subjects.find(x => x.id === d.id); s.w = +t.value; s.updatedAt = now(); save(); render(); }
  else if (d.in === 'tsub'){ T.subj = t.value; render(); }
  else if (d.in === 'fs'){ filt.s = t.value; render(); }
  else if (d.bd != null) ed.blocks[+d.bd].done = t.checked;
  else if (d.b === 'review') ed.review = t.checked;
  else if (d.b === 'subj') ed.subj = t.value;
  else if (d.pr){ S.prefs[d.pr] = t.type === 'checkbox' ? t.checked : Math.max(1, +t.value || 1); S.prefs.updatedAt = now(); save(); if (d.pr === 'dark') render(); }
});
document.addEventListener('input', e => {
  const t = e.target, d = t.dataset;
  if (d.in === 'ft'){
    filt.t = t.value; const p = t.selectionStart; render();
    const i = $('[data-in=ft]'); i.focus(); i.setSelectionRange(p, p);
  }
  else if (d.bi != null) ed.blocks[+d.bi].x = t.value;
  else if (d.b === 'title' || d.b === 'topic') ed[d.b] = t.value;
  else if (d.p){ if (d.p === 'weekly') S.weekHours = Math.max(1, +t.value || 1); else S.profile[d.p] = t.value; S.profile.updatedAt = now(); localStorage.setItem(K, JSON.stringify(S)); }
});
function b64urlJson(s){ return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))))); }
function gInit(promptNow){
  const id = S.profile.clientId || GOOGLE_CLIENT_ID, b = $('#gbtn');
  const go = () => {
    google.accounts.id.initialize({
      client_id: id,
      callback: r => { if (!acceptTerms()) return;
        (async () => {
          try {
            const u = (S.profile.syncUrl || SYNC_URL || '').replace(/\/$/, '');
            const res = u ? await fetch(u + '/auth/google', {method: 'POST', headers: {'Content-Type': 'text/plain'}, body: JSON.stringify({idToken: r.credential})}) : null;
            if (u && !(res && res.ok)) { const er = res ? await res.json().catch(() => ({})) : {}; return toast(er.error || 'Não foi possível entrar com o Google. Tente novamente?'); }
            const j = res && res.ok ? await res.json() : null;
            const g = b64urlJson(r.credential.split('.')[1]);
            adoptAccount({mode: 'google', isNew: !!(j && j.isNew), name: j?.name || g.name || '', nick: g.given_name || '', email: j?.email || g.email, photo: j?.photo || g.picture || '', idToken: j?.token || r.credential, syncUrl: u || SYNC_URL});
            save(); render(); sync(true); toast('Conta conectada!');
          } catch (e) { toast('Não foi possível entrar com o Google. Tente novamente?'); }
        })();
      }
    });
    if (b) google.accounts.id.renderButton(b, {theme:'outline', size:'large', shape:'pill', text:'continue_with', width:320});
    else if (promptNow) google.accounts.id.prompt();
  };
  if (window.google?.accounts) go();
  else {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = go; s.onerror = () => { if (b) b.textContent = 'Sem conexão com o Google. Tente novamente?'; };
    document.head.appendChild(s);
  }
}
function merge(a, b){
  const o = {...a};
  ['profile','prefs'].forEach(k => { if ((b[k]?.updatedAt || 0) > (a[k].updatedAt || 0)) o[k] = {...b[k], syncUrl: a[k].syncUrl ?? b[k].syncUrl, clientId: a[k].clientId ?? b[k].clientId, mode: a[k].mode, idToken: a[k].idToken}; });
  ['subjects','notes','sessions','exams','cards','events'].forEach(k => {
    const m = new Map();
    [...(a[k]||[]), ...(b[k]||[])].forEach(i => { const p = m.get(i.id); if (!p || (i.updatedAt||0) > (p.updatedAt||0)) m.set(i.id, i); });
    o[k] = [...m.values()];
  });
  if ((b.updatedAt || 0) > (a.updatedAt || 0)) o.weekHours = b.weekHours;
  return o;
}
function setStatus(t){
  const e = $('#st'); if (!e) return;
  e.textContent = t || (!navigator.onLine ? 'Offline' : inAcc() && S.syncedAt && S.syncedAt >= S.updatedAt ? 'Sincronizado!' : 'Salvo localmente');
  const ss = $('#ss'); if (ss) ss.textContent = e.textContent;
}
function banOut(){
  S = {...def(), prefs: S.prefs};
  localStorage.setItem(K, JSON.stringify(S));
  transition(() => render(), {ms: 1500});
  toast('Esta conta foi suspensa. Entre em contato pelo e-mail de suporte.');
}
function mergeWs(rw){
  ensureWs();
  const gone = new Set([...(S.ws.gone || []), ...(rw.gone || [])]);
  S.ws.gone = [...gone];
  const blank = () => ({profile: {updatedAt: 0}, prefs: {updatedAt: 0}});
  (rw.list || []).forEach(re => {
    if (gone.has(re.id)) return;
    const le = S.ws.list.find(x => x.id === re.id);
    if (!le){ S.ws.list.push({id: re.id, name: re.name, data: re.data}); return; }
    if (le.id === S.ws.active){
      const m = merge({...blank(), ...pickSec(), updatedAt: S.updatedAt || 0}, {...blank(), ...re.data});
      SEC.forEach(k => { S[k] = m[k]; });
      S.updatedAt = Math.max(S.updatedAt || 0, re.data?.updatedAt || 0);
    } else {
      const m = merge({...blank(), ...blankSec(), ...(le.data || {}), updatedAt: le.data?.updatedAt || 0}, {...blank(), ...re.data});
      le.data = {...m, updatedAt: Math.max(le.data?.updatedAt || 0, re.data?.updatedAt || 0)};
    }
    if ((rw.updatedAt || 0) > (S.ws.at || 0)) le.name = re.name;
  });
  S.ws.at = Math.max(S.ws.at || 0, rw.updatedAt || 0);
  S.ws.list = S.ws.list.filter(e => !gone.has(e.id));
  if (!S.ws.list.some(e => e.id === S.ws.active)){
    const first = S.ws.list[0];
    if (first){ S.ws.active = first.id; const d = first.data || {}; Object.assign(S, blankSec(), {...d}); first.data = null; }
  }
}
function pubWs(){
  ensureWs();
  return {active: S.ws.active, updatedAt: S.updatedAt || 0, gone: S.ws.gone || [], at: S.ws.at || 0,
    list: S.ws.list.map(e => ({id: e.id, name: e.name, data: e.id === S.ws.active ? {...pickSec()} : {...(e.data || blankSec())}}))};
}
async function sync(quiet){
  const u = (S.profile.syncUrl || '').replace(/\/$/, '');
  if (!inAcc() || !u || !navigator.onLine){
    if (!quiet) toast(!inAcc() ? 'Entre com o Google para sincronizar seus dados!' : !u ? 'Informe o endereço do servidor' : 'Você está offline. Seus dados continuam salvos!');
    return setStatus();
  }
  const post = b => fetch(u + '/sync', {method:'POST', headers:{'Content-Type':'text/plain'}, body:JSON.stringify({idToken:S.profile.idToken, ...b})})
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });
  try {
    setStatus('Sincronizando…');
    const r = await post({action:'pull'});
    if (r?.data?.subjects) S = merge(S, r.data);
    if (r?.data?.ws) mergeWs(r.data.ws);
    S.updatedAt = now();
    await post({action:'push', data:pub()});
    S.syncedAt = now() + 1;
    localStorage.setItem(K, JSON.stringify(S));
    setStatus(); if (!quiet) toast('Sincronizado!');
    if (!$('#modal.on') && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) render();
  } catch(e){
    setStatus('Salvo localmente');
    if (e.message === '403') return banOut();
    if (e.message === '401') return gInit(true);
    if (!quiet) toast('Não foi possível sincronizar agora. Tente novamente?');
  }
}
addEventListener('online', () => { setStatus(); sync(true); });
addEventListener('offline', () => setStatus());
const SW = "const C='estudo-v3';self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./'])));self.skipWaiting()});self.addEventListener('activate',e=>e.waitUntil(clients.claim()));self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(C).then(c=>c.put(e.request,k));return r}).catch(()=>caches.match(e.request).then(r=>r||caches.match('./'))))});";
(function(){
  const iconUrl = f => new URL(f, location.href).href; // ícones ficam na mesma pasta do site (sem embutir base64)
  const m = {name:'Pin&Try', short_name:'Pin&Try', start_url:location.href.split('#')[0], display:'standalone', background_color:'#F3EEE4', theme_color:'#36707F', icons:[{src:iconUrl('icon-maskable-192.png'),sizes:'192x192',type:'image/png',purpose:'any maskable'},{src:iconUrl('icon-maskable-512.png'),sizes:'512x512',type:'image/png',purpose:'any maskable'}]};
  const l = document.createElement('link'); l.rel = 'manifest'; l.href = URL.createObjectURL(new Blob([JSON.stringify(m)], {type:'application/manifest+json'})); document.head.appendChild(l);
  const a = document.createElement('link'); a.rel = 'apple-touch-icon'; a.href = iconUrl('apple-touch-icon.png'); document.head.appendChild(a);
  if ('serviceWorker' in navigator && location.protocol.startsWith('http'))
    fetch('sw.js', {method:'HEAD'}).then(r => { if (r.ok) navigator.serviceWorker.register('sw.js'); }).catch(() => {});
})();
// ===== Abertura: se a conta já está logada, a logo aparece no meio da tela e voa para o cantinho do cabeçalho =====
// ===== Abertura: UMA só logo. A logo do cabeçalho começa no meio da tela, fica por cima das metades
// que se abrem e voa para o lugar dela no cabeçalho. Depois disso ela fica lá para o resto do uso. =====
function bootSplashStart(){
  if (!S.profile.mode) return null;
  const o = document.createElement('div'); o.className = 'boot-splash'; o.setAttribute('aria-hidden', 'true');
  o.innerHTML = '<i class="bs-l"></i><i class="bs-r"></i>';
  document.body.appendChild(o);
  return o;
}
let splashLock = false;
function bootSplashFinish(o){
  if (!o) return;
  const top = $('#top'), logo = top && top.querySelector('.brand');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !logo || !logo.getBoundingClientRect().width){ o.remove(); return; }
  // O cabeçalho continua visível. Só o ícone é levado para a camada da abertura, por cima das metades.
  const home = logo.getBoundingClientRect();
  const slot = logo.parentElement, sr = slot.getBoundingClientRect();
  Object.assign(slot.style, {width: sr.width + 'px', height: sr.height + 'px', flex: 'none'});   // reserva o espaço da logo enquanto ela voa
  splashLock = true;                                                     // o cabeçalho não é redesenhado durante a abertura
  o.appendChild(logo);
  Object.assign(logo.style, {position: 'fixed', left: home.left + 'px', top: home.top + 'px', width: home.width + 'px', height: home.height + 'px', margin: '0', zIndex: '2', transformOrigin: 'center', transition: 'none'});
  const hcx = home.left + home.width / 2, hcy = home.top + home.height / 2;
  const cx = innerWidth / 2, cy = innerHeight / 2, big = 120 / home.height;
  logo.style.transform = `translate(${cx - hcx}px,${cy - hcy}px) scale(${big})`;   // começa no centro da tela
  logo.style.opacity = '0';
  void logo.offsetWidth;
  logo.style.transition = 'opacity .5s ease';
  logo.style.opacity = '1';
  setTimeout(() => o.classList.add('open'), 900);                       // as metades se abrem; a logo fica por cima
  setTimeout(() => {                                                     // a logo voa para o cantinho do cabeçalho
    logo.style.transition = 'transform 1s cubic-bezier(.16,1,.3,1)';
    logo.style.transform = 'translate(0,0) scale(1)';
  }, 1250);
  setTimeout(() => {                                                     // fim: o cabeçalho volta inteiro, com a logo no lugar
    splashLock = false; o.remove(); top.innerHTML = topHtml();
  }, 2300);
}
const bootSplash = bootSplashStart();
render();
bootSplashFinish(bootSplash);
if (inAcc()) sync(true);
document.getElementById('drawer').addEventListener('click', e => { const act = e.target.closest('[data-act]'); if (act && !['menu', 'theme', 'reduce', 'sound', 'notif', 'cycleNotifHour', 'cookiesReset'].includes(act.dataset.act)) closeDrawer(); });
fetchProducts();
loadAdAssets(products); scheduleBanner();
setInterval(() => { if (!document.hidden && !trBusy) fetchProducts(); }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) fetchProducts(); });
fetchChangelog();
applyTexts(); fetchTexts();
setTimeout(maybeInstallPrompt, 4000);
notifStart();
(() => {
  const SKIP = 'script,style,textarea,input,select,option,pre,code,.katex,.mj,.mathprev,[data-nomath],[contenteditable="true"]';
  const ENV = /^\\begin\{(equation|align|alignat|gather|pmatrix|bmatrix|Bmatrix|vmatrix|Vmatrix|matrix|cases|array)(\*?)\}[\s\S]+?\\end\{\1\2\}/;
  const WORD = /[A-Za-z0-9\u00C0-\u024F]/;
  const LET = /[A-Za-z\u00C0-\u024F]/;
  const MATHCMD = new Set(('frac dfrac tfrac cfrac sqrt sum prod int iint iiint oint lim limsup liminf sup inf max min infty alpha beta gamma delta epsilon varepsilon zeta eta theta vartheta iota kappa lambda mu nu xi pi varpi rho sigma tau upsilon phi varphi chi psi omega Gamma Delta Theta Lambda Xi Pi Sigma Upsilon Phi Psi Omega partial nabla cdot cdots ldots dots vdots ddots times div pm mp leq geq le ge neq ne approx equiv sim simeq cong propto ll gg to rightarrow Rightarrow leftarrow Leftarrow leftrightarrow Leftrightarrow longrightarrow Longrightarrow mapsto implies iff in notin ni subset subseteq supset supseteq cup cap setminus emptyset varnothing forall exists nexists neg land lor wedge vee oplus otimes log ln lg exp sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh det dim ker gcd lcm mod bmod pmod deg hom vec hat bar tilde dot ddot overline underline overrightarrow widehat widetilde binom choose mathbb mathbf mathrm mathcal mathit mathsf mathfrak boldsymbol text textbf textit operatorname left right big Big bigg Bigg angle perp parallel triangle circ bullet star prime degree quad qquad cancel boxed overbrace underbrace stackrel overset underset substack ell hbar Re Im aleph').split(' '));
  const OPS = '=+-*/<>^_|,!\'';
  const cache = new Map();
  const startsCmd = (s, k) => { const m = /^\\([A-Za-z]+)/.exec(s.slice(k, k + 20)); return !!m && MATHCMD.has(m[1]); };
  function brace(s, j){ let d = 0; for (let k = j; k < s.length; k++){ const c = s[k]; if (c === '\\'){ k++; continue; } if (c === '{') d++; else if (c === '}' && --d === 0) return k; } return -1; }
  function rightEnd(s, i){
    let j = i, prevOp = false; const st = [];
    while (j < s.length){
      const c = s[j];
      if (c === '\\'){
        const m = /^\\(?:[A-Za-z]+|[,;:!{}|])/.exec(s.slice(j, j + 30)); if (!m) break;
        if (/^\\[A-Za-z]/.test(m[0]) && !MATHCMD.has(m[0].slice(1))) break;
        j += m[0].length; prevOp = false;
      } else if (c === '{'){ const e = brace(s, j); if (e < 0) break; j = e + 1; prevOp = false; }
      else if (c === '(' || c === '['){ st.push(j); j++; prevOp = false; }
      else if (c === ')' || c === ']'){ if (!st.length) break; st.pop(); j++; prevOp = false; }
      else if (c === '^' || c === '_'){ j++; prevOp = true; }
      else if (/[0-9]/.test(c)){ while (/[0-9.]/.test(s[j] || '')) j++; prevOp = false; }
      else if (/[A-Za-z]/.test(c)){
        if (c === 'd' && /[A-Za-z]/.test(s[j + 1] || '') && !LET.test(s[j + 2] || '')){ j += 2; prevOp = false; continue; }
        if (LET.test(s[j + 1] || '')) break;
        if (/^ +[A-Za-z\u00C0-\u024F]/.test(s.slice(j + 1, j + 4))) break;
        j++; prevOp = false;
      }
      else if (OPS.includes(c)){ j++; prevOp = c !== ',' && c !== '!'; }
      else if (c === ' '){
        let k = j; while (s[k] === ' ') k++; const n = s[k]; if (!n) break;
        const nx = s[k + 1] || '';
        const lone = /[A-Za-z0-9]/.test(n) && !LET.test(nx) && !(/[aeoAEO]/.test(n) && !'^_=+-*/<>('.includes(nx));
        const cont = '=+-*/<>^_|'.includes(n) || (n === '\\' && startsCmd(s, k)) || st.length || lone || (prevOp && /[A-Za-z0-9({\\]/.test(n));
        if (!cont) break; j = k;
      } else break;
    }
    let e = j; if (st.length) e = st[0];
    while (e > i && /[ .,;:!=+\-*\/<>^_|]/.test(s[e - 1])) e--;
    return e;
  }
  function leftStart(s, last, i){
    let st = i, right = s.slice(i, i + 1);
    for (;;){
      let q = st; while (q > last && s[q - 1] === ' ') q--;
      let r = q; while (r > last && /[A-Za-z0-9=+\-*\/<>()|!,.'^_{}\[\]]/.test(s[r - 1])) r--;
      if (r === q) break;
      const piece = s.slice(r, q);
      if (/^[A-Za-z]{2,}$/.test(piece)) break;
      const sym = /[=+\-*\/<>()|^_{}\[\]\d]/.test(piece), lone = /^[A-Za-z]$/.test(piece);
      if (!sym && !lone) break;
      if (lone && !/^[=+\-*\/<>^_]/.test(s.slice(q, i + 1).trim())) break;
      if (/^[.,;:!]/.test(piece)) break;
      st = r;
    }
    return st;
  }
  function bare(s, i, last){
    const m = /^\\([A-Za-z]+)/.exec(s.slice(i, i + 20));
    if (!m || !MATHCMD.has(m[1])) return null;
    const en = rightEnd(s, i); if (en <= i + 1) return null;
    return {st: leftStart(s, last, i), en};
  }
  function split(s){
    const out = []; let i = 0, last = 0;
    const take = (end, tex, disp) => {
      if (i > last) out.push({t: s.slice(last, i)});
      out.push({m: tex, d: disp, raw: s.slice(i, end)});
      i = last = end;
    };
    while (i < s.length){
      const c = s[i];
      if (c === '\\'){
        const n = s[i + 1]; let j, e;
        if (n === '(' && (j = s.indexOf('\\)', i + 2)) > i + 2) take(j + 2, s.slice(i + 2, j), false);
        else if (n === '[' && (j = s.indexOf('\\]', i + 2)) > i + 2) take(j + 2, s.slice(i + 2, j), true);
        else if (n === 'b' && (j = ENV.exec(s.slice(i, i + 6000)))) take(i + j[0].length, j[0], true);
        else if (/[A-Za-z]/.test(n || '') && (e = bare(s, i, last))){ i = e.st; take(e.en, s.slice(e.st, e.en), false); }
        else i += 2;
      } else if (c === '$'){
        if (s[i + 1] === '$'){
          const j = s.indexOf('$$', i + 2);
          if (j > i + 2) take(j + 2, s.slice(i + 2, j), true); else i += 2;
        } else {
          let ok = false;
          if (!(i > 0 && WORD.test(s[i - 1])) && s[i + 1] && !/\s/.test(s[i + 1])){
            for (let k = i + 1; k < s.length && k - i < 1000; k++){
              const ch = s[k];
              if (ch === '\\'){ k++; continue; }
              if (ch === '\n' && s[k + 1] === '\n') break;
              if (ch === '$'){
                if (!/\s/.test(s[k - 1]) && !/[0-9]/.test(s[k + 1] || '')){ take(k + 1, s.slice(i + 1, k), false); ok = true; }
                break;
              }
            }
          }
          if (!ok) i++;
        }
      } else i++;
    }
    if (last < s.length) out.push({t: s.slice(last)});
    return out;
  }
  window.splitMath = split;
  const SYM = {alpha:'α',beta:'β',gamma:'γ',delta:'δ',epsilon:'ε',varepsilon:'ε',zeta:'ζ',eta:'η',theta:'θ',vartheta:'ϑ',iota:'ι',kappa:'κ',lambda:'λ',mu:'μ',nu:'ν',xi:'ξ',pi:'π',varpi:'ϖ',rho:'ρ',sigma:'σ',tau:'τ',upsilon:'υ',phi:'φ',varphi:'φ',chi:'χ',psi:'ψ',omega:'ω',Gamma:'Γ',Delta:'Δ',Theta:'Θ',Lambda:'Λ',Xi:'Ξ',Pi:'Π',Sigma:'Σ',Phi:'Φ',Psi:'Ψ',Omega:'Ω',
    pm:'±',mp:'∓',times:'×',div:'÷',cdot:'·',ast:'∗',star:'⋆',circ:'∘',bullet:'•',
    leq:'≤',le:'≤',geq:'≥',ge:'≥',neq:'≠',ne:'≠',approx:'≈',equiv:'≡',sim:'∼',simeq:'≃',cong:'≅',propto:'∝',ll:'≪',gg:'≫',
    infty:'∞',partial:'∂',nabla:'∇',sum:'∑',prod:'∏',int:'∫',iint:'∬',iiint:'∭',oint:'∮',
    to:'→',rightarrow:'→',longrightarrow:'⟶',leftarrow:'←',gets:'←',leftrightarrow:'↔',Rightarrow:'⇒',Leftarrow:'⇐',Leftrightarrow:'⇔',mapsto:'↦',implies:'⇒',iff:'⇔',uparrow:'↑',downarrow:'↓',
    in:'∈',notin:'∉',ni:'∋',subset:'⊂',subseteq:'⊆',supset:'⊃',supseteq:'⊇',cup:'∪',cap:'∩',setminus:'∖',emptyset:'∅',varnothing:'∅',forall:'∀',exists:'∃',neg:'¬',land:'∧',lor:'∨',wedge:'∧',vee:'∨',oplus:'⊕',otimes:'⊗',
    angle:'∠',perp:'⊥',parallel:'∥',triangle:'△',prime:'′',degree:'°',ldots:'…',dots:'…',cdots:'⋯',vdots:'⋮',ddots:'⋱',ell:'ℓ',hbar:'ħ',Re:'ℜ',Im:'ℑ',aleph:'ℵ',
    quad:' ',qquad:'  ',',':' ',';':' ',':':' ','!':'',' ':' ','{':'{','}':'}','|':'‖','%':'%','#':'#','&':'&','$':'$'};
  const SUP = {'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','+':'⁺','-':'⁻','−':'⁻','=':'⁼','(':'⁽',')':'⁾','n':'ⁿ','i':'ⁱ','x':'ˣ','y':'ʸ'};
  const SUB = {'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉','+':'₊','-':'₋','−':'₋','=':'₌','(':'₍',')':'₎','a':'ₐ','e':'ₑ','o':'ₒ','x':'ₓ','h':'ₕ','k':'ₖ','l':'ₗ','m':'ₘ','n':'ₙ','p':'ₚ','s':'ₛ','t':'ₜ','i':'ᵢ','j':'ⱼ','r':'ᵣ','u':'ᵤ','v':'ᵥ'};
  const FUNCS = 'sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh log ln lg exp lim limsup liminf max min sup inf det dim ker gcd lcm mod arg deg hom'.split(' ');
  const TEXTCMD = /^(text|textbf|textit|textrm|textsf|mathrm|mathbf|mathit|mathsf|mathbb|mathcal|mathfrak|operatorname|boldsymbol|emph|underline|overline|hat|bar|vec|tilde|dot|ddot|widehat|widetilde|overrightarrow|boxed|cancel|mathtt)$/;
  const isSimple = x => /^[\w.α-ωΑ-Ω∞π]+$/.test(x);
  function argAt(s, i){
    while (s[i] === ' ') i++;
    if (s[i] === '{'){ let d = 0; for (let k = i; k < s.length; k++){ if (s[k] === '\\'){ k++; continue; } if (s[k] === '{') d++; else if (s[k] === '}' && --d === 0) return {t: s.slice(i + 1, k), e: k + 1}; } return {t: s.slice(i + 1), e: s.length}; }
    if (s[i] === '\\'){ const m = /^\\[A-Za-z]+/.exec(s.slice(i)); if (m) return {t: m[0], e: i + m[0].length}; }
    return {t: s[i] || '', e: i + 1};
  }
  function script(x, sup){
    const map = sup ? SUP : SUB; let out = '';
    for (const ch of x){ if (!map[ch]) return (sup ? '^(' : '_(') + x + ')'; out += map[ch]; }
    return out;
  }
  function toText(s){
    s = String(s)
      .replace(/\\(left|right|big|Big|bigg|Bigg)(?![A-Za-z])\s*/g, '')
      .replace(/\\\\/g, ' ').replace(/\\(?:quad|qquad)(?![A-Za-z])/g, '  ')
      .replace(/\\\\(?![A-Za-z])/g, ' ');
    s = s.replace(/\\begin\{[pbvVB]?matrix\}|\\begin\{cases\}|\\begin\{array\}\{[^}]*\}/g, '[').replace(/\\end\{[pbvVB]?matrix\}|\\end\{cases\}|\\end\{array\}/g, ']');
    s = s.replace(/\\begin\{(?:equation|align|alignat|gather)\*?\}|\\end\{(?:equation|align|alignat|gather)\*?\}/g, '');
    let out = '', i = 0;
    while (i < s.length){
      const c = s[i];
      if (c === '\\'){
        const m = /^\\([A-Za-z]+)/.exec(s.slice(i, i + 40));
        if (!m){ const n = s[i + 1] || ''; out += SYM[n] !== undefined ? SYM[n] : n; i += 2; continue; }
        const name = m[1]; i += m[0].length;
        if (name === 'frac' || name === 'dfrac' || name === 'tfrac' || name === 'cfrac' || name === 'binom'){
          const a = argAt(s, i), b = argAt(s, a.e); i = b.e;
          const A = toText(a.t), B = toText(b.t);
          if (name === 'binom') { out += '(' + A + ' choose ' + B + ')'; continue; }
          out += (isSimple(A) ? A : '(' + A + ')') + '/' + (isSimple(B) ? B : '(' + B + ')');
        } else if (name === 'sqrt'){
          let j = i; while (s[j] === ' ') j++;
          if (s[j] === '['){ const e = s.indexOf(']', j); const n = s.slice(j + 1, e); const a = argAt(s, e + 1); i = a.e; const X = toText(a.t); out += (n === '3' ? '∛' : n === '4' ? '∜' : '√') + (isSimple(X) ? X : '(' + X + ')'); }
          else { const a = argAt(s, i); i = a.e; const X = toText(a.t); out += '√' + (isSimple(X) ? X : '(' + X + ')'); }
        } else if (TEXTCMD.test(name)){
          const a = argAt(s, i); i = a.e; out += toText(a.t);
        } else if (SYM[name] !== undefined){ out += SYM[name]; }
        else if (FUNCS.includes(name)){ out += name; }
        else { out += name; }
        continue;
      }
      if (c === '^' || c === '_'){
        const a = argAt(s, i + 1); i = a.e;
        const X = toText(a.t);
        out += script(X, c === '^');
        continue;
      }
      if (c === '{' || c === '}'){ i++; continue; }
      if (c === '&'){ out += ' '; i++; continue; }
      out += c; i++;
    }
    return out.replace(/\s{2,}/g, ' ').replace(/\s+([,.;:)])/g, '$1').trim();
  }
  window.latexToText = toText;
  const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻⁼⁽⁾ⁿⁱˣʸ', SUBS = '₀₁₂₃₄₅₆₇₈₉₊₋₌₍₎ₐₑₒₓₕₖₗₘₙₚₛₜᵢⱼᵣᵤᵥ';
  const SUP_INV = {}, SUB_INV = {};
  Object.keys(SUP).forEach(k => { SUP_INV[SUP[k]] = k; });
  Object.keys(SUB).forEach(k => { SUB_INV[SUB[k]] = k; });
  const UNI_SYM = {'±':'\\pm','∓':'\\mp','×':'\\times','÷':'\\div','·':'\\cdot','≤':'\\leq','≥':'\\geq','≠':'\\neq','≈':'\\approx','≡':'\\equiv','∞':'\\infty','∑':'\\sum','∏':'\\prod','∫':'\\int','∂':'\\partial','∇':'\\nabla','→':'\\rightarrow','←':'\\leftarrow','⇒':'\\Rightarrow','⇔':'\\Leftrightarrow','∈':'\\in','∉':'\\notin','⊂':'\\subset','⊆':'\\subseteq','∪':'\\cup','∩':'\\cap','∅':'\\emptyset','∀':'\\forall','∃':'\\exists','∠':'\\angle','⊥':'\\perp','∥':'\\parallel','°':'^{\\circ}'};
  Object.keys(SYM).forEach(k => { const v = SYM[k]; if (/^[α-ωΑ-Ωπ]$/.test(v) && !UNI_SYM[v]) UNI_SYM[v] = '\\' + k; });
  Object.assign(UNI_SYM, {'∆':'\\Delta','ℝ':'\\mathbb{R}','ℕ':'\\mathbb{N}','ℤ':'\\mathbb{Z}','ℚ':'\\mathbb{Q}','ℂ':'\\mathbb{C}','ϵ':'\\epsilon','ϕ':'\\phi','ϑ':'\\vartheta','ς':'\\varsigma','ϱ':'\\varrho','⌊':'\\lfloor','⌋':'\\rfloor','⌈':'\\lceil','⌉':'\\rceil','⟨':'\\langle','⟩':'\\rangle','∴':'\\therefore','∵':'\\because','≃':'\\simeq','≅':'\\cong','≪':'\\ll','≫':'\\gg','⊗':'\\otimes','⊕':'\\oplus','⋅':'\\cdot','∗':'*','∧':'\\wedge','∨':'\\vee','¬':'\\neg','↔':'\\leftrightarrow','↑':'\\uparrow','↓':'\\downarrow','⟶':'\\longrightarrow','↦':'\\mapsto'});
  delete UNI_SYM['°']; delete UNI_SYM['·'];
  const UNI_CHARS = Object.keys(UNI_SYM).concat(Array.from(SUPS), Array.from(SUBS), ['√', '½', '¼', '¾']);
  const uniCls = '[' + UNI_CHARS.map(c => c.replace(/[\]\\^\-\[]/g, '\\$&')).join('') + ']';
  const UNI_RE = new RegExp('(?:[A-Za-z0-9)\\]]{0,4}[' + SUPS + SUBS + ']+[A-Za-z0-9' + SUPS + SUBS + ']*)|√(?:\\([^()\\n]*\\)|[^\\s()+\\-*/=,<>±×÷]+)|' + uniCls, 'g');
  const UNI_TEST = new RegExp(UNI_RE.source);
  function uniToLatex(m){
    let t = m.replace(/½/g, '\\frac{1}{2}').replace(/¼/g, '\\frac{1}{4}').replace(/¾/g, '\\frac{3}{4}');
    t = t.replace(/√\(([^()\n]*)\)/g, '\\sqrt{$1}').replace(/√([^\s()+\-*/=,<>±×÷]+)/g, '\\sqrt{$1}');
    t = t.replace(new RegExp('[' + SUPS + ']+', 'g'), run => '^{' + Array.from(run).map(c => SUP_INV[c] || '').join('') + '}');
    t = t.replace(new RegExp('[' + SUBS + ']+', 'g'), run => '_{' + Array.from(run).map(c => SUB_INV[c] || '').join('') + '}');
    return Array.from(t).map(c => UNI_SYM[c] ? UNI_SYM[c] + ' ' : c).join('');
  }
  function appendUni(frag, str){
    let last = 0, any = false;
    str.replace(UNI_RE, (m, off) => {
      if (off > last) frag.appendChild(document.createTextNode(str.slice(last, off)));
      const h = html(uniToLatex(m), false);
      if (h != null){ const sp = document.createElement('span'); sp.className = 'mj'; sp.innerHTML = h; frag.appendChild(sp); any = true; }
      else frag.appendChild(document.createTextNode(m));
      last = off + m.length; return m;
    });
    if (last < str.length) frag.appendChild(document.createTextNode(str.slice(last)));
    return any;
  }
  const FRAC_SRC = '(?<![.\\/A-Za-z0-9])(\\([^()\\n]*\\)|(?!0\\d)\\d+[A-Za-z]?|[A-Za-zα-ωΑ-Ω∆Δ](?![A-Za-z0-9]))[ \\t]*\\/(?![⁰¹²³⁴⁵⁶⁷⁸⁹ⁿⁱ₀-₉])[ \\t]*(\\([^()\\n]*\\)|(?!0\\d)\\d+[A-Za-z]*|[A-Za-z](?![A-Za-z0-9⁰¹²³⁴⁵⁶⁷⁸⁹ⁿⁱ₀-₉]))(?![.\\/A-Za-z0-9⁰¹²³⁴⁵⁶⁷⁸⁹ⁿⁱ₀-₉])';
  const FRAC_TEST = new RegExp(FRAC_SRC);
  const MATH_CTX = /=|√|∑|∏|∫|±|≤|≥|≠|≈|∞|×|÷|∆|Δ|π/;   // expoentes/índices (²,₁) não contam: aparecem em unidades como m/s²
  const hasFrac = str => str.includes('/') && MATH_CTX.test(str) && FRAC_TEST.test(str);
  function appendPlain(frag, str){
    if (str.includes('\n')){
      let any = false;
      str.split('\n').forEach((ln, k) => { if (k) frag.appendChild(document.createTextNode('\n')); if (appendPlain(frag, ln)) any = true; });
      return any;
    }
    if (!hasFrac(str)) return appendUni(frag, str);
    let last = 0, any = false;
    str.replace(new RegExp(FRAC_SRC, 'g'), (m, L, R, off) => {
      if (off > last) { if (appendUni(frag, str.slice(last, off))) any = true; }
      const num = L.startsWith('(') ? L.slice(1, -1) : L, den = R.startsWith('(') ? R.slice(1, -1) : R;
      const h = html('\\frac{' + uniToLatex(num) + '}{' + uniToLatex(den) + '}', false);
      if (h != null){ const sp = document.createElement('span'); sp.className = 'mj'; sp.innerHTML = h; frag.appendChild(sp); any = true; }
      else frag.appendChild(document.createTextNode(m));
      last = off + m.length; return m;
    });
    if (last < str.length && appendUni(frag, str.slice(last))) any = true;
    return any;
  }
  function html(tex, disp){
    const key = (disp ? 'D' : 'I') + tex;
    if (cache.has(key)) return cache.get(key);
    let h = null;
    try { h = katex.renderToString(tex.trim(), {displayMode: disp, throwOnError: true, strict: 'ignore', trust: false, output: 'htmlAndMathml'}); }
    catch (e) { h = null; }
    if (cache.size > 800) cache.clear();
    cache.set(key, h);
    return h;
  }
  function typeset(root){
    if (!root) return false;
    const nodes = [];
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: n => {
      if (n.parentElement && n.parentElement.closest(SKIP)) return NodeFilter.FILTER_REJECT;
      return (/[$\\]/.test(n.nodeValue) || (window.katex && (UNI_TEST.test(n.nodeValue) || hasFrac(n.nodeValue)))) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }});
    while (w.nextNode()) nodes.push(w.currentNode);
    let any = false;
    nodes.forEach(n => {
      const parts = split(n.nodeValue);
      const hasU = !!window.katex && parts.some(p => p.t != null && (UNI_TEST.test(p.t) || hasFrac(p.t)));
      if (!parts.some(p => p.m != null) && !hasU) return;
      const frag = document.createDocumentFragment(); let used = false;
      parts.forEach(p => {
        if (p.t != null){
          if (window.katex && (UNI_TEST.test(p.t) || hasFrac(p.t))){ if (appendPlain(frag, p.t)) used = true; }
          else frag.appendChild(document.createTextNode(p.t));
          return;
        }
        const h = window.katex ? html(p.m, p.d) : null;
        const sp = document.createElement('span'); sp.className = 'mj';
        if (h != null){ sp.innerHTML = h; frag.appendChild(sp); used = true; return; }
        const tx = toText(p.m);
        if (!tx){ frag.appendChild(document.createTextNode(p.raw)); return; }
        sp.classList.add('mj-txt'); sp.textContent = tx; frag.appendChild(sp); used = true;
      });
      if (used){ n.parentNode.replaceChild(frag, n); any = true; }
    });
    return any;
  }
  window.typesetMath = typeset;
  const FIELD = '[data-bi],#cd-f,#cd-b,#ce-f,#ce-b';
  const hasMath = v => /\$|\\[A-Za-z(\[]/.test(v);
  function pvOf(el, create){
    let pv = el.nextElementSibling;
    if (pv && pv.classList.contains('mathprev')) return pv;
    if (!create) return null;
    pv = document.createElement('div'); pv.className = 'mathprev'; pv.hidden = true; pv.tabIndex = 0;
    pv.setAttribute('role', 'button'); pv.setAttribute('aria-label', 'Fórmula. Toque para editar');
    el.after(pv); return pv;
  }
  function showMath(el){
    const v = el.value || '', pv = pvOf(el, hasMath(v));
    if (!pv) return false;
    if (!hasMath(v)){ pv.hidden = true; el.removeAttribute('data-mv'); return false; }
    pv.textContent = v; typeset(pv);
    const ok = !!pv.querySelector('.mj');
    pv.hidden = !ok;
    if (ok) el.dataset.mv = '1'; else el.removeAttribute('data-mv');
    return ok;
  }
  function editMath(pv){
    const el = pv.previousElementSibling; if (!el || !el.matches(FIELD)) return;
    pv.hidden = true; el.removeAttribute('data-mv'); el.focus();
    try { const n = el.value.length; el.setSelectionRange(n, n); } catch (e) {}
  }
  let pend = new Set(), raf = 0;
  const mo = new MutationObserver(muts => {
    muts.forEach(m => m.addedNodes.forEach(n => {
      const el = n.nodeType === 1 ? n : n.parentElement;
      if (el && !(el.closest && el.closest('.mathprev'))) pend.add(el);
    }));
    if (pend.size && !raf) raf = requestAnimationFrame(flush);
  });
  const watch = () => mo.observe(document.body, {childList: true, subtree: true});
  function flush(){
    raf = 0; const list = [...pend]; pend = new Set();
    mo.disconnect();
    let any = false;
    try {
      list.forEach(el => {
        if (!document.contains(el)) return;
        any = typeset(el) || any;
        if (el.querySelectorAll) el.querySelectorAll(FIELD).forEach(f => { if (hasMath(f.value || '')) showMath(f); });
        if (el.matches && el.matches(FIELD) && hasMath(el.value || '')) showMath(el);
      });
      if (any && typeof fitFlip === 'function' && document.querySelector('.flip-face .mj')) fitFlip();
    } finally { watch(); }
  }
  const all = () => { pend.add(document.body); if (!raf) raf = requestAnimationFrame(flush); };
  document.addEventListener('paste', e => {
    const t = e.target;
    if (t && t.matches && t.matches(FIELD)) setTimeout(() => { mo.disconnect(); try { showMath(t); } finally { watch(); } }, 40);
  });
  document.addEventListener('click', e => { const pv = e.target.closest && e.target.closest('.mathprev'); if (pv) editMath(pv); });
  document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('mathprev')){ e.preventDefault(); editMath(e.target); } });
  watch();
  window.addEventListener('load', () => { all(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (typeof fitFlip === 'function') fitFlip(); }); });
  const kt = document.querySelector('script[src*="katex"]');
  if (kt) kt.addEventListener('load', () => { if (typeof render === 'function') render(); all(); });
})();
(() => {
  const FIELDS = 'textarea[data-bi],#cd-f,#cd-b,#ce-f,#ce-b';
  const add = el => {
    if (el.dataset.mhint) return;          // já tem aviso: evita inserir de novo a cada mudança no DOM (loop que travava)
    el.dataset.mhint = '1';
    const h = document.createElement('div'); h.className = 'math-hint';
    h.innerHTML = 'Cole LaTeX de IA, sites ou livros e veja as fórmulas bonitas · <button type="button" class="math-more" data-act="mathInfo">Saiba mais</button>';
    const host = el.closest('.blk') || el;
    if (host.nextElementSibling && host.nextElementSibling.classList.contains('mathprev')) host.nextElementSibling.after(h); else host.after(h);
  };
  const scan = () => document.querySelectorAll(FIELDS).forEach(add);
  new MutationObserver(scan).observe(document.body, {childList: true, subtree: true});
  scan();
  let sheet = null;
  function openSheet(){
    if (!sheet){
      sheet = document.createElement('div'); sheet.id = 'math-sheet'; sheet.hidden = true;
      sheet.innerHTML = `<div class="ms-scrim" data-ms="close"></div><div class="ms-panel" role="dialog" aria-modal="true" aria-labelledby="ms-t">
        <div class="ms-head"><h3 id="ms-t">O que é LaTeX e KaTeX?</h3><button type="button" class="btn icon ghost" data-ms="close" aria-label="Fechar">${ic('x')}</button></div>
        <p><strong>LaTeX</strong> é uma forma de escrever matemática com códigos, como <code>\\frac{1}{2}</code> para ½ ou <code>x^2</code> para x². É muito usada em livros, provas e pelas IAs (ChatGPT, Claude e outras) quando respondem contas e fórmulas.</p>
        <p><strong>KaTeX</strong> é o programa que transforma esse código em fórmula bonita na tela.</p>
        <p><strong>Para que serve aqui:</strong> quando você copia um texto de IA e cola nas suas notas ou cartões, as fórmulas aparecem prontas, sem você precisar corrigir o código. Ao colar, o campo mostra só a fórmula; toque nela para voltar ao texto e editar.</p>
        <p><strong>Sem internet?</strong> As fórmulas aparecem em texto com símbolos, como x² para x elevado a 2, √ para raiz, ∑ para soma e ½ para fração. Assim você ainda consegue ler a conta.</p>
        <p class="ms-note">Para a fórmula ficar bonita e completa, é preciso internet. Quando ela volta, o app atualiza as fórmulas sozinho.</p>
      </div>`;
      document.body.appendChild(sheet);
      sheet.addEventListener('click', e => { if (e.target.closest('[data-ms="close"]')) close(); });
    }
    sheet.hidden = false; requestAnimationFrame(() => sheet.classList.add('on'));
  }
  function close(){ if (!sheet) return; sheet.classList.remove('on'); setTimeout(() => { sheet.hidden = true; }, 200); }
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-act="mathInfo"]')){ e.preventDefault(); e.stopPropagation(); openSheet(); } }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();

// ===== Revisão: arrastar o cartão para a direita ou esquerda pula para o próximo (com animação 3D) =====
(() => {
  let sw = null, dragEnd = 0;
  const cardOf = e => e.target.closest && e.target.closest('.flip-card');
  document.addEventListener('pointerdown', e => {
    const c = cardOf(e); if (!c || !rv || e.button > 0) return;
    sw = {el: c, x0: e.clientX, y0: e.clientY, dx: 0, t0: performance.now(), lock: null, moved: false};
  });
  document.addEventListener('pointermove', e => {
    if (!sw) return;
    const dx = e.clientX - sw.x0, dy = e.clientY - sw.y0;
    if (!sw.lock && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) sw.lock = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    if (sw.lock !== 'x') return;                              // rolagem vertical continua normal
    sw.dx = dx; sw.moved = true;
    sw.el.style.transition = 'none';
    sw.el.style.transform = `translateX(${dx}px) rotateY(${dx / 14}deg) rotateZ(${dx / 22}deg)`;
    sw.el.style.opacity = String(1 - Math.min(0.5, Math.abs(dx) / 500));
  });
  const end = () => {
    if (!sw) return; const s = sw; sw = null;
    if (!s.moved) return;
    dragEnd = performance.now();
    const speed = Math.abs(s.dx) / Math.max(1, performance.now() - s.t0);
    const pass = Math.abs(s.dx) > s.el.offsetWidth * 0.3 || speed > 0.5;
    if (!pass){
      s.el.style.transition = 'transform .35s cubic-bezier(.2,.8,.2,1), opacity .35s';
      s.el.style.transform = ''; s.el.style.opacity = ''; return;
    }
    const dir = Math.sign(s.dx);
    s.el.style.transition = 'transform .45s cubic-bezier(.55,0,.75,.35), opacity .45s';
    s.el.style.transform = `translate3d(${dir * innerWidth * 1.1}px,0,-180px) rotateY(${-dir * 55}deg) rotateZ(${dir * 30}deg)`;
    s.el.style.opacity = '0';
    setTimeout(skip, 430);
  };
  document.addEventListener('pointerup', end);
  document.addEventListener('pointercancel', end);
  function skip(){
    if (!rv) return;
    rv.push(rv.shift());                                      // o cartão pulado volta ao fim da fila da revisão
    flipped = false; render();
    const n = document.querySelector('.flip-card'); if (n) n.classList.add('in3d');
  }
  window.reviewDragEnd = () => dragEnd;
})();
