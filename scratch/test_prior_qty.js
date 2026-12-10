/**
 * 전차 손상 수량 읽기(priorQty)·겹침 밀기(priorNudge) 시험
 * 실행: node scratch/test_prior_qty.js   (index.html 의 실제 함수를 꺼내 쓴다 — 예전처럼 복사본을 두지 않는다)
 */
const fs = require('fs'), path = require('path'), assert = require('assert');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
function grab(name){
  const i = html.indexOf('  function ' + name + '(');
  if(i < 0) throw new Error(name + ' 함수를 index.html 에서 찾지 못함');
  const j = html.indexOf('\n  }\n', i);
  return html.slice(i, j + 5);
}
const { priorQty, priorNudge } = new Function(grab('priorQty') + grab('priorNudge') + '; return { priorQty, priorNudge };')();
let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if(!ok) fail++; };
const cases = [
  ['V=2×3×1.5㎥', 9, '㎥'], ['체적 4.5㎥', 4.5, '㎥'], ['A=4×5㎡', 20, '㎡'], ['면적 12.5㎡', 12.5, '㎡'],
  ['L=10m', 10, 'm'], ['L=10m 3개', 30, 'm'], ['5개소', 5, '개소'], ['', null, ''], ['설명만 있음', null, ''],
];
cases.forEach(([s, q, u]) => { const r = priorQty(s); check(`수량 "${s}"`, r.quantity === q && r.unit === u, JSON.stringify(r)); });
const z = priorNudge(50, 50, [[50, 50]]);
check('같은 자리에 이미 지점이 있으면 세로로 비켜 둔다', z.yPct !== 50 && z.xPct === 50, JSON.stringify(z));
const z2 = priorNudge(10, 50, [[50, 50]]);
check('겹치지 않으면 그대로 둔다', z2.yPct === 50 && z2.xPct === 10, JSON.stringify(z2));
console.log(fail ? `실패 ${fail}` : '전부 통과'); process.exit(fail ? 1 : 0);
