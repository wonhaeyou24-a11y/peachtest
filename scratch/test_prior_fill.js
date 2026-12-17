/**
 * 전차 지점에서 손상 추가 시 전차값(부위·손상명·규모)이 채워져 보이는지 시험 (Electron)
 * 실행: <desk>/node_modules/.bin/electron scratch/test_prior_pin_drag.js
 *  - 미리 찍은(priorId, 사진 없음) 지점을 끌면 위치가 바뀌어 저장된다
 *  - 사진이 있는 지점·일반 지점은 끌어도 옮겨지지 않고, 짧게 누르면 기존처럼 열린다
 */
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-fill-'));
app.setPath('userData', tmp);
app.on('window-all-closed', () => {});
const dir = path.join(tmp, 'site'); fs.mkdirSync(dir);
fs.copyFileSync(path.join(__dirname, '..', 'index.html'), path.join(dir, 'index.html'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };
const preload = path.join(tmp, 'preload.js');
fs.writeFileSync(preload, 'window.alert = () => {}; window.confirm = () => true;');

app.whenReady().then(async () => {
  try {
    const mk = () => new BrowserWindow({ show: false, width: 420, height: 900, webPreferences: { contextIsolation: false, nodeIntegration: false, preload } });
    let w = mk(); let js = c => w.webContents.executeJavaScript(c);
    await w.loadFile(path.join(dir, 'index.html')); await sleep(3000);
    await js(`(async () => {
      const cv = document.createElement('canvas'); cv.width = 800; cv.height = 400; const g = cv.getContext('2d'); g.fillStyle = '#ddd'; g.fillRect(0, 0, 800, 400);
      const img = cv.toDataURL('image/png'); const now = new Date().toISOString();
      const seed = { schemaVersion: 1, currentSiteId: 'S1', currentProjectId: 'P1', deletedSites: [],
        projects: [{ id: 'P1', name: '기본 프로젝트', createdAt: now }],
        sites: [{ id: 'S1', name: '시험 옹벽', projectId: 'P1', nextNum: 3, mode: 'image', facilityType: '옹벽', facilityForm: '보강토 옹벽', currentDrawingId: 'D1',
          drawings: [{ id: 'D1', name: '도면', imageSrc: img, calib: { p1: { x: 10, y: 50, m: 0 }, p2: { x: 90, y: 50, m: 80 }, ar: 2 } }],
          existingDamages: [{ id: 'ED1', damageName: '경계석 이격', component: '가. 옹벽 전면', section: '배면부', measurement: 'w=63.0mm, L=0.15m', cause: '', repairMethod: '', status: '미확인', photos: [] }],
          markers: [{ id: 'M1', num: 1, xPct: 30, yPct: 40, drawingId: 'D1', priorId: 'ED1', lat: 37.5, lng: 127.0, locationSource: 'device-gps', createdAt: now, photos: [{ id: 'PH1', photoRef: 'PH1', src: img, note: '', damages: [] }] }] }] };
      await new Promise((res) => { const r = indexedDB.open('point-shot-db'); r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); tx.objectStore('kv').put(seed, 'point-shot-sites-v1'); tx.oncomplete = res; }; });
      return true; })()`);
    w.destroy(); await sleep(400);
    w = mk(); js = c => w.webContents.executeJavaScript(c);
    w.webContents.on('console-message', (...a) => { const s = JSON.stringify(a); if (s.includes('DBG')) console.log(s.slice(0, 900)); });
    await w.loadFile(path.join(dir, 'index.html')); await sleep(4500);
    // 상세 창 열기: 지점 짧게 누르기
    const fire = (type, x, y, id) => js(`(() => { const el = document.querySelector('.marker[data-id="${id}"]'); el.dispatchEvent(new PointerEvent('${type}', { bubbles: true, clientX: ${x}, clientY: ${y}, pointerId: 1, pointerType: 'mouse', button: 0, isPrimary: true })); return true; })()`);
    const r = await js(`(() => { const e = document.querySelector('.marker[data-id="M1"]'); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; })()`);
    check('지점이 보인다', !!r);
    await fire('pointerdown', r.x, r.y, 'M1'); await fire('pointerup', r.x, r.y, 'M1'); await js(`document.querySelector('.marker[data-id="M1"]').click(); true`);
    await sleep(1200);
    console.log('OPEN', await js(`[...document.querySelectorAll('.damage-add-inner')].length + '/' + document.querySelectorAll('.damage-record').length`));
    await js(`(() => { const b = document.querySelector('.damage-add-inner'); if (b) b.click(); return true; })()`);
    await sleep(800);
    const txt = await js(`(() => { const r = document.querySelector('.damage-record'); return r ? r.innerText : ''; })()`);
    console.log(txt.slice(0, 700));
    const act = await js(`[...document.querySelectorAll('.damage-record .damage-type-btn.active')].map(b => b.textContent)`);
    check('구간 칸에 적혀 온 부위(배면부)가 부위 칩으로 선택돼 보인다', act.includes('배면부'), JSON.stringify(act));
    check('손상명 칩에 전차 손상명(경계석 이격)이 선택돼 보인다', act.includes('경계석 이격'), JSON.stringify(act));
    const vals = await js(`[...document.querySelectorAll('.damage-record input')].filter(i => i.type !== 'checkbox').map(i => i.value)`);
    console.log('VALS', JSON.stringify(vals));
    check('규모가 전차값으로 칸에 들어간다 (폭 63 · 길이 0.15)', vals.includes('63.0') && vals.includes('0.15'), JSON.stringify(vals));
    check('마스터 반영 요청 상자가 나오지 않는다', !/마스터 반영 요청/.test(txt));
    check('전차 연결 줄이 한 줄로 짧다', /전차 연결 · 전차값 그대로/.test(txt) && !/달라진 것만/.test(txt));
    await js(`(() => { window.confirm = () => true; const b = document.querySelector('.thumb-delete'); if (b) b.click(); return true; })()`);   // v224: 사진 삭제에 확인창이 생김 → 시험은 자동 승인
    await sleep(1000);
    const saved = await js(`new Promise((res) => { const r = indexedDB.open('point-shot-db'); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get('point-shot-sites-v1'); q.onsuccess = () => { const v = q.result; const ms = ((v.sites || [])[0] || {}).markers || []; res(JSON.stringify(ms.map(m => [m.id, m.lat, (m.photos || []).length, m.priorId]))); }; }; })`);
    console.log('SAVED', saved);
    check('전차 지점의 사진을 지우면 지점·전차 연결은 남고 지도 좌표만 비워진다', /\["M1",null,0,"ED1"\]/.test(saved), saved);
  } catch (e) { console.log('[FAIL] 예외', e.stack || e); fail++; }
  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  app.exit(fail ? 1 : 0);
});
