import fs from 'fs';
const app = fs.readdirSync('src').filter(f => f.endsWith('.js')).sort().map(f => `// ════ ${f} ════\n` + fs.readFileSync('src/' + f, 'utf8')).join('\n');
const font = fs.existsSync('font.css') ? fs.readFileSync('font.css', 'utf8') : '';
const make = app => fs.readFileSync('shell.html', 'utf8').replace('/*FONT*/', () => font).replace('/*LIB*/', () => fs.readFileSync('lib.min.js', 'utf8')).replace('/*APP*/', () => `const BUILD = ${JSON.stringify(process.env.V || 'dev')};\n` + app);
const out = make(app); fs.writeFileSync('dev.html', make(app.replace('\nboot();', '\nif (window.DEV) DEV.ev = s => eval(s);\nboot();'))); // dev.html은 값 조율용(배포하지 않음)
fs.writeFileSync('fps.html', make(app + '\n' + fs.readFileSync('fps.js', 'utf8'))); // 기기에서 실제 프레임을 재는 측정용
// 스튜디오 인트로는 배포용에만 넣는다(측정용·조율용은 바로 시작). intro.html은 고치지 말고 스튜디오 원본을 다시 붙여 넣는다
const put = (h, a, b) => { if (h.split(a).length !== 2) throw new Error('인트로를 넣을 자리를 찾지 못함: ' + a); return h.replace(a, () => b); };
const BODY = '<body data-mode="cine">\n';
const final = put(put(out, BODY, BODY + fs.readFileSync('intro.html', 'utf8')), '\nboot();\n', '\n(window.studioIntro || Promise.resolve()).then(boot); // 불러오는 일이 무거워서 스튜디오 인트로가 끝난 다음 시작한다\n');
fs.writeFileSync('pantal.html', final); console.log((out.length / 1e6).toFixed(2) + ' MB');
