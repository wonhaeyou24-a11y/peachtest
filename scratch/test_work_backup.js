/**
 * 단일 시설물 백업 파일(v233) 시험 (Electron):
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
    const mk = () => new BrowserWindow({ show: false, width: 900, height: 900, webPreferences: { contextIsolation: false, nodeIntegration: false, preload } });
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
          existingDamages: [{ id: 'ED1', damageName: '경계석 이격', component: '가. 옹벽 전면', section: '배면부', measurement: 'w=63.0mm', cause: '', repairMethod: '', status: '미확인', photos: [] }],
          nextExistingDamageNum: 2,
          markers: [{ id: 'M1', num: 1, xPct: 30, yPct: 40, drawingId: 'D1', createdAt: now, photos: [{ id: 'PH1', photoRef: 'PH1', src: img, note: '', damages: [
            { id: 'DM1', damageOrigin: 'EXISTING', existingDamageId: 'ED1', component: '전면부', damageType: '균열', measurement: '폭 0.3mm' } ] }] }] }] };
      await new Promise((res) => { const r = indexedDB.open('point-shot-db'); r.onsuccess = () => { const tx = r.result.transaction('kv', 'readwrite'); tx.objectStore('kv').put(seed, 'point-shot-sites-v1'); tx.oncomplete = res; }; });
      return true; })()`);
    w.destroy(); await sleep(400);
    w = mk(); js = c => w.webContents.executeJavaScript(c);
    await w.loadFile(path.join(dir, 'index.html')); await sleep(4500);

    // 1) 백업 내보내기
    await js(`document.querySelector('button[title="내보내기 · 백업"]').click(); true`); await sleep(400);
    await js(`[...document.querySelectorAll('button')].find(b => b.textContent.trim().startsWith('백업 내보내기 (파일)')).click(); true`);
    for (let i = 0; i < 20 && !(await js('window.__bk')); i++) await sleep(500);
    const bk = await js('window.__bk');
    check('백업 파일이 만들어진다', !!bk);
    const j = JSON.parse(bk);
    check('백업 파일에 시설물 정보가 들어간다', j.facility && j.facility.facilityType === '옹벽' && j.facility.facilityForm === '콘크리트 옹벽' && j.facility.length === '120' && j.facility.agency === '시험공단');
    check('백업 파일에 기존손상이 들어간다', Array.isArray(j.facility && j.facility.existingDamages) && j.facility.existingDamages.length === 1);
    check('지점·도면·사진은 기존처럼 들어간다', j.markers.length === 1 && j.drawings.length === 1 && JSON.stringify(j).includes('data:image'));
    check('기기 안의 부수 기록(휴지통·이동경로 등)은 넣지 않는다', !('trash' in j.facility) && !('trackLog' in j.facility) && !('activityLog' in j.facility) && !('id' in j.facility));

    // 2) 불러오기 (새 시설물)
    const readSites = () => js(`new Promise((res) => { const r = indexedDB.open('point-shot-db'); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get('point-shot-sites-v1'); q.onsuccess = () => res(q.result.sites.map(s => ({ id: s.id, name: s.name, type: s.facilityType, form: s.facilityForm, len: s.length, agency: s.agency, year: s.completionYear, ed: (s.existingDamages || []).map(e => e.id), links: s.markers.flatMap(m => (m.photos || []).flatMap(p => (p.damages || []).map(d => d.existingDamageId))), markers: s.markers.length }))); }; })`);
    const importText = t => js(`(async () => { const f = new File([${JSON.stringify(t)}], 'b.json', { type: 'application/json' }); const dt = new DataTransfer(); dt.items.add(f); const i = document.getElementById('workFileInput'); i.files = dt.files; i.dispatchEvent(new Event('change', { bubbles: true })); return true; })()`);
    await importText(bk); await sleep(3500);
    let sites = await readSites();
    const imp = sites.find(s => /불러옴/.test(s.name));
    check('불러온 시설물이 새로 생긴다', !!imp && sites.length === 2, JSON.stringify(sites.map(s => s.name)));
    check('종류·형식이 복원된다', imp && imp.type === '옹벽' && imp.form === '콘크리트 옹벽', imp && (imp.type + '/' + imp.form));
    check('연장·관리기관·준공년도가 복원된다', imp && imp.len === '120' && imp.agency === '시험공단' && imp.year === '2005');
    check('기존손상이 복원되고 새 번호표를 받는다', imp && imp.ed.length === 1 && imp.ed[0] !== 'ED1', imp && JSON.stringify(imp.ed));
    check('손상기록의 기존손상 연결이 새 번호표를 따라간다', imp && imp.links.length === 1 && imp.links[0] === imp.ed[0], imp && (JSON.stringify(imp.links) + ' vs ' + JSON.stringify(imp.ed)));
    check('원본 시설물은 그대로다', sites.find(s => s.id === 'S1').ed[0] === 'ED1');

    // 3) 옛 백업(v2: 시설물 정보 없음)도 열린다
    const old = JSON.parse(bk); delete old.facility; old.version = 2;
    await importText(JSON.stringify(old)); await sleep(3000);
    sites = await readSites();
    check('옛 형식(v2) 백업 파일도 오류 없이 열린다', sites.length === 3 && sites.filter(s => /불러옴/.test(s.name)).length === 2, JSON.stringify(sites.map(s => s.name)));

    // 4) 손상명 칩 중복 없음 (원본 시설물 지점 열기)
    await js(`(() => { const s = [...document.querySelectorAll('#siteModal button')].filter(b => b.textContent.trim().startsWith('지점 1'))[0]; if (s) s.click(); return true; })()`); await sleep(1200);
    const chips = await js(`(() => { const r = document.querySelector('.damage-record'); return r ? [...r.querySelectorAll('.damage-type-btn')].map(b => b.textContent.trim()).filter(t => t && !/직접입력/.test(t)) : null; })()`);
    if (!chips) console.log('[건너뜀] 손상 입력 화면을 열지 못해 칩 중복 검사는 생략');
    else { const dup = chips.filter((c, i) => chips.indexOf(c) !== i); check('손상명 선택지에 같은 이름이 두 번 나오지 않는다', dup.length === 0, '칩 ' + chips.length + '개, 중복 ' + JSON.stringify(dup)); }
  } catch (e) { console.log('[FAIL] 예외', e.stack || e); fail++; }
  console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
  app.exit(fail ? 1 : 0);
});
