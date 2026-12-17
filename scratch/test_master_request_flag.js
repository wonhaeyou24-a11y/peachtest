/**
 * v198 마스터 반영 요청 표시 — A. FEATURE TEST (코드 확인). 동작은 실브라우저(가짜 서버)에서 따로 확인한다.
 * 실행: node scratch/test_master_request_flag.js
 */
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };
check('부위 직접입력 때 요청이 켜진다 (이미 값이 있으면 건드리지 않음)', /if\(custom && custom\.trim\(\)\)\{ d\.masterRequest = true; selectPart\(custom\.trim\(\)\); \}/.test(html));
check('기타 손상명을 직접 적으면 요청이 켜진다', /String\(inp\.value\)\.trim\(\) && d\.masterRequest !== true\)\{ d\.masterRequest = true; renderDamageRecords\(\); \}/.test(html));
check('직접 입력한 부위·손상명 카드에만 "마스터에 반영 요청" 체크가 나온다 (전경 제외)', /const directPart = !!\(usingStandard && d\.component && d\.damageOrigin !== 'SCENIC' && !partOptions\.includes\(d\.component\)\)/.test(html) && /const directName = d\.damageOrigin !== 'SCENIC' &&/.test(html) && /if\(\(directPart \|\| directName\) && !_fromPrior\)\{/.test(html));
check('체크는 기본 켜짐이고 끄면 masterRequest=false 로 저장된다', /reqChk\.checked = d\.masterRequest !== false/.test(html) && /d\.masterRequest = reqChk\.checked; scheduleRecordListRefresh\(\); saveState\(\)/.test(html));
check('기록 목록에 요청 중이면 📮 가 붙는다', /rep\.masterRequest === true\)\{ typeEl\.textContent \+= ' 📮'/.test(html));
check('저장은 기존 saveState 만 쓰고 새 저장소·새 클라우드 호출이 없다', !/from\('ps_master_requests'\)/.test(html));
check('빌드 번호 v198 이상 · 서비스워커 캐시 이름', /const PS_BUILD = 'v(19[8-9]|2\d\d)'/.test(html) && /v(19[8-9]|2\d\d)/.test(fs.readFileSync(path.join(__dirname, '..', 'service-worker.js'), 'utf8')));
console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과'); process.exit(fail ? 1 : 0);
