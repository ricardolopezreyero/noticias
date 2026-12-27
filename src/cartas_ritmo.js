// ─────────────────────────────────────────────────────────────────────────────
// RLR · Ricardo López Reyero · Cuándo salen las cartas y cuándo se frenan, sin depender de nada (se prueba solo: herramientas/probar-cartas.mjs)
// ─────────────────────────────────────────────────────────────────────────────
const _RLR = "Ricardo López Reyero";
// Las 3:33 de la tarde en Torreón. El 3 a todos; el 9 solo a quien no abrió
export const SALE = 15 * 60 + 33, CIERRA = 20 * 60, SALIDAS = { "2027-01-03": 1, "2027-01-09": 2 }, LOTE = 100;
export const salidaDe = (dia, min) => (min >= SALE && min < CIERRA ? SALIDAS[dia] || 0 : 0);
// Cien en el primer minuto y doscientas en cada uno de los que siguen: entre uno y otro se alcanza a ver si algo va mal
export const lotes = (min) => (min === SALE ? 1 : 2);

// El freno: si rebotan o alguien las marca como correo no deseado, se para. Del mismo dominio salen los correos de los lectores
export function motivoDeFreno({ salieron = 0, rebotes = 0, quejas = 0 }) {
  if (quejas >= 2) return `${quejas} personas la marcaron como no deseada`;
  if (rebotes >= 3 && rebotes / Math.max(1, salieron) > 0.05) return `${rebotes} rebotes de ${salieron}`;
  return "";
}
