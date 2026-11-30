/**
 * v199 손상마스터 3단계 (웹앱 편집 화면 읽기 전용 · 기기별 직접 설정 끄기) — A. FEATURE TEST (코드 확인). 동작은 실브라우저(가짜 서버)에서 따로 확인한다.
 * 실행: node scratch/test_master_readonly.js
 */
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };
check('끄는 스위치가 한 곳에 있고 꺼져 있다 (PS_DEVICE_EDIT = false)', /const PS_DEVICE_EDIT = false;/.test(html) && (html.match(/const PS_DEVICE_EDIT/g) || []).length === 1);
check('기기별 손상명 라이브러리: 끄면 메모리에 올리지 않고 저장도 안 한다 (저장소는 그대로)', /async function loadDamageLibrary\(\)\{\s*if\(!PS_DEVICE_EDIT\)\{ damageLibrary = \{\}; dmLibInvalidate\(\); return; \}/.test(html) && /async function saveDamageLibrary\(\)\{\s*if\(!PS_DEVICE_EDIT\)\{ dmLibInvalidate\(\); return; \}/.test(html));
check('기타 손상명 후보·승인 목록: 끄면 메모리에 올리지 않고 저장도 안 한다', /async function loadOtherCandidates\(\)\{\s*if\(!PS_DEVICE_EDIT\)\{ customDamageTypes = \[\]; otherEntryCandidates = \[\]; return; \}/.test(html) && /async function saveOtherCandidates\(\)\{\s*if\(!PS_DEVICE_EDIT\) return;/.test(html));
check('설정 화면의 "기타 손상명 검토 대기"는 묶음 id 로 숨겨진다', /id="otherCandidatesSection"/.test(html) && /getElementById\('otherCandidatesSection'\); if\(sec\) sec\.style\.display = 'none'/.test(html));
check('편집창: 가져오기·부위 추가·손상명 추가·라이브러리·프로젝트 저장 단추가 숨겨지고 보기 전용 안내가 나온다', /\['btnDmExcelImport', 'btnOpenDamageLibrary', 'btnAddDmPart', 'btnAddDamageType', 'btnSaveDamageMasterProject'\]/.test(html) && /id="btnAddDmPart"/.test(html) && /id="btnSaveDamageMasterProject"/.test(html) && /이 화면은 보기 전용입니다/.test(html));
check('읽기 전용 CSS 가 목록의 입력·단추를 막는다 (#damageMasterModal.dm-ro)', /#damageMasterModal\.dm-ro #dmDamageList button\{display:none !important;\}/.test(html) && /pointer-events:none/.test(html));
check('저장 함수(saveDamageMaster)는 끄면 안내 후 끝난다', /window\.saveDamageMaster = async function\(\) \{\s*if\(!PS_DEVICE_EDIT\)\{ alert/.test(html));
check('규모 단추가 라이브러리를 열지 않는다', /if\(scaleBtn && PS_DEVICE_EDIT\) scaleBtn\.addEventListener/.test(html));
check('프로젝트에 적용된 손상마스터 사본 · [🗂 버전] 적용 · 반영 요청 표시는 그대로다', /proj\.damageMaster\[type\]\[form\] = JSON\.parse\(JSON\.stringify\(source\.data\)\)/.test(html) && /dvRenderSimple\(top\);/.test(html) && /d\.masterRequest = reqChk\.checked/.test(html));
check('빌드 번호 v199 · 서비스워커 캐시 이름', /const PS_BUILD = 'v(19[9-9]|2\d\d)'/.test(html) && /v(19[9-9]|2\d\d)/.test(fs.readFileSync(path.join(__dirname, '..', 'service-worker.js'), 'utf8')));
console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과'); process.exit(fail ? 1 : 0);
