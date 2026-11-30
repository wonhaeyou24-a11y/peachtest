/**
 * v193 사면 보강시설물 조사 입력 — A. FEATURE TEST
 * 실행: node scratch/test_reinforce_parts.js
 * index.html 의 실제 코드(DM_RELEASES num 0~2, dmReinforceRelease, psAnchorToken*)를 꺼내 실제 손상마스터(num 1)에 적용해 확인한다.
 * 화면(손상기록 카드의 앵커 번호 입력)은 코드 존재만 확인하고, 동작은 실브라우저에서 따로 본다.
 */
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };

const a = html.indexOf('const DM_RELEASES = [{'), b = html.indexOf('  const dmLatestRelease = () =>');
check('코드 위치를 찾았다', a > 0 && b > a);
const code = html.slice(a, b);
const M = new Function('STANDARD_DB', code + '\n; return { DM_RELEASES, dmReinforceRelease, psAnchorTokenParse, psAnchorTokenSet, PS_REINFORCE_PARTS };')({});
const R = M.DM_RELEASES, r1 = R.find(r => r.num === 1), r2 = R.find(r => r.num === 2);
const FORMS = ['토사사면', '암반사면(연약암반)', '암반사면(절리/파쇄암반)', '혼합사면'];

check('손상마스터 버전은 0 · 1 · 2 · 3 (v194 에서 3 추가). num 2 가 보강시설 버전이다', R.map(r => r.num).join() === '0,1,2,3' && !!r2 && /보강시설/.test(r2.note));
const comps = (rel, form) => new Set(rel.forms['절토사면'][form].map(e => e.component));
const WITH_OLD = FORMS.filter(f => r1.forms['절토사면'][f].some(e => e.component === '보강시설' && e.damageType === '앵커 누수'));   // 예전 앵커 누수 항목이 있던 형식 (토사사면에는 원래 없음)
check('num 1 은 바뀌지 않았다 (보강시설(…) 부위 없음, 예전 보강시설 앵커 항목 그대로)', FORMS.every(f => ![...comps(r1, f)].some(c => /^보강시설\(/.test(c))) && WITH_OLD.length >= 3, WITH_OLD.join('|'));
check('num 2: 절토사면 4개 형식 모두에 부위 보강시설(기대기식옹벽 · 계단식옹벽 · 돌망태옹벽 · 격자블럭 · 앵커) 5개가 생겼다', FORMS.every(f => M.PS_REINFORCE_PARTS.every(p => comps(r2, f).has(p))), FORMS.map(f => [...comps(r2, f)].filter(c => /^보강시설\(/.test(c)).length).join());
const anc = f => r2.forms['절토사면'][f].filter(e => e.component === '보강시설(앵커)');
check('보강시설(앵커)에 앵커 손상명이 있고 모두 "앵커"로 시작한다 (데스크가 이 이름으로 앵커를 읽는다)', FORMS.every(f => anc(f).length >= 12 && anc(f).every(e => /^앵커/.test(e.damageType))));
check('"앵커 양호"가 있고 보수방안이 없다 (양호 앵커도 기록해 사진을 남긴다)', FORMS.every(f => { const e = anc(f).find(x => x.damageType === '앵커 양호'); return e && e.repairOptions.length === 0; }));
check('예전 앵커 누수의 원인·조사항목은 새 부위로 그대로 옮겨졌다 (예전 항목이 있던 형식)', WITH_OLD.every(f => { const o = r1.forms['절토사면'][f].find(e => e.component === '보강시설' && e.damageType === '앵커 누수'), n = anc(f).find(e => e.damageType === '앵커 누수'); return n && o && n.cause === o.cause && n.investigationItems === o.investigationItems; }));
check('예전 "보강시설" 부위에는 앵커 항목이 남지 않고, 록볼트·소일네일링 등 나머지는 그대로 남는다', FORMS.every(f => !r2.forms['절토사면'][f].some(e => e.component === '보강시설' && /^앵커/.test(e.damageType)) && r2.forms['절토사면'][f].filter(e => e.component === '보강시설').length === r1.forms['절토사면'][f].filter(e => e.component === '보강시설' && !/^앵커/.test(e.damageType)).length));
check('기존 부위(상부자연사면 · 사면부 · 사면하부 …)의 손상명은 하나도 바뀌지 않았다', FORMS.every(f => JSON.stringify(r2.forms['절토사면'][f].filter(e => !/^보강시설/.test(e.component))) === JSON.stringify(r1.forms['절토사면'][f].filter(e => !/^보강시설/.test(e.component)))));
check('옹벽 마스터는 num 1 과 완전히 같다', JSON.stringify(r2.forms['옹벽']) === JSON.stringify(r1.forms['옹벽']));
const wallPart = f => r2.forms['절토사면'][f].filter(e => e.component === '보강시설(기대기식옹벽)').map(e => e.damageType);
check('보강시설(기대기식옹벽)·(계단식옹벽)에는 콘크리트옹벽 손상명(균열 · 파손 및 손상 · 철근노출 …)이, (돌망태옹벽)에는 채움재 유실 등이 들어 있다', FORMS.every(f => wallPart(f).includes('균열') && wallPart(f).includes('철근노출') && r2.forms['절토사면'][f].some(e => e.component === '보강시설(돌망태옹벽)' && e.damageType === '채움재 유실') && r2.forms['절토사면'][f].some(e => e.component === '보강시설(계단식옹벽)' && e.damageType === '균열')), FORMS.map(wallPart).map(x => x.length).join());
check('격자블럭에 파손 · 균열 · 하부(배면) 공동 손상명이 있다', FORMS.every(f => ['격자블럭 파손', '격자블럭 균열', '격자블럭 하부(배면) 공동'].every(n => r2.forms['절토사면'][f].some(e => e.component === '보강시설(격자블럭)' && e.damageType === n))));
check('새 버전을 다시 한 번 적용해도 더 늘어나지 않는다 (이미 반영된 형식은 건드리지 않음)', JSON.stringify(M.dmReinforceRelease(r2.forms)) === JSON.stringify(r2.forms));
check('원본(num 1)을 건드리지 않고 복사해서 만든다 (반복 호출해도 num 1 불변)', (() => { const before = JSON.stringify(r1.forms); M.dmReinforceRelease(r1.forms); return JSON.stringify(r1.forms) === before; })());
check('빈 입력·절토사면이 없는 입력에도 오류 없이 돌아간다', JSON.stringify(M.dmReinforceRelease(null)) === '{}' && JSON.stringify(M.dmReinforceRelease({ '옹벽': {} })) === '{"옹벽":{}}');

// 앵커 번호 표시
const P = M.psAnchorTokenParse, S = M.psAnchorTokenSet;
check('표시 읽기: [앵커 1-5] · [앵커 계단식 2-3] · 없음', JSON.stringify(P('[앵커 1-5]')) === '{"tier":"1","no":"5","hint":""}' && P('[앵커 계단식 2-3] 두부캡 확인').hint === '계단' && P('[앵커 계단식 2-3] 두부캡 확인').tier === '2' && P('두부캡 확인').no === '' && P('').no === '');
check('표시 쓰기: 번호를 넣으면 [앵커 1-5] 가 맨 앞에 붙고 다른 글은 보존된다', S('', '1', '5', '') === '[앵커 1-5]' && S('누수 확인', '2', '10', '계단') === '[앵커 계단 2-10] 누수 확인');
check('표시 바꾸기: 이미 있는 표시는 하나만 남기고 바꾼다 (중복 안 됨), 번호를 비우면 표시만 지우고 다른 글은 남긴다', S('[앵커 1-5] 누수 확인', '1', '6', '') === '[앵커 1-6] 누수 확인' && S('[앵커 1-5] 누수 확인', '', '', '') === '누수 확인' && S('[앵커 1-5]', '', '', '') === '' && (S(S('a', '1', '1', ''), '1', '2', '').match(/\[앵커/g) || []).length === 1);
check('쓴 표시를 다시 읽으면 같은 값이 나온다 (데스크 규칙과 같은 형식)', (() => { const t = S('', '12', '34', '격자'); const p = P(t); return p.tier === '12' && p.no === '34' && p.hint === '격자'; })());
check('잘못된 값(0 · 음수 · 글자)은 번호로 치지 않는다', S('메모', '0', '5', '') === '메모' && S('메모', 'a', '5', '') === '메모' && S('메모', '-1', '5', '') === '메모');

// 코드 연결 확인
check('손상기록 카드에 앵커 번호 입력이 있고 점검의견 입력과 동기화된다', html.includes("al.textContent = '앵커 번호 (단-번호)") && html.includes('anchorSyncComment = ()=>{ cInput.value') && html.includes('psAnchorTokenSet(d.investigatorComment'));
check('앵커 번호 입력은 손상명이 앵커로 시작할 때만 나온다', html.includes("if(/^앵커/.test(String(d.damageType || '').trim())){"));
check('빌드 번호 v193 이상 · 서비스워커 캐시 이름도 같이 올렸다', /const PS_BUILD = 'v(19[3-9]|2\d\d)'/.test(html) && /point-shot-v(19[3-9]|2\d\d)/.test(fs.readFileSync(path.join(__dirname, '..', 'service-worker.js'), 'utf8')));
console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과'); process.exit(fail ? 1 : 0);
