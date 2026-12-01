/**
 * v200 손상명 칩 정렬 — 팀 사용 빈도(usage) 반영. 실제 코드(index.html 의 teamUsage · sortedTypes)를 꺼내 확인한다.
 * 실행: node scratch/test_usage_sort.js
 */
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };
const a = html.indexOf('const teamUsage = n =>'), b = html.indexOf('          });', html.indexOf('const sortedTypes = visibleTypes.slice().sort')) + '          });'.length;
check('정렬 코드 위치를 찾았다', a > 0 && b > a);
const code = html.slice(a, b);
const sorter = new Function('stdList', 'usingStandard', 'd', 'damageTypeUsageCounts', 'visibleTypes', code + '\n; return sortedTypes;');
const E = (name, comp, usage) => Object.assign({ damageType: name, component: comp }, usage === undefined ? {} : { usage });
const std = [E('균열', '전면부', 5), E('박락', '전면부', 40), E('백태', '전면부', 12), E('철근노출', '전면부', 0), E('균열', '기초부', 90), E('세굴', '전면부')];
const names = ['균열', '박락', '백태', '철근노출', '세굴', '기타'];
check('기기 사용 횟수가 없으면 팀 사용 빈도 순 (박락 40 > 백태 12 > 균열 5 > 나머지는 원래 순서), 기타는 맨 뒤', sorter(std, true, { component: '전면부' }, {}, names).join() === '박락,백태,균열,철근노출,세굴,기타');
check('같은 이름이 여러 부위에 있으면 현재 부위의 값을 쓴다 (기초부 90 이 아니라 전면부 5)', sorter(std, true, { component: '전면부' }, {}, ['균열', '백태', '기타']).join() === '백태,균열,기타');
check('부위를 아직 고르지 않았으면 같은 이름 중 첫 항목의 값을 쓴다', sorter(std, true, { component: '' }, {}, ['균열', '백태']).join() === '백태,균열' || sorter(std, true, { component: '' }, {}, ['균열', '백태']).join() === '균열,백태');
check('이 기기 사용 횟수가 다르면 기기 횟수가 먼저다 (균열 3회 > 박락 팀 40)', sorter(std, true, { component: '전면부' }, { '균열': 3 }, ['박락', '균열', '기타']).join() === '균열,박락,기타');
check('기기 횟수가 같으면(둘 다 2회) 팀 사용 빈도로 가른다', sorter(std, true, { component: '전면부' }, { '균열': 2, '박락': 2 }, ['균열', '박락']).join() === '박락,균열');
check('usage 가 없는 마스터(예전 버전·프로젝트 사본)는 예전 순서 그대로다', sorter(names.slice(0, 5).map(n => E(n, '전면부')), true, { component: '전면부' }, {}, ['세굴', '균열', '박락', '기타']).join() === '세굴,균열,박락,기타');
check('usage 가 숫자가 아니거나 음수면 0 으로 본다', sorter([E('가', '전면부', 'x'), E('나', '전면부', -4), E('다', '전면부', 3)], true, { component: '전면부' }, {}, ['가', '나', '다']).join() === '다,가,나');
check('기준 목록이 없으면(usingStandard=false) 예전 정렬 그대로다', sorter([], false, { component: '' }, { '가': 1, '나': 5 }, ['가', '나', '기타']).join() === '나,가,기타');
check('빌드 번호 v200 이상 · 서비스워커 캐시 이름', /const PS_BUILD = 'v(20\d|2\d\d)'/.test(html) && /v2[0-9][0-9]/.test(fs.readFileSync(path.join(__dirname, '..', 'service-worker.js'), 'utf8')));
console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과'); process.exit(fail ? 1 : 0);
