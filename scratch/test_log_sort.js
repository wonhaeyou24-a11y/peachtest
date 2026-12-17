/**
 * (참고) 아래는 v234 기록목록 정렬·도면 추가 단추 시험 — 단일 시설물 백업 파일(v233) 시험 (Electron):
 *  1) 백업 → 불러오기 했을 때 시설물 종류·형식·제원·기존손상과 "손상기록 ↔ 기존손상" 연결이 유지된다
 *  2) 시설물 정보가 없는 옛 백업 파일(v2)도 오류 없이 열린다
 *  3) 손상명 선택지에 같은 이름이 두 번 나오지 않는다
 * 실행: <desk>/node_modules/.bin/electron scratch/test_work_backup.js
 */
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-wb-'));
app.setPath('userData', tmp);
app.on('window-all-closed', () => {});
const dir = path.join(tmp, 'site'); fs.mkdirSync(dir);
fs.copyFileSync(path.join(__dirname, '..', 'index.html'), path.join(dir, 'index.html'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };
const preload = path.join(tmp, 'preload.js');
fs.writeFileSync(preload, `
  window.alert = () => {}; window.confirm = () => true; window.__bk = null;
  const oc = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (this.download && /\\.json$/.test(this.download)) { fetch(this.href).then(r => r.text()).then(t => { window.__bk = t; }); return; } return oc.apply(this, arguments); };
`);

app.whenReady().then(async () => {
  try {
    const mk = () => new BrowserWindow({ show: false, width: 400, height: 900, webPreferences: { contextIsolation: false, nodeIntegration: false, preload } });
    let w = mk(); let js = c => w.webContents.executeJavaScript(c);
    await w.loadFile(path.join(dir, 'index.html')); await sleep(3000);
    await js(`(async () => {
      const cv = document.createElement('canvas'); cv.width = 800; cv.height = 400; const g = cv.getContext('2d'); g.fillStyle = '#ddd'; g.fillRect(0, 0, 800, 400);
      const img = cv.toDataURL('image/png'); const now = new Date().toISOString();
      const seed = { schemaVersion: 1, currentSiteId: 'S1', currentProjectId: 'P1', deletedSites: [],
        projects: [{ id: 'P1', name: '기본 프로젝트', createdAt: now }],
        sites: [{ id: 'S1', name: '시험 옹벽', projectId: 'P1', nextNum: 2, mode: 'image', facilityType: '옹벽', facilityForm: '콘크리트 옹벽',
          description: '시험 설명', length: '120', height: '4.5', route: '시험로', address: '시험시', agency: '시험공단', completionYear: '2005', slopeExists: '있음', surveyDate: '2026-12-01',
          currentDrawingId: 'D1', baseImageSrc: img,
          drawings: [{ id: 'D1', name: '도면', imageSrc: img, calib: { p1: { x: 10, y: 50, m: 0 }, p2: { x: 90, y: 50, m: 80 }, ar: 2 } }],
          markers: [
 { id:'M1', num:1, xPct:10, yPct:40, drawingId:'D1', createdAt:'2026-01-01T01:00:00Z', photos:[{id:'P1',photoRef:'P1',src:img,note:'',damages:[{id:'A',component:'전면부',damageType:'백태'}]}] },
 { id:'M2', num:2, xPct:20, yPct:40, drawingId:'D1', createdAt:'2026-01-01T03:00:00Z', photos:[{id:'P2',photoRef:'P2',src:img,note:'',damages:[{id:'B',component:'전면부',damageType:'균열'}]}] },
 { id:'M3', num:3, xPct:30, yPct:40, drawingId:'D1', createdAt:'2026-01-01T02:00:00Z', photos:[] },
 { id:'M4', num:4, xPct:40, yPct:40, drawingId:'D1', createdAt:'2026-01-01T04:00:00Z', photos:[{id:'P4',photoRef:'P4',src:img,note:'',damages:[{id:'C',component:'전면부',damageType:'누수'}]}] } ] }] };
      await new Promise((res) => { const r = indexedDB.open('point-shot-db'); r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); tx.objectStore('kv').put(seed, 'point-shot-sites-v1'); tx.oncomplete = res; }; });
      return true; })()`);
    w.destroy(); await sleep(400);
    w = mk(); js = c => w.webContents.executeJavaScript(c);
    await w.loadFile(path.join(dir, 'index.html')); await sleep(4500);


    const order = () => js(`[...document.querySelectorAll('#log .log-item, #log .card, #log [data-marker-id]')].map(e => e.getAttribute('data-marker-id') || e.textContent.trim().slice(0, 3))`);
    const ids = () => js(`(() => { const ms = JSON.parse(JSON.stringify([])); return [...document.querySelectorAll('#log > *')].map(e => (e.textContent.match(/#?\\s*(\\d+)/) || [])[1]).filter(Boolean); })()`);
    check('🔍 단추가 PC 폭에서도 보인다', await js(`getComputedStyle(document.getElementById('btnToggleLogFilter')).display !== 'none'`));
    await js(`document.getElementById('btnToggleLogFilter').click(); true`); await sleep(300);
    check('모바일 폭(400)에서 🔍를 누르면 패널이 실제로 보인다', await js(`document.getElementById('logFilterWrap').offsetHeight > 30 && document.getElementById('logSearch').offsetHeight > 10 && document.getElementById('logSortSel').offsetHeight > 10 && document.getElementById('logDamageSel').offsetHeight > 10`));
    check('🔍 패널에 정렬 선택(4가지)이 있다', (await js(`document.querySelectorAll('#logSortSel option').length`)) === 4);
    const clickSort = async s => { await js(`(() => { const el = document.getElementById('logSortSel'); el.value = '${s}'; el.dispatchEvent(new Event('change', {bubbles:true})); return true; })()`); await sleep(300); return ids(); };
    check('번호 ↑ : 1,2,3,4', JSON.stringify(await ids()) === '["1","2","3","4"]', JSON.stringify(await ids()));
    const d = await clickSort('numdesc'); check('번호 ↓ : 4,3,2,1', JSON.stringify(d) === '["4","3","2","1"]', JSON.stringify(d));
    const r = await clickSort('recent'); check('최근 조사순 : 4,2,3,1', JSON.stringify(r) === '["4","2","3","1"]', JSON.stringify(r));
    const k = await clickSort('damage'); check('손상별 : 균열(2) 누수(4) 백태(1) 손상없음(3)', JSON.stringify(k) === '["2","4","1","3"]', JSON.stringify(k));
    check('선택한 정렬이 기기에 기억된다', (await js(`localStorage.getItem('ps_log_sort')`)) === 'damage');
    // 검색과 함께
    await js(`(() => { const i = document.getElementById('logSearch'); i.value = '누수'; i.dispatchEvent(new Event('input', {bubbles:true})); return true; })()`); await sleep(300);
    check('정렬 중에도 검색이 적용된다', JSON.stringify(await ids()) === '["4"]', JSON.stringify(await ids()));
    // 손상 필터
    await js(`(() => { const i = document.getElementById('logSearch'); i.value = ''; i.dispatchEvent(new Event('input', {bubbles:true})); return true; })()`); await sleep(200);
    const opts = await js(`[...document.querySelectorAll('#logDamageSel option')].map(o => o.textContent)`);
    check('손상 필터 선택지: 실제 있는 손상명만(개수 포함)', JSON.stringify(opts) === '["손상: 전체","균열 (1)","누수 (1)","백태 (1)"]', JSON.stringify(opts));
    await js(`(() => { const el = document.getElementById('logDamageSel'); el.value = '균열'; el.dispatchEvent(new Event('change', {bubbles:true})); return true; })()`); await sleep(300);
    check('손상=균열 이면 균열 지점만 나온다', JSON.stringify(await ids()) === '["2"]', JSON.stringify(await ids()));
    await js(`(() => { const el = document.getElementById('logDamageSel'); el.value = ''; el.dispatchEvent(new Event('change', {bubbles:true})); return true; })()`); await sleep(300);
    check('손상=전체 로 돌아오면 다시 모두 나온다', (await ids()).length === 4);
    // 도면 단추
    const labels = await js(`[...document.querySelectorAll('#drawingTabs .drawing-tab-add')].map(b => b.textContent.trim())`);
    check('도면 탭 줄에는 "도면 추가"만 있고 "도면 관리" 단추는 없다', JSON.stringify(labels) === '["＋ 도면 추가"]', JSON.stringify(labels));
    check('도면 추가 입력창은 여러 장 선택이 가능하다', await js(`document.getElementById('dwmFileInput').multiple === true`));
    check('현재 도면 탭을 누르면 도면 관리 창이 열린다(이름·순서·삭제)', await js(`document.querySelector('#drawingTabs .drawing-tab.active').click(), getComputedStyle(document.getElementById('drawingMgrModal')).display !== 'none'`));
    console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과'); process.exitCode = fail ? 1 : 0;
  } catch (e) { console.log('ERR', e.message); process.exitCode = 1; }
  app.exit(process.exitCode || 0);
});
