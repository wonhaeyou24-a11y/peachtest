// v248: 조직 넘겨 보기가 코드에 있는지 확인
const s = require('fs').readFileSync(__dirname + '/../index.html', 'utf8');
let fail = 0;
const ok = (c, m)=>{ if(c) console.log('[PASS] ' + m); else { console.log('[FAIL] ' + m); fail++; } };
ok(/if\(myOrganizations\.length >= 2\)/.test(s), '조직이 2개 이상일 때만 넘겨 보기를 쓴다');
ok(/scroll-snap-type:x mandatory/.test(s) && /scroll-snap-align:start/.test(s), '카드가 한 장씩 딱 맞게 멈춘다');
ok(/mkArrow\('‹', '이전 조직'\)/.test(s) && /mkArrow\('›', '다음 조직'\)/.test(s), '‹ › 버튼이 있다');
ok(/ps_org_slide/.test(s), '마지막에 본 조직을 기억한다');
ok(/slider\.addEventListener\('focusin'/.test(s), '입력 중에는 옆으로 넘어가지 않는다');
ok(/orgTarget\.appendChild\(orgBox\)/.test(s), '조직 카드를 넘겨 보기 칸에 넣는다');
console.log(fail ? '실패 ' + fail : '실패 0');
process.exit(fail ? 1 : 0);
