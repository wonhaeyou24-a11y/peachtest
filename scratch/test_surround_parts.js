/**
 * v194 데스크 맞춤 — A. FEATURE TEST
 * 실행: node scratch/test_surround_parts.js
 * index.html 의 실제 코드(DM_RELEASES num 0~3, dmSurroundRelease, 형식 목록, 되돌려 찾기, 시설물 정보 입력 칸)를 꺼내 확인한다.
 */
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };

const a = html.indexOf('const DM_RELEASES = [{'), b = html.indexOf('  const dmLatestRelease = () =>');
check('코드 위치를 찾았다', a > 0 && b > a);
const M = new Function('STANDARD_DB', html.slice(a, b) + '\n; return { DM_RELEASES };')({});
const R = M.DM_RELEASES, r2 = R.find(r => r.num === 2), r3 = R.find(r => r.num === 3);
check('버전 0~3 이 있고 가장 큰 num(3)이 새 프로젝트 기본이 된다', R.map(r => r.num).join() === '0,1,2,3' && !!r3 && /주변영향인자/.test(r3.note));
const wall = rel => rel.forms['옹벽'], slope = rel => rel.forms['절토사면'];
const WALLS = Object.keys(wall(r3));
check('num 2 는 바뀌지 않았다 (옹벽 부위에 주변영향인자(…) 없음, 절리/파쇄 형식 하나)', WALLS.every(f => !wall(r2)[f].some(e => /^주변영향인자\(/.test(e.component))) && !slope(r2)['암반사면(절리암반)']);
const comps = (f) => new Set(wall(r3)[f].map(e => e.component));
check('num 3 옹벽: 예전 부위 배수시설 · 배면/사면부 · 통로암거 · 수로암거 · 기타 가 남지 않는다', WALLS.every(f => ['배수시설', '배면/사면부', '통로암거', '수로암거', '기타'].every(c => !comps(f).has(c))), WALLS.map(f => [...comps(f)].join('/')).join(' | '));
const orig = (f, name) => wall(r2)[f].filter(e => e.damageType === name);
check('통로암거 · 수로암거 손상은 주변영향인자(부대시설) 로 옮겨진다', WALLS.every(f => wall(r3)[f].filter(e => /^(통로|수로)암거/.test(e.damageType)).every(e => e.component === '주변영향인자(부대시설)') && wall(r3)[f].some(e => /^통로암거/.test(e.damageType))));
check('배수시설 부위 손상은 주변영향인자(배수시설), 배면/사면부는 (사면상태) 로 옮겨진다', WALLS.every(f => wall(r2)[f].filter(e => e.component === '배수시설').every(e => wall(r3)[f].some(x => x.damageType === e.damageType && x.component === '주변영향인자(배수시설)')) && wall(r2)[f].filter(e => e.component === '배면/사면부').every(e => wall(r3)[f].some(x => x.damageType === e.damageType && x.component === '주변영향인자(사면상태)'))));
check('손상명은 하나도 바뀌거나 빠지지 않고 공중이용부위 항목만 늘었다', WALLS.every(f => { const n2 = wall(r2)[f].map(e => e.damageType).sort().join('|'), n3 = wall(r3)[f].filter(e => e.component !== '공중이용부위').map(e => e.damageType).sort().join('|'); return n2 === n3; }));
check('옹벽 공중이용부위: 추락방지시설 · 도로포장 · 신축이음 · 환기구 덮개 4개가 모든 형식에 있다 (데스크가 이 단어로 읽는다)', WALLS.every(f => { const p = wall(r3)[f].filter(e => e.component === '공중이용부위').map(e => e.damageType).join('|'); return /난간/.test(p) && /포장/.test(p) && /신축/.test(p) && /덮개/.test(p); }));
check('절토사면: 절리암반 · 파쇄암반 형식이 생기고 내용은 예전 절리/파쇄암반과 같다, 예전 형식도 그대로', JSON.stringify(slope(r3)['암반사면(절리암반)']) === JSON.stringify(slope(r2)['암반사면(절리/파쇄암반)']) && JSON.stringify(slope(r3)['암반사면(파쇄암반)']) === JSON.stringify(slope(r2)['암반사면(절리/파쇄암반)']) && JSON.stringify(slope(r3)['암반사면(절리/파쇄암반)']) === JSON.stringify(slope(r2)['암반사면(절리/파쇄암반)']));
check('절토사면 다른 형식(토사 · 연약 · 혼합)은 num 2 와 같다', ['토사사면', '암반사면(연약암반)', '혼합사면'].every(f => JSON.stringify(slope(r3)[f]) === JSON.stringify(slope(r2)[f])));
check('시설물 형식 목록에 절리암반 · 파쇄암반 이 있고 예전 이름도 남아 있다', /'절토사면': \[[^\]]*암반사면\(절리암반\)[^\]]*암반사면\(파쇄암반\)[^\]]*암반사면\(절리\/파쇄암반\)/.test(html));
check('새 형식이 마스터에 없을 때 예전 형식 목록으로 되돌려 찾는 코드가 있다', /5\. \(v194\)[\s\S]{0,300}resolveDamageStandard\(normType, '암반사면\(절리\/파쇄암반\)'\)/.test(html));
check('옹벽 전경 부위 목록이 새 부위 이름을 쓴다', /'옹벽': \['전면부', '지반·기초부', '주변영향인자\(배수시설\)', '주변영향인자\(사면상태\)', '주변영향인자\(부대시설\)', '공중이용부위', '기타'\]/.test(html));
check('시설물 정보 창에 사면 유무 입력이 있고 읽기 · 저장 · 만들기에 모두 쓰인다', html.includes('id="fmSlopeExists"') && (html.match(/fmSlopeExists/g) || []).length >= 6 && html.includes("site.slopeExists = fmSlopeExists.value || '';") && html.includes("slopeExists: fmSlopeExists.value || '',"));
check('PS_BUILD 와 서비스워커 캐시 이름이 v194 다', /const PS_BUILD = 'v(19[4-9]|2\d\d)'/.test(html) && /v(19[4-9]|2\d\d)/.test(fs.readFileSync(path.join(__dirname, '..', 'service-worker.js'), 'utf8')));
console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과'); process.exit(fail ? 1 : 0);
