// 위성 지도 단추를 눌렀을 때 클릭이 지도까지 올라가 지점이 만들어지고 사진촬영이 켜지던 문제(v240)의 재발 방지 검사.
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
let fail = 0;
const check = (n, ok) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${n}`); if (!ok) fail++; };
const i = html.indexOf("L.DomEvent.on(a, 'click', (e) => {");
const body = i >= 0 ? html.slice(i, i + 700) : '';
check('위성 단추 클릭 처리 블록을 찾음', i >= 0);
check('클릭을 지도로 올리지 않음 (L.DomEvent.stop(e))', /L\.DomEvent\.stop\(e\);/.test(body));
check('같은 블록에서 일반↔위성 전환을 그대로 호출', /setBaseMap\(baseMapKind === 'vw' \? 'osm' : 'vw'\)/.test(body));
console.log(fail ? `\n실패 ${fail}건` : '\n모두 통과');
process.exit(fail ? 1 : 0);
