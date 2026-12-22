// ───── 측정용: 화면에 그려진 프레임을 장면별로 센다 ─────
{
  const live = document.createElement('div'), pan = document.createElement('div'); live.style.cssText = 'position:fixed;left:12px;top:calc(10px + env(safe-area-inset-top));z-index:50;font:700 15px "Pantal UI",system-ui;color:#fff;background:rgba(0,0,0,.6);padding:6px 10px;border-radius:8px;pointer-events:none'; pan.style.cssText = 'position:fixed;inset:0;z-index:60;display:none;place-items:center;background:rgba(3,10,16,.86);color:#e8f4fb;font:500 16px "Pantal UI",system-ui;overflow:auto';
  document.body.append(live, pan); const names = ['1 유니플란트', '2 해치', '3 낙하', '4 코어', '5 엔딩', '조작'];
  const st = a => { const n = a.length, s = a.reduce((x, y) => x + y, 0), b = [...a].sort((x, y) => y - x), w = b.slice(0, Math.max(1, n / 100 | 0)); return { n, fps: +(n * 1000 / s).toFixed(1), low1: +(1000 / (w.reduce((x, y) => x + y, 0) / w.length)).toFixed(1) }; };
  let done = false, t0 = 0; const res = [];
  setInterval(async () => {
    const L = flog.s[play.on ? 5 : cine.t < 12 ? 0 : cine.t < 25 ? 1 : cine.t < 40 ? 2 : cine.t < 52 ? 3 : 4].slice(-60); live.textContent = L.length > 5 ? `${st(L).fps} fps · 해상도 ${Math.round(post.rs * 100)}% · 단계 ${perf.lvl}` : 'fps 측정 준비';
    if (res.length < 200 && started && !play.on) res.push([+cine.t.toFixed(1), +post.rs.toFixed(2), perf.lvl]);
    if (done || !play.on) { t0 = 0; return; } if (!t0) { t0 = performance.now(); return; } if (performance.now() - t0 < 6000) return; done = true;
    const cin = flog.s.slice(0, 5).flat(), out = { at: Date.now(), build: BUILD, view: [view.w, view.h, devicePixelRatio], px: [post.main.width, post.main.height], rs: +post.rs.toFixed(2), lvl: perf.lvl, scenes: flog.s.map((a, i) => ({ name: names[i], ...(a.length ? st(a) : { n: 0, fps: 0, low1: 0 }) })), all: st(cin), trace: res.filter((r, i) => !i || r[1] !== res[i - 1][1] || r[2] !== res[i - 1][2]) };
    pan.style.display = 'grid'; const box = document.createElement('div'); box.style.cssText = 'padding:20px;min-width:260px'; const line = (a, b, c) => { const r = document.createElement('div'); r.style.cssText = 'display:grid;grid-template-columns:1fr 70px 90px;gap:10px;padding:5px 0;border-bottom:1px solid rgba(255,255,255,.14)'; for (const x of [a, b, c]) { const e = document.createElement('span'); e.textContent = x; r.append(e); } box.append(r); };
    line('장면', '평균 fps', '하위 1%'); out.scenes.forEach(s => line(s.name, s.fps, s.low1)); line('시네마틱 전체', out.all.fps, out.all.low1); const m = document.createElement('p'); m.textContent = `화면 ${view.w}×${view.h}, 그린 크기 ${out.px.join('×')}`; box.append(m); const b = document.createElement('button'); b.textContent = '닫기'; b.style.cssText = 'font:700 16px "Pantal UI",system-ui;padding:12px 22px;border-radius:12px;border:0;background:#8fd4ff;color:#04121c'; b.onclick = () => { pan.style.display = 'none'; }; box.append(b); pan.append(box);
    try { const db = await window.claude?.use('db'); if (db) { await db.doc('runs/r' + out.at).set(out); m.textContent += ' · 결과 저장됨'; } else m.textContent += ' · 저장 안 됨(화면 숫자를 알려 주세요)'; } catch (e) { m.textContent += ' · 저장 안 됨(화면 숫자를 알려 주세요)'; }
  }, 500);
}
