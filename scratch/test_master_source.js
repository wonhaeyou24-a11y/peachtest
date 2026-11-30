/**
 * v195 손상마스터 1단계(진단·표시) — A. FEATURE TEST (코드 확인). 동작은 실브라우저(가짜 서버)에서 따로 확인한다.
 * 실행: node scratch/test_master_source.js
 */
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };
check('출처 안내 함수(dmMasterSourceInfo)가 프로젝트 → 조직 → 기기 → 기본 목록 순서로 4가지를 구분한다', /function dmMasterSourceInfo[\s\S]{0,2200}kind: 'pinned'[\s\S]{0,1200}kind: 'shared'[\s\S]{0,400}kind: 'shared'[\s\S]{0,400}kind: 'base'/.test(html));
check('손상 입력 화면 배지가 출처 안내 함수를 쓴다 (예전 "프로젝트 맞춤 손상마스터"/"공식 DB" 고정 문구 없음)', /dmMasterSourceInfo\(projects\.find/.test(html) && !html.includes("프로젝트 맞춤 손상마스터</span>"));
check('이미 기본 버전으로 시작한 프로젝트는 두 번째 시설물도 같은 버전 마스터를 받는다 (예전 프로젝트는 그대로)', /proj\.damageMasterRelease != null \? dmReleaseList\(\)\.find\(r => r\.num === proj\.damageMasterRelease\) : \(others === 0 \? dmLatestRelease\(\) : null\)/.test(html));
check('스냅샷을 만들 때 출처를 프로젝트에 기록한다 (damageMasterSource)', /proj\.damageMasterSource\[type\]\[form\] = source\.from/.test(html));
check('빌드 번호 v195 이상 · 서비스워커 캐시 이름', /const PS_BUILD = 'v(19[5-9]|2\d\d)'/.test(html) && /v(19[5-9]|2\d\d)/.test(fs.readFileSync(path.join(__dirname, '..', 'service-worker.js'), 'utf8')));
console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과'); process.exit(fail ? 1 : 0);
