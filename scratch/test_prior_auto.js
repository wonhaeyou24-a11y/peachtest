/** 전차손상 자동 미리 찍기 + 전차 연결 시 부위 채움 시험 (v211). 실행: node scratch/test_prior_auto.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };
function skip(src, j) {
  let depth = 0, k = j, str = null, line = false, block = false;
  for (; k < src.length; k++) {
    const c = src[k], n = src[k + 1];
    if (line) { if (c === '\n') line = false; continue; }
    if (block) { if (c === '*' && n === '/') { block = false; k++; } continue; }
    if (str) { if (c === '\\') { k++; continue; } if (c === str) str = null; continue; }
    if (c === '/' && n === '/') { line = true; continue; }
    if (c === '/' && n === '*') { block = true; continue; }
    if (c === '"' || c === "'" || c === '`') { str = c; continue; }
    if (c === '{' || c === '[') depth++; else if (c === '}' || c === ']') { depth--; if (depth === 0) { k++; break; } }
  }
  return k;
}
function extractFn(header) { const i = html.indexOf(header); if (i < 0) throw new Error('없음: ' + header); const j = html.indexOf('{', html.indexOf(')', i)); return html.slice(i, skip(html, j)); }
function extractConst(header) { const i = html.indexOf(header); if (i < 0) throw new Error('없음: ' + header); const j = html.indexOf('[', i + header.length - 1); return html.slice(i, skip(html, j)) + ';'; }


const PRIOR_REAL_SECTION_RE_SRC = html.slice(html.indexOf('const PRIOR_REAL_SECTION_RE'), html.indexOf('\n', html.indexOf('const PRIOR_REAL_SECTION_RE')));
const fns = PRIOR_REAL_SECTION_RE_SRC + '\n' + ['function calibUsable', 'function priorPositionM', 'function priorXYFromStation', 'function priorNudge', 'function priorSortEds', 'function priorPartOf', 'function priorSectionOf', 'function priorEdLabel', 'function priorAutoPremark', 'function priorClearAutoGeo', 'function priorApplyPendingLink'].map(h => extractFn(h)).join('\n');
const ls = {}; const logs = [];
const ctx = { console, localStorage: { getItem: k => ls[k] || null, setItem: (k, v) => { ls[k] = v; } }, JSON, Set, Math, Array, String, Number, Object, parseInt, parseFloat, isFinite,
  PRIOR_AUTOPLACED_KEY: 'ps_prior_autoplaced', priorPlaceMode: null, markers: [], existingDamages: [], logActivity: m => logs.push(m), renderMarkers() {}, scheduleRecordListRefresh() {}, saveState() {}, showToast() {},
  needsReopenConfirm: () => false, priorLinkMap: () => new Map(), priorShowBanner() {}, seedMeasurementItemsFromText() {}, priorPendingLink: null,
  newMarkerBase: (o) => Object.assign({ id: 'M' + (ctx.markers.length + 1), photos: [] }, o),
  currentDrawingObj: () => ({ id: 'D1', name: '도면', calib: { p1: { x: 10, y: 50, m: 0 }, p2: { x: 90, y: 50, m: 80 } } }),
  currentSiteObj: () => ({ id: 'S1', facilityType: 'x', facilityForm: 'y' }),
  resolveDamageStandard: () => [{ component: '전면부', damageType: '균열' }, { component: '배면부', damageType: '누수' }] };
vm.createContext(ctx);
vm.runInContext(fns.replace(/const PRIOR_AUTOPLACED_KEY[^\n]*\n/, ''), ctx);
ctx.existingDamages = [
  { id: 'A', damageName: '균열', drawingPosition: '40', status: '미확인', part: '배면부', externalId: 'cadqty:F:1:균열' },
  { id: 'B', damageName: '누수', drawingPosition: '', status: '미확인', drawingId: 'D1', xPct: 33, yPct: 44, part: '전면부' },
  { id: 'C', damageName: '위치없음', drawingPosition: '', status: '미확인' },
  { id: 'D', damageName: '다른도면', drawingPosition: '10', status: '미확인', drawingId: 'D2', xPct: 5, yPct: 5 }
];
vm.runInContext('priorAutoPremark()', ctx);
check('도면이 열려 있으면 위치를 읽을 수 있는 전차 손상만 묻지 않고 찍는다 (2곳)', ctx.markers.length === 2, ctx.markers.map(m => m.priorId).join());
const a = ctx.markers.find(m => m.priorId === 'A'), b = ctx.markers.find(m => m.priorId === 'B');
check('위치(m)+눈금으로 환산 (40m → 가로 50%)', a && Math.abs(a.xPct - 50) < 0.01);
check('데스크가 올린 도면 좌표를 그대로 쓴다', b && b.xPct === 33 && b.yPct === 44);
vm.runInContext('priorAutoPremark()', ctx);
check('다시 불러도 중복으로 찍지 않는다', ctx.markers.length === 2);
ctx.markers.length = 0;
vm.runInContext('priorAutoPremark()', ctx);
check('사용자가 지운 지점은 다시 찍지 않는다', ctx.markers.length === 0);
check('표시 이름에 내부 번호(cadqty…)가 없다', vm.runInContext("priorEdLabel(existingDamages[0])", ctx) === '배면부 균열');
ctx.priorPendingLink = { edId: 'A' };
const d = { component: '', section: '', damageType: '', measurement: '' };
vm.runInContext('priorApplyPendingLink', ctx)(d);
check('전차를 잇는 손상기록에 부위·손상명이 채워진다 (배면부·균열)', d.component === '배면부' && d.damageType === '균열' && d.damageOrigin === 'EXISTING', JSON.stringify(d));
const g1 = { num: 1, priorId: 'A', photos: [], lat: 37.5, lng: 127, gps: { a: 1 }, locationSource: 'device-gps' };
ctx.g1 = g1; vm.runInContext('priorClearAutoGeo(g1)', ctx);
check('전차 미리 찍은 지점의 마지막 사진을 지우면 자동 연계된 지도 좌표가 비워진다', g1.lat === null && g1.lng === null && g1.locationSource === 'manual');
const g2 = { num: 2, priorId: 'A', photos: [{}], lat: 37.5, lng: 127, locationSource: 'device-gps' };
ctx.g2 = g2; vm.runInContext('priorClearAutoGeo(g2)', ctx);
check('사진이 남아 있으면 좌표를 비우지 않는다', g2.lat === 37.5);
const g3 = { num: 3, priorId: 'A', photos: [], lat: 37.5, lng: 127, locationSource: 'manual' };
ctx.g3 = g3; vm.runInContext('priorClearAutoGeo(g3)', ctx);
check('사용자가 직접 정한 좌표(manual)는 비우지 않는다', g3.lat === 37.5);
const g4 = { num: 4, photos: [], lat: 37.5, lng: 127, locationSource: 'device-gps' };
ctx.g4 = g4; vm.runInContext('priorClearAutoGeo(g4)', ctx);
check('전차 지점이 아닌 일반 지점은 건드리지 않는다', g4.lat === 37.5);
console.log(fail ? `\n실패 ${fail}건` : '\n전부 통과'); process.exit(fail ? 1 : 0);
