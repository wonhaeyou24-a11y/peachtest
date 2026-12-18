// v242: 삭제 보관함 '사진 바로 정리' 안전장치가 코드에 있는지 확인
const fs = require('fs');
const s = fs.readFileSync(__dirname + '/../index.html', 'utf8');
let fail = 0;
const ok = (c, m)=>{ if(c) console.log('[PASS] ' + m); else { console.log('[FAIL] ' + m); fail++; } };
const i = s.indexOf("'🧹 사진 바로 정리'");
ok(i > 0, '사진 바로 정리 단추가 있다');
const blk = s.slice(i, i + 6000);
ok(/if\(isTrash\)/.test(s.slice(i - 400, i)), '삭제 보관함 카드에서만 나온다');
ok(/othersRefs/.test(blk) && /!othersRefs\.has\(ref\)/.test(blk), '다른 프로젝트가 쓰는 사진은 제외한다');
ok(/ref\.indexOf\(uid \+ '\/'\) === 0/.test(blk), '내 폴더 사진만 지운다');
ok(/psConfirm\(/.test(blk) && /typeText: p\.name/.test(blk), '확인창에서 이름을 입력해야 진행한다');
ok(/job\.typeText/.test(s) && /String\(job\.typeText\)\.trim\(\)/.test(s), '확인창이 이름 일치를 검사한다');
ok(/listOwnPhotoNames\(uid\)/.test(blk) && /remaining/.test(blk), '지운 뒤 서버 파일 목록을 다시 읽어 확인한다');
ok(/서버 사진 파일 0장 \(정리됨\)/.test(s), '삭제 보관함 카드에 서버에 남은 파일 수를 보여 준다');
ok(/storage\.from\('ps-photos'\)\.remove\(batch\)/.test(blk), '저장소 삭제는 공식 remove()로 한다');
ok(/canManageCloudProject\(p\)/.test(s.slice(i - 3000, i)), '관리 권한이 있을 때만 보인다');
console.log(fail ? '실패 ' + fail : '실패 0');
process.exit(fail ? 1 : 0);
