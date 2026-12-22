// ───────────────────────── 보이는 것만 그리기: 화면 밖 인스턴스를 매 프레임 솎아 낸다 ─────────────────────────
const cull = { list: [], P: new Float32Array(24), on: true, m: new M4() };
function cullReg(im) {
  if (!im || !im.isInstancedMesh || im.userData.full) return; const n = im.count, g = im.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); const bs = g.boundingSphere, F = im.userData.full = { n, M: im.instanceMatrix.array.slice(), C: im.instanceColor ? im.instanceColor.array.slice() : null, S: g.attributes.aSeed ? g.attributes.aSeed.array.slice() : null, sph: new Float32Array(n * 4), vis: new Uint8Array(n), first: true };
  for (let i = 0; i < n; i++) cullSphere(F, bs, i); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.userData.frac = 1; cull.list.push(im);
}
function cullSphere(F, bs, i) { const M = F.M, o = i * 16, c = bs.center, s = Math.hypot(M[o], M[o + 1], M[o + 2]); F.sph[i * 4] = M[o] * c.x + M[o + 4] * c.y + M[o + 8] * c.z + M[o + 12]; F.sph[i * 4 + 1] = M[o + 1] * c.x + M[o + 5] * c.y + M[o + 9] * c.z + M[o + 13]; F.sph[i * 4 + 2] = M[o + 2] * c.x + M[o + 6] * c.y + M[o + 10] * c.z + M[o + 14]; F.sph[i * 4 + 3] = bs.radius * s; }
function cullPlanes() { const e = cull.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).elements, P = cull.P; for (let i = 0; i < 6; i++) { const s = i & 1 ? -1 : 1, k = i >> 1; const a = e[3] + s * e[k], b = e[7] + s * e[4 + k], c = e[11] + s * e[8 + k], d = e[15] + s * e[12 + k], l = Math.hypot(a, b, c); P[i * 4] = a / l; P[i * 4 + 1] = b / l; P[i * 4 + 2] = c / l; P[i * 4 + 3] = d / l; } }
// near: 이 거리 안은 화면 밖이어도 남긴다(그림자를 드리우므로)
function cullPass(im, near, min) { if (!cull.on) near = 1e9;
  const F = im.userData.full, P = cull.P, n = Math.ceil(F.n * im.userData.frac), S = F.sph, cx = camera.position.x, cy = camera.position.y, cz = camera.position.z; let ch = F.first || F.dirty || F.nn !== n; F.first = false; F.nn = n;
  for (let i = 0; i < n; i++) { const o = i * 4, x = S[o], y = S[o + 1], z = S[o + 2], r = S[o + 3], d = Math.hypot(x - cx, y - cy, z - cz); let v = r > 0 ? 1 : 0; if (v && d - r > near) { const g = r * (F.vis[i] ? 1.5 : 1.15) + .5; for (let k = 0; k < 24; k += 4) if (P[k] * x + P[k + 1] * y + P[k + 2] * z + P[k + 3] < -g) { v = 0; break; } if (v && r < d * min) v = 0; } if (v !== F.vis[i]) { F.vis[i] = v; ch = true; } }
  if (!ch) return; let k = 0; const A = im.instanceMatrix.array, C = im.instanceColor && im.instanceColor.array, Q = F.S && im.geometry.attributes.aSeed.array;
  for (let i = 0; i < n; i++) if (F.vis[i]) { const o = i * 16, q = k * 16; for (let j = 0; j < 16; j++) A[q + j] = F.M[o + j]; if (C) { C[k * 3] = F.C[i * 3]; C[k * 3 + 1] = F.C[i * 3 + 1]; C[k * 3 + 2] = F.C[i * 3 + 2]; } if (Q) Q[k] = F.S[i]; k++; }
  im.count = k; im.visible = k > 0; F.dirty = false; im.instanceMatrix.needsUpdate = true; if (C) im.instanceColor.needsUpdate = true; if (Q) im.geometry.attributes.aSeed.needsUpdate = true;
}
function cullAll(t) {
  cullPlanes(); const low = city.group.visible, r = lights.sun.shadow.camera.right; if (low) for (const im of cull.list) cullPass(im, im.castShadow ? r * 1.3 : 0, .0016);
  const shut = !play.on && t < 12.55; for (const im of phys.meshes) { if (shut) { im.visible = false; im.userData.full.first = true; } else cullPass(im, Math.min(r * 1.25, 34), .0012); }
}
