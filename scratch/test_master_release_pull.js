/**
 * v196 손상마스터 2-C (데스크 발행본 받기) — A. FEATURE TEST (코드 확인). 동작은 실브라우저(가짜 서버)에서 따로 확인한다.
 * 실행: node scratch/test_master_release_pull.js
 */
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };
// 발행본 받기 함수는 앱 안에서만 돌므로, 구조 확인 함수(dmValidForms)만 꺼내 확인한다
const m = /function dmValidForms\(forms\)\{[\s\S]*?\n  \}\n/.exec(html);
check('발행본 구조 확인 함수(dmValidForms)가 있다', !!m);
const valid = new Function(m[0] + '; return dmValidForms;')();
const ok1 = { 옹벽: { '콘크리트 옹벽': [{ damageType: '균열', component: '전면부' }] } };
check('정상 구조는 통과한다', valid(ok1) === true);
check('이상한 구조는 막는다 (비어 있음 · 배열 아님 · 손상명이 글자 아님 · 부위 없음)', [null, {}, { 옹벽: [] }, { 옹벽: { 형식: [{ damageType: 1, component: 'x' }] } }, { 옹벽: { 형식: [{ damageType: '균열' }] } }, { 옹벽: { 형식: 'x' } }].every(x => valid(x) === false));
check('받기는 읽기만 한다 (ps_master_releases 는 select 만, 쓰기 호출 없음)', !/from\('ps_master_releases'\)\s*\.(insert|upsert|update|delete)/.test(html) && (html.match(/from\('ps_master_releases'\)/g) || []).length === 2);
check('번호 3 이하는 앱 안 버전이 우선한다 (받지 않고, 보관본에서도 거른다)', /if\(!\(row\.num > 3\) \|\| have\.has\(row\.num\)\) continue/.test(html) && /r\.num > 3 && dmValidForms\(r\.forms\)/.test(html));
check('버전 목록 · 최신 · 적용 대상이 앱 안 버전 + 받은 발행본을 함께 본다 (dmReleaseList)', /const dmReleaseList = /.test(html) && /const dmLatestRelease = \(\) => \{ const all = dmReleaseList\(\)/.test(html) && /dmReleaseList\(\)\.sort\(\(a, b\) => b\.num - a\.num\)/.test(html) && /dmReleaseList\(\)\.find\(r => r\.num === num\)/.test(html));
check('새 시설물 마스터를 만들기 전에 발행본을 먼저 받아 본다 (최대 4초)', /await ensureMasterReleases\(\);/.test(html) && /new Promise\(r => setTimeout\(r, 4000\)\)/.test(html));
check('앱 시작 3초 뒤 · 온라인이 될 때 · 🗂 버전을 열 때 받는다 (initPeachShotApp 은 건드리지 않는다)', /setTimeout\(psMasterReleaseSync, 3000\)/.test(html) && /addEventListener\('online', \(\)=> setTimeout\(psMasterReleaseSync, 2000\)\)/.test(html) && /openDmVersions = async function\(\)\{\s*await loadDmVersions\(\);\s*try\{ await Promise\.race\(\[pullMasterReleases\(\)/.test(html));
check('적용하면 번호 · 출처도 프로젝트에 기록한다 (배지용)', /damageMasterSource\[type\]\[form\] = \(r\.cloud \? '데스크 발행본 v' : '기본 버전 v'\) \+ r\.num \+ ' 적용'/.test(html));
check('배지와 🗂 버전 단추에 "새 v번호"가 붙고, 시작할 때 알림창은 뜨지 않는다', /' · 새 v' \+ newer \+ ' 있음'/.test(html) && /vb\.dataset\.base \+ \(pj && pj\.damageMasterRelease != null/.test(html) && !/showToastSafe\('새 손상마스터/.test(html));
check('빌드 번호 v196 이상 · 서비스워커 캐시 이름', /const PS_BUILD = 'v(19[6-9]|2\d\d)'/.test(html) && /v(19[6-9]|2\d\d)/.test(fs.readFileSync(path.join(__dirname, '..', 'service-worker.js'), 'utf8')));
console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과'); process.exit(fail ? 1 : 0);
