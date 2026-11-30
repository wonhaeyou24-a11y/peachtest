/**
 * v197 손상마스터 2-D (조직 공유 · 기기 공용 층 끄기) — A. FEATURE TEST (코드 확인). 동작은 실브라우저(가짜 서버)에서 따로 확인한다.
 * 실행: node scratch/test_master_legacy_off.js
 */
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };
check('끄는 스위치가 한 곳에 있고 꺼져 있다 (PS_LEGACY_MASTER = false)', /const PS_LEGACY_MASTER = false;/.test(html) && (html.match(/const PS_LEGACY_MASTER/g) || []).length === 1);
check('기기 공용을 읽을 때 메모리에는 빈 값만 올리고 저장소는 읽지도 지우지도 않는다', /async function loadGlobalDamageMaster\(\)\{\s*if\(!PS_LEGACY_MASTER\)\{ globalDamageMaster = \{\}; globalDamageMasterVersion = \{\}; return; \}/.test(html));
check('끄면 기기 공용·조직 캐시를 저장소에 쓰지 않는다 (예전 자료를 빈 값으로 덮어쓰지 않음)', /async function saveGlobalDamageMaster\(\)\{\s*if\(!PS_LEGACY_MASTER\)\{ dmLibInvalidate\(\); return; \}/.test(html) && /async function saveOrgDamageMasterCache\(\)\{\s*if\(!PS_LEGACY_MASTER\) return;/.test(html));
check('조직 캐시도 빈 값으로 올리고, 클라우드 ps_damage_master 는 읽지도 쓰지도 않는다', /async function loadOrgDamageMasterCache\(\)\{\s*if\(!PS_LEGACY_MASTER\)\{ orgDamageMasterCache = \{\}; return; \}/.test(html) && /async function pullOrgDamageMaster\(orgId, type, form\)\{\s*if\(!PS_LEGACY_MASTER\) return null;/.test(html) && /async function pushOrgDamageMaster\(orgId, type, form, data\)\{\s*if\(!PS_LEGACY_MASTER\) return \{ ok:false/.test(html));
check('저장 함수(saveDamageMasterGlobal · saveDamageMasterOrg)는 끄면 안내 후 끝난다', /window\.saveDamageMasterGlobal = async function\(\) \{\s*if\(!PS_LEGACY_MASTER\)\{ alert/.test(html) && /window\.saveDamageMasterOrg = async function\(\) \{\s*if\(!PS_LEGACY_MASTER\)\{ alert/.test(html));
check('편집창에서 [이 기기에 저장] · [조직에 저장] · [전체 Excel 가져오기] 가 숨겨지고 안내가 나온다', /id="btnSaveDamageMasterGlobal"/.test(html) && /PS_LEGACY_MASTER && orgId && myRoleByOrg\[orgId\] === 'Admin'/.test(html) && /dmNoShareNote/.test(html));
check('[🗂 버전]의 "이 기기 기본값" 고급 영역은 끄면 보이지 않는다', /if\(!PS_LEGACY_MASTER\) return;   \/\/ v197/.test(html));
check('프로젝트 사본·[이 프로젝트에만 저장]·간단 화면(적용)은 그대로다', /window\.saveDamageMaster = /.test(html) && /dvRenderSimple\(top\);/.test(html));
check('빌드 번호 v197 이상 · 서비스워커 캐시 이름', /const PS_BUILD = 'v(19[7-9]|2\d\d)'/.test(html) && /v(19[7-9]|2\d\d)/.test(fs.readFileSync(path.join(__dirname, '..', 'service-worker.js'), 'utf8')));
console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과'); process.exit(fail ? 1 : 0);
