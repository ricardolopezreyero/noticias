// RLR · Ricardo López Reyero · /gracias: el reconocimiento público a quienes han traído más lectores con su liga.
// Noticias no paga publicidad: crece porque quien la lee la comparte. Cada quien decide si sale con su nombre (Ajustes → Invitar);
// si no lo prende, sale como «Lector anónimo». No cuentan los robots ni las cuentas de la casa.
import { esc, pagina, cabeceras, cifra, BASE, INDEXAR } from "./sitios.js";
import { muro, NIVELES, POR_INVITADO } from "./referidos.js";

const _RLR = "Ricardo López Reyero";
export async function paginaGracias(env, claro) {
  const m = await muro(env), canonica = BASE + "/gracias";
  const fila = (x, i) => `<li class="g-fila"><span class="g-lugar">${i + 1}</span><span class="g-quien"><b>${x.nombre ? esc(x.nombre) : "Lector anónimo"}</b><small>${esc(x.nivel || "")}</small></span><span class="g-num"><b>${cifra(x.llegaron)}</b><small>${x.llegaron === 1 ? "persona" : "personas"}${x.cuentas ? ` · ${cifra(x.cuentas)} con cuenta` : ""}</small></span></li>`;
  const cuerpo = `<section class="s-hero">
    <h1>Quienes nos traen lectores</h1>
    <p>Noticias no paga publicidad: crece porque quien la lee la comparte. Aquí se reconoce a quienes más personas han traído con su liga.</p>
    <div class="s-acciones"><a class="boton principal" href="/?ajustes=invitar">Ver mi liga para invitar</a></div>
  </section>
  <section class="s-bloque" aria-labelledby="g-muro"><h2 class="s-h2" id="g-muro">${m.total ? `${cifra(m.total)} ${m.total === 1 ? "persona ha llegado" : "personas han llegado"} por invitación` : "El reconocimiento"}</h2>
    ${m.lista.length ? `<ol class="g-lista">${m.lista.map(fila).join("")}</ol>` : `<p class="s-cuenta">Todavía no hay nadie en la lista. La primera persona que invite a alguien la estrena.</p>`}
  </section>
  <section class="s-bloque" aria-labelledby="g-niv"><h2 class="s-h2" id="g-niv">Los niveles</h2>
    <div class="s-chips">${NIVELES.map(([n, t]) => `<span class="s-chip">${esc(t)} <small>${n === 1 ? "1 persona" : cifra(n) + " personas"}</small></span>`).join("")}</div>
    <p class="s-cuenta">Cada persona que entra con tu liga te suma ${POR_INVITADO.medios} medios propios y ${POR_INVITADO.seguidas} personas por seguir. Quien llega con tu liga empieza con lo mismo.</p>
    <p class="s-cuenta">Tu nombre solo aparece aquí si tú lo prendes en Ajustes → Invitar; se muestra tu primer nombre y la inicial de tu apellido. Lo puedes apagar cuando quieras.</p>
  </section>`;
  return new Response(pagina({ titulo: "Quienes nos traen lectores · Noticias CapitalTorreon", descripcion: "Noticias no paga publicidad: crece porque quien la lee la comparte. El reconocimiento a quienes más lectores han traído con su liga, y lo que gana cada quien al invitar.", canonica, claro, cuerpo, robots: INDEXAR, migas: [["Quienes nos traen lectores", canonica]] }), { headers: cabeceras() });
}
