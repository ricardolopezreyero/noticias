// RLR · Ricardo López Reyero · Prueba del ritmo y del freno de las cartas
import assert from "node:assert/strict";
import { cupo, tocan, motivoDeFreno, habil } from "../src/cartas_ritmo.js";
assert.equal(cupo("2027-01-03"), 0); assert.equal(cupo("2026-12-30"), 0);          // antes de empezar, nada
assert.equal(cupo("2027-01-04"), 20); assert.equal(cupo("2027-01-08"), 20);
assert.equal(cupo("2027-01-09"), 0); assert.equal(cupo("2027-01-10"), 0);          // sábado y domingo
assert.equal(cupo("2027-01-11"), 30); assert.equal(cupo("2027-01-18"), 40); assert.equal(cupo("2027-01-25"), 50); assert.equal(cupo("2027-03-01"), 50);
assert.equal(habil("2027-02-01"), false);
assert.equal(tocan(20, 8 * 60 + 59), 0); assert.equal(tocan(20, 17 * 60), 0); assert.equal(tocan(20, 9 * 60), 1); assert.equal(tocan(20, 16 * 60 + 59), 20);
for (let m = 540, a = 0; m < 1020; m++) { const t = tocan(50, m); assert.ok(t >= a && t - a <= 1); a = t; }   // nunca salta más de una por minuto
assert.equal(motivoDeFreno({ salieron: 20, rebotes: 2 }), ""); assert.ok(motivoDeFreno({ salieron: 20, rebotes: 3 })); assert.equal(motivoDeFreno({ salieron: 200, rebotes: 8 }), ""); assert.ok(motivoDeFreno({ salieron: 900, quejas: 2 }));
let total = 0; for (let d = new Date("2027-01-04T12:00:00Z"), i = 0; i < 60 && total < 1100; i++, d = new Date(+d + 864e5)) { total += cupo(d.toISOString().slice(0, 10)); if (total >= 1100) console.log("✔ cartas: ritmo y freno · 1,100 terminan el " + d.toISOString().slice(0, 10)); }
