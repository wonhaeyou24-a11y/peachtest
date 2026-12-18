// v243: 팀원·초대 목록 접기와 서버 용량 칸이 코드에 있는지 확인
const s = require('fs').readFileSync(__dirname + '/../index.html', 'utf8');
let fail = 0;
const ok = (c, m)=>{ if(c) console.log('[PASS] ' + m); else { console.log('[FAIL] ' + m); fail++; } };
ok(/function psFoldSection\(title, key, defaultOpen\)/.test(s), '접이식 구역 함수가 있다');
ok(!/psFoldSection\('팀원 목록'/.test(s) && /팀원 목록은 접지 않고 항상 펼쳐 둔다/.test(s), '팀원 목록은 접지 않는다(v252)');
ok(/psFoldSection\('초대 목록 \(최근 5건\)', 'invites', false\)/.test(s), '초대 목록은 기본 접힘');
ok(/localStorage\.setItem\(lsKey/.test(s) && /'ps_fold_' \+ key/.test(s), '접은 상태를 기기에 기억한다');
ok(/invFold\.setSummary\(/.test(s) && /memFold\.setSummary\(/.test(s), '접힌 동안 한 줄 요약을 보여 준다');
ok(/rpc\('ps_storage_usage'\)/.test(s) && /서버 용량/.test(s), '서버 용량 칸이 있다');
ok(/LIMIT_MB = 1024/.test(s), '무료 한도(1GB) 대비로 표시한다');
console.log(fail ? '실패 ' + fail : '실패 0');
process.exit(fail ? 1 : 0);
