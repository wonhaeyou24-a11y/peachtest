/**
 * 이모지 → 아이콘 시험 (Electron): 화면에 이모지 글자가 남지 않고 SVG 아이콘으로 바뀌는지, 나중에 그려진 글도 바뀌는지, 입력칸은 그대로인지
 * 실행: NODE_PATH=<desk>/node_modules <desk>/node_modules/electron/dist/electron.exe scratch/test_icons.js
 */
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-ico-')); app.setPath('userData', tmp);
app.on('window-all-closed', () => {});
const dir = path.join(tmp, 'site'); fs.mkdirSync(dir); fs.copyFileSync(path.join(__dirname, '..', 'index.html'), path.join(dir, 'index.html'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0; const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };
const preload = path.join(tmp, 'preload.js'); fs.writeFileSync(preload, 'window.__al=[]; window.alert = m => window.__al.push(m); window.confirm = () => true;');
app.whenReady().then(async () => {
  try {
    const w = new BrowserWindow({ show: false, width: 420, height: 900, webPreferences: { contextIsolation: false, nodeIntegration: false, preload } });
    const js = c => w.webContents.executeJavaScript(c);
    await w.loadFile(path.join(dir, 'index.html')); await sleep(3500);
    const EMO = '[\\u{1F300}-\\u{1FAFF}\\u26A0\\u2705\\u274C\\u2B50\\u26A1\\u2601\\u2709\\u270F\\u270B\\u2B07\\u2195]';
    const left = await js(`(() => { const rx = new RegExp(${JSON.stringify(EMO)}, 'u'); const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); const out = []; while (w.nextNode()) { const n = w.currentNode; if (/^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE)$/.test(n.parentNode.nodeName)) continue; if (rx.test(n.nodeValue)) out.push(n.parentNode.id + ':' + n.nodeValue.trim().slice(0, 30)); } return out; })()`);
    check('처음 화면의 글에 이모지가 남지 않는다', left.length === 0, left.slice(0, 8).join(' | '));
    const n0 = await js("document.querySelectorAll('svg.psi').length");
    check('아이콘(SVG)으로 바뀐 것이 있다', n0 > 20, String(n0));
    await js("(() => { const b = document.createElement('button'); b.id = 'tstB'; b.textContent = '📋 전차 5 🟢 완료 ⚠ 확인 🎉'; document.body.appendChild(b); const i = document.createElement('input'); i.id = 'tstI'; i.value = '📍 입력값'; document.body.appendChild(i); const o = document.createElement('div'); o.id = 'tstD'; o.innerHTML = '<span>📍</span> 지점'; document.body.appendChild(o); })()");
    await sleep(300);
    const r = await js("({ b: document.getElementById('tstB').innerHTML.replace(/<use[^>]*><\\/use>/g, '').slice(0, 400), n: document.querySelectorAll('#tstB svg.psi').length, i: document.getElementById('tstI').value, d: document.querySelectorAll('#tstD svg.psi').length, t: document.getElementById('tstB').textContent })");
    check('나중에 그려진 단추 글도 아이콘으로 바뀐다 (이모지 4개 → 아이콘 3개, 🎉는 지움)', r.n === 4 || r.n === 3, JSON.stringify(r));
    check('남은 글자는 그대로 읽힌다', /전차 5/.test(r.t) && /완료/.test(r.t) && !/[\u{1F300}-\u{1FAFF}]/u.test(r.t), r.t);
    check('입력칸 값은 바뀌지 않는다', r.i === '📍 입력값');
    check('innerHTML 로 넣은 이모지도 바뀐다', r.d === 1);
    await js("document.getElementById('tstB').textContent = '📍 다시'"); await sleep(300);
    check('같은 단추 글을 다시 바꿔도 아이콘이 붙는다', (await js("document.querySelectorAll('#tstB svg.psi').length")) === 1);
    await js("alert('⚠ 확인해 주세요 📍')"); await sleep(500);
    const al = await js("(() => { const rx = /[\\u{1F300}-\\u{1FAFF}\\u26A0]/u; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let hit = false, has = false; while (w.nextNode()) { const n = w.currentNode; if (n.parentNode.nodeName !== 'SCRIPT' && /확인해 주세요/.test(n.nodeValue)) { has = true; if (rx.test(n.nodeValue)) hit = true; } } let par = ''; const w2 = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w2.nextNode()) { const n = w2.currentNode; if (/확인해 주세요/.test(n.nodeValue)) { par += '[' + n.nodeValue.slice(0,20) + '|' + n.parentNode.nodeName + '.' + n.parentNode.className + '|' + n.parentNode.parentNode.className + ']'; } } return { has, hit, par, last: (window.__al || []).slice(-1)[0] || '' }; })()");
    check('경고창(앱 안 창·기본 창) 글에도 이모지 글자가 남지 않는다', !al.hit && (al.has || /확인해 주세요/.test(al.last)), JSON.stringify(al));
    await js("(document.getElementById('psLoginGate')||{remove(){}}).remove(); document.querySelectorAll('.psd-ov,.psd-backdrop,[class*=psd]').forEach(e => { if (e.classList && /ov|backdrop|wrap/.test(e.className)) e.remove(); }); true"); await sleep(600);
    let img = await w.webContents.capturePage(); fs.writeFileSync(path.join(__dirname, 'icons_main.png'), img.toPNG());
    await js("(() => { const b = document.getElementById('btnMore') || document.getElementById('mbtnMore'); if (b) b.click(); return !!b; })()"); await sleep(1200);
    img = await w.webContents.capturePage(); fs.writeFileSync(path.join(__dirname, 'icons_more.png'), img.toPNG());
    await js("document.getElementById('closeMoreModal').click(); ['tstB','tstI','tstD'].forEach(i => document.getElementById(i).remove()); document.getElementById('mbtnLog') && 0; true"); await sleep(600);
    img = await w.webContents.capturePage(); fs.writeFileSync(path.join(__dirname, 'icons_main2.png'), img.toPNG());
  } catch (e) { console.log('[FAIL] 예외 ' + (e.stack || e)); fail++; }
  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과'); app.exit(fail ? 1 : 0);
});
