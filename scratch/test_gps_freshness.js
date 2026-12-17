/**
 * GPS 신선도·복귀·오류 안내 시험 (v229). 가짜 geolocation 으로 확인한다.
 * 실행: <desk>/node_modules/.bin/electron scratch/test_gps_freshness.js
 */
const { app, BrowserWindow } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-gps-'));
app.setPath('userData', tmp);
app.on('window-all-closed', () => {});
const dir = path.join(tmp, 'site'); fs.mkdirSync(dir);
fs.copyFileSync(path.join(__dirname, '..', 'index.html'), path.join(dir, 'index.html'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };

const preload = path.join(tmp, 'preload.js');
fs.writeFileSync(preload, `
  window.__g = { watchCalls: 0, clearCalls: 0, onOk: null, onErr: null, curMode: 'ok', curCalls: 0 };
  const pos = (ageMs) => ({ coords: { latitude: 37.5, longitude: 127.0, accuracy: 5, altitude: null, heading: null, speed: null }, timestamp: Date.now() - ageMs });
  window.__pos = pos;
  Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
    watchPosition(ok, err) { window.__g.watchCalls++; window.__g.onOk = ok; window.__g.onErr = err; return window.__g.watchCalls; },
    clearWatch() { window.__g.clearCalls++; },
    getCurrentPosition(ok, err) { window.__g.curCalls++; setTimeout(() => window.__g.curMode === 'ok' ? ok(pos(0)) : err({ code: 3, message: 'timeout' }), 20); }
  } });
`);

app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false, webPreferences: { contextIsolation: false, nodeIntegration: false, preload } });
  const ev = c => w.webContents.executeJavaScript(c);
  try {
    await w.loadFile(path.join(dir, 'index.html'));
    await sleep(2500);
    check('시작 시 감시 1회 등록', (await ev('__g.watchCalls')) === 1);

    // 오류 종류별 안내
    for (const [code, want] of [[1, '권한'], [2, '신호 없음'], [3, '응답 지연']]) {
      await ev(`__g.onErr({code:${code}, message:'x'})`);
      const t = await ev(`document.getElementById('sbGps').textContent`);
      check(`오류 코드 ${code} 안내`, t.includes(want), t);
    }
    check('시간초과를 "권한 없음"으로 안 보임', !(await ev(`(__g.onErr({code:3}), document.getElementById('sbGps').textContent)`)).includes('권한'));

    // 정상 위치 → 오류 해제
    await ev(`__g.onOk(__pos(0))`);
    const ok1 = await ev(`document.getElementById('sbGps').textContent`);
    check('정상 위치 수신 시 오류 표시 해제', ok1.startsWith('📍'), ok1);

    // 오래된 위치 표시
    await ev(`__g.onOk(__pos(90000))`);
    check('90초 전 위치는 경과 시간 표시', (await ev(`document.getElementById('sbGps').textContent`)).includes('분 전'));

    // 복귀: 짧게(3초) 비움 → 재등록 안 함, 길게(20초) → 재등록 (시계를 앞당겨 흉내)
    const away = (sec) => ev(`(function(){ const real = Date.now; window.__hid = true;
      document.dispatchEvent(new Event('visibilitychange'));
      Date.now = () => real() + ${sec * 1000}; window.__hid = false;
      document.dispatchEvent(new Event('visibilitychange')); Date.now = real; })()`);
    await ev(`Object.defineProperty(document, 'visibilityState', { get: () => window.__hid ? 'hidden' : 'visible', configurable: true }); 0`);
    const before = await ev('__g.watchCalls');
    await away(3);
    check('3초 비우면 재등록 안 함', (await ev('__g.watchCalls')) === before);
    await away(20);
    check('20초 비우면 감시 재등록', (await ev('__g.watchCalls')) === before + 1 && (await ev('__g.clearCalls')) >= 1);

    // 신선도: 오래된 위치 + 새로받기 성공 → 새 위치 사용
    await ev(`__g.onOk(__pos(120000)); __g.curCalls = 0; __g.curMode = 'ok'`);
    const r1 = await ev(`__psGps.fresh().then(r => ({ stale: r.stale, calls: __g.curCalls }))`);
    check('오래된 위치는 새로 받아 사용', r1.stale === false && r1.calls === 1, JSON.stringify(r1));
    const r2 = await ev(`(__g.curCalls = 0, __psGps.fresh().then(r => ({ stale: r.stale, calls: __g.curCalls })))`);
    check('신선한 위치면 추가 요청 없음', r2.stale === false && r2.calls === 0, JSON.stringify(r2));
    // 새로받기 실패 → stale, 사진은 좌표 없음
    await ev(`__g.onOk(__pos(120000)); __g.curCalls = 0; __g.curMode = 'fail'; __psGps.resetFail()`);
    const r3 = await ev(`__psGps.fresh().then(r => ({ stale: r.stale }))`);
    check('새로받기 실패 시 stale 표시', r3.stale === true);
    check('사진에는 오래된 좌표를 붙이지 않음', (await ev(`__psGps.forPhoto().then(g => g === null)`)));
    const calls = await ev('__g.curCalls');
    check('연달아 실패해도 재요청을 반복하지 않음', calls === 1, 'calls=' + calls);
    // 감시가 새 위치를 줬는데 새로받기가 실패하는 경우 아님: 신선하면 사진에 붙는다
    await ev(`__g.onOk(__pos(0))`);
    check('신선한 위치는 사진에 붙음', (await ev(`__psGps.forPhoto().then(g => !!g)`)));
    // 위치를 한 번도 못 받은 새 창
    const w2 = new BrowserWindow({ show: false, webPreferences: { contextIsolation: false, nodeIntegration: false, preload } });
    await w2.loadFile(path.join(dir, 'index.html')); await sleep(2000);
    await w2.webContents.executeJavaScript(`__g.curMode = 'fail'`);
    check('위치를 한 번도 못 받으면 null', (await w2.webContents.executeJavaScript(`__psGps.fresh().then(r => r === null)`)));
  } catch (e) { check('시험 실행', false, e.stack || e.message); }
  console.log(fail ? `\n실패 ${fail}건` : '\n전부 통과');
  app.exit(fail ? 1 : 0);
});
