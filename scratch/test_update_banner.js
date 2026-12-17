/** v239 업데이트 배너 시험: 배포된 release-notes.json 의 내용이 배너에 3줄 이내로 나오고, 못 받으면 일반 문구로 나온다. */
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-ub-')); app.setPath('userData', tmp); app.on('window-all-closed', () => {});
const dir = path.join(tmp, 'site'); fs.mkdirSync(dir); fs.copyFileSync(path.join(__dirname, '..', 'index.html'), path.join(dir, 'index.html'));
const sleep = ms => new Promise(r => setTimeout(r, ms)); let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };
app.whenReady().then(async () => { try {
  const w = new BrowserWindow({ show: false, width: 400, height: 800, webPreferences: { contextIsolation: false } }); const js = c => w.webContents.executeJavaScript(c);
  await w.loadFile(path.join(dir, 'index.html')); await sleep(3000);
  const real = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'release-notes.json'), 'utf8'));
  check('release-notes.json 형식(build·notes 1~3줄)', /^v\d+$/.test(real.build) && real.notes.length >= 1 && real.notes.length <= 3);
  check('release-notes.json 의 build 가 앱 빌드 번호와 같다', await js(`window.__PS_BUILD`) === real.build, real.build);
  await js(`window.fetch = async () => ({ ok: true, json: async () => ({ build: 'v999', notes: ['첫째 <b>줄</b>', '둘째 줄', '셋째 줄', '넷째 줄(잘림)'] }) }); window.__psShowUpdateBanner(); true`); await sleep(500);
  const r = await js(`(() => { const b = document.getElementById('swUpdateBanner'); return b ? { head: b.firstChild.textContent, li: [...b.querySelectorAll('li')].map(x => x.textContent), btns: [...b.querySelectorAll('button')].map(x => x.textContent), html: b.querySelector('li b') !== null } : null; })()`);
  check('배너가 뜬다', !!r);
  check('제목은 "새 버전 v999"만(부연 문구 없음)', r && r.head === '⟳ 새 버전 v999', r && r.head);
  check('변경 내용은 3줄까지만', r && r.li.length === 3 && r.li[0].includes('<b>'), r && JSON.stringify(r.li));
  check('내용은 글자로만 표시(HTML 해석 안 함)', r && r.html === false);
  check('단추: 지금 새로고침 · 나중에', r && JSON.stringify(r.btns) === '["지금 새로고침","나중에"]');
  await js(`document.getElementById('swUpdateBanner').querySelectorAll('button')[1].click(); true`);
  check('나중에 누르면 닫힌다', await js(`!document.getElementById('swUpdateBanner')`));
  await js(`window.fetch = async () => { throw new Error('offline'); }; window.__psShowUpdateBanner(); true`); await sleep(500);
  const g = await js(`(() => { const b = document.getElementById('swUpdateBanner'); return b ? { head: b.firstChild.textContent, li: b.querySelectorAll('li').length } : null; })()`);
  check('내용을 못 받으면 일반 문구(목록 없음)로 뜬다', g && g.li === 0 && g.head.includes('새 버전'), g && g.head);
  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과'); process.exitCode = fail ? 1 : 0;
} catch (e) { console.log('ERR', e.message); process.exitCode = 1; } app.exit(process.exitCode || 0); });
