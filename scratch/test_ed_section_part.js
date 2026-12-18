// v256: 구간 칸에 부위가 들어온 기존손상을 구간/부위로 나눠 보는지 확인
const fs = require('fs'), vm = require('vm');
const s = fs.readFileSync(__dirname + '/../index.html', 'utf8');
let fail = 0; const ok = (c, m)=>{ console.log((c ? '[PASS] ' : '[FAIL] ') + m); if(!c) fail++; };
const re = s.match(/const ED_REAL_SECTION_RE[^\n]*\n  function edSectionOf[^\n]*\n  function edPartOf[^\n]*\n/);
ok(!!re, '구간/부위 분리 함수가 있다');
const ctx = {}; vm.createContext(ctx); vm.runInContext(re[0].replace('const ED_REAL','var ED_REAL'), ctx);
const S = d => vm.runInContext('edSectionOf(' + JSON.stringify(d) + ')', ctx), P = d => vm.runInContext('edPartOf(' + JSON.stringify(d) + ')', ctx);
ok(S({ section: '배면부' }) === '' && P({ section: '배면부' }) === '배면부', '구간에 배면부 → 구간 비고 부위=배면부');
ok(S({ section: '2구간', part: '전면부' }) === '2구간' && P({ section: '2구간', part: '전면부' }) === '전면부', '정상 값은 그대로');
ok(S({ section: '3' }) === '3' && P({ section: '3' }) === '', '숫자만 있어도 구간');
ok(P({ section: '배면부', part: '전면부' }) === '전면부', '부위가 이미 있으면 그걸 우선');
ok(/pd\.section && !PRIOR_REAL_SECTION_RE\.test\(pd\.section\)/.test(s), '전차자료 가져오기 때 부위 칸으로 분리');
ok(/id="btnOrgManage"[\s\S]{0,400}id="btnTrash"/.test(s), '휴지통이 조직·팀원 바로 아래');
ok(/📥 가져오기[\s\S]{0,900}btnPriorImport[\s\S]{0,900}btnBulkImport[\s\S]{0,300}🗂 자료 관리[\s\S]{0,900}btnPriorSurveyMenu[\s\S]{0,700}btnExistingDamages/.test(s), '가져오기 / 자료 관리 묶음');
console.log(fail ? '실패 ' + fail : '실패 0'); process.exit(fail ? 1 : 0);
