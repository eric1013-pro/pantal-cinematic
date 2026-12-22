import fs from 'fs';
const app = fs.readdirSync('src').filter(f => f.endsWith('.js')).sort().map(f => `// ════ ${f} ════\n` + fs.readFileSync('src/' + f, 'utf8')).join('\n');
const font = fs.existsSync('font.css') ? fs.readFileSync('font.css', 'utf8') : '';
const make = app => fs.readFileSync('shell.html', 'utf8').replace('/*FONT*/', () => font).replace('/*LIB*/', () => fs.readFileSync('lib.min.js', 'utf8')).replace('/*APP*/', () => `const BUILD = ${JSON.stringify(process.env.V || 'dev')};\n` + app);
const out = make(app); fs.writeFileSync('dev.html', make(app.replace('\nboot();', '\nif (window.DEV) DEV.ev = s => eval(s);\nboot();'))); // dev.html은 값 조율용(배포하지 않음)
fs.writeFileSync('fps.html', make(app + '\n' + fs.readFileSync('fps.js', 'utf8'))); // 기기에서 실제 프레임을 재는 측정용
fs.writeFileSync('pantal.html', out); console.log((out.length / 1e6).toFixed(2) + ' MB');
