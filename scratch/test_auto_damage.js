/**
 * 촬영 직후 손상 입력칸 자동 열기 시험 — A. FEATURE TEST (v118)
 * 실행: node scratch/test_auto_damage.js   (화면 동작은 실브라우저에서 따로 확인함)
 */
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let fail = 0;
const check = (n, ok, d) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}${d ? ' - ' + d : ''}`); if (!ok) fail++; };
check('PS_BUILD v118 이상', /const PS_BUILD = 'v(11[8-9]|1[2-9]\d|[2-9]\d\d)'/.test(html));
check('촬영 직후 사진 표시용 집합(freshPhotoIds)이 메모리에만 있음 (저장 데이터에 들어가지 않음)', html.includes('const freshPhotoIds = new Set();') && !/photoObj\.fresh|p\.fresh/.test(html));
check('addPhoto 는 autoDamage 옵션일 때만 표시함 (사진첩 가져오기 등 다른 경로는 영향 없음)', html.includes('if(opts && opts.autoDamage) freshPhotoIds.add(photoId);'));
check('실시간 카메라 촬영·카메라앱/사진 선택 촬영 두 경로 모두 autoDamage 로 호출', html.includes('await addPhoto(activeMarkerId, dataUrl, deviceExif, { autoDamage: true });') && html.includes('await addPhoto(activeMarkerId, dataUrl, exif, { autoDamage: true });'));
check('상세창은 보고 있는 사진에서만, 손상이 없을 때만, 조회전용이 아닐 때만 자동 추가하고 사진당 한 번만 함', html.includes('if(freshPhotoIds.has(p.id) && idx === previewSelIdx){') && html.includes('freshPhotoIds.delete(p.id);') && html.includes("if(!p.damages.length && !_hasRec && !document.body.classList.contains('viewer-mode')) addDamageBtn.click();"));
check('자동 추가는 기존 "+ 손상 추가" 버튼 동작을 그대로 사용 (저장·기록목록 갱신 경로 동일)', html.includes("addDamageBtn.click();") );
check('자동 검수 "손상정보 미입력"은 지점 단위 — 빈 손상 기록만 있으면 미입력 (부위만 있으면 상태양호)', html.includes("if(!photos.some(p => (p.damages || []).some(d => d && (d.damageType || d.component || d.damageOrigin === 'SCENIC')))) noDamageInfo.push({ m });"));
check('v122: 지점 상태 점도 부위만 있는 기록(상태양호)은 입력된 것으로 봄', html.includes("allDamages.every(d => !d.damageType && !d.component && d.damageOrigin !== 'SCENIC')) return 'status-warn';"));
check('v122: 중복 의심 사진 목록은 200건까지만 표시하고 나머지는 개수 안내', html.includes('duplicates.slice(0, 200).map(x =>') && html.includes('건은 표시하지 않았습니다'));
console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
process.exit(fail ? 1 : 0);
