// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · El ritmo y el freno de las cartas, sin depender de nada (se prueba solo: herramientas/probar-cartas.mjs)
// ─────────────────────────────────────────────────────────────────────────────
const _RLR = "Ricardo López Reyero";
export const INICIO = "2027-01-04", ABRE = 9 * 60, CIERRA = 17 * 60;
const FERIADOS = new Set(["2027-02-01", "2027-03-15", "2027-03-25", "2027-03-26"]);   // días de descanso en México: nadie lee
const dia = (s) => new Date(s + "T12:00:00Z"), iso = (d) => d.toISOString().slice(0, 10);
export const habil = (s) => { const w = dia(s).getUTCDay(); return w > 0 && w < 6 && !FERIADOS.has(s); };

// Cuántas caben ese día: 20 la primera semana de trabajo, luego 30, luego 40 y de ahí 50
export function cupo(hoy, inicio = INICIO) {
  if (hoy < inicio || !habil(hoy)) return 0;
  let n = 0; for (let d = dia(inicio); iso(d) < hoy; d = new Date(+d + 864e5)) if (habil(iso(d))) n++;
  return Math.min(50, 20 + 10 * Math.floor(n / 5));
}
// Cuántas deberían haber salido ya a esta hora: se reparten de 9 a 5, para que no salgan de golpe
export const tocan = (cupoHoy, min) => (min < ABRE || min >= CIERRA ? 0 : Math.min(cupoHoy, Math.ceil((cupoHoy * (min - ABRE + 1)) / (CIERRA - ABRE))));

// El freno: si rebotan o alguien las marca como correo no deseado, se para. Del mismo dominio salen los correos de los lectores
export function motivoDeFreno({ salieron = 0, rebotes = 0, quejas = 0 }) {
  if (quejas >= 2) return `${quejas} personas la marcaron como no deseada`;
  if (rebotes >= 3 && rebotes / Math.max(1, salieron) > 0.05) return `${rebotes} rebotes de ${salieron}`;
  return "";
}
