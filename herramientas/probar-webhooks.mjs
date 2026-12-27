// RLR · Ricardo López Reyero · Lo que no puede fallar de la API y los webhooks: la firma (contra un vector firmado por la
// librería oficial de Standard Webhooks), los reintentos, las URL que se aceptan, el cursor y el CSV. Corre antes de publicar.
import { firmar, cabecerasFirma, verificar, nuevoSecreto, nuevoId, urlValida, chatDe, cuerpoChat, ESPERAS, INTENTOS_MAX, FALLAS_MAX, esperaTras, frecuenciaDe, cursorDe, leerCursor, momento, aCSV } from "../src/webhooks.js";
let mal = 0; const es = (ok, que) => { if (!ok) { mal++; console.error("✘ webhooks: " + que); } };

// La firma: el mismo resultado que la librería oficial (standardwebhooks 1.x) para este mensaje
const V = { secreto: "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw", id: "ev_2f1c9a7b3d4e5f6a7b8c9d0e", t: 1798340000, cuerpo: '{"id":"ev_2f1c9a7b3d4e5f6a7b8c9d0e","evento":"prueba","noticias":[{"titulo":"Año nuevo: ñ, é, 中文"}]}', firma: "v1,IfBR05t8K4hQ76Uc9QWddzCPr7iXXzRnpdI7Gz/srJo=" };
es((await firmar(V.secreto, V.id, V.t, V.cuerpo)) === V.firma, "la firma no coincide con la del estándar");
const s = nuevoSecreto(), ahora = Date.now(), c = await cabecerasFirma(s, V.id, V.cuerpo, ahora);
es(/^whsec_[A-Za-z0-9+/]{32}$/.test(s), "el secreto nuevo no tiene la forma del estándar");
es(c["webhook-id"] === V.id && /^\d{10}$/.test(c["webhook-timestamp"]) && c["webhook-signature"].startsWith("v1,"), "faltan cabeceras");
es(await verificar(s, c, V.cuerpo, { ahora }), "no verifica su propio mensaje");
es(!(await verificar(s, c, V.cuerpo + " ", { ahora })), "acepta un cuerpo alterado");
es(!(await verificar(nuevoSecreto(), c, V.cuerpo, { ahora })), "acepta otro secreto");
es(!(await verificar(s, c, V.cuerpo, { ahora: ahora + 6 * 60e3 })), "acepta un mensaje de hace más de 5 minutos");
es(await verificar(s, { ...c, "webhook-signature": "v1,AAAA " + c["webhook-signature"] }, V.cuerpo, { ahora }), "no acepta cuando vienen varias firmas");
es(/^wh_[0-9a-f]{20}$/.test(nuevoId("wh")) && nuevoId("ev", 12).length === 27, "los id no tienen su forma");

// Los reintentos: ocho intentos, cada vez más espaciados, en menos de dos días
es(INTENTOS_MAX === 8 && FALLAS_MAX === 16, "cambió el número de intentos");
es(esperaTras(1) === 5 * 60e3 && esperaTras(7) === 24 * 3600e3 && esperaTras(99) === 24 * 3600e3, "las esperas no son las prometidas");
es(ESPERAS.every((x, i) => !i || x > ESPERAS[i - 1]) && ESPERAS.reduce((a, b) => a + b, 0) < 48 * 3600e3, "las esperas no crecen o pasan de dos días");
es(frecuenciaDe("dia") === "dia" && frecuenciaDe("hora") === "hora" && frecuenciaDe("loquesea") === "instante" && frecuenciaDe() === "instante", "frecuencias");

// A dónde sí y a dónde no
for (const u of ["https://hooks.zapier.com/hooks/catch/1/abc", "https://ejemplo.com:8443/noticias?x=1", "https://hooks.slack.com/services/T/B/x"]) es(urlValida(u), "rechaza " + u);
for (const u of ["http://ejemplo.com/x", "https://localhost/x", "https://127.0.0.1/x", "https://10.0.0.5/x", "https://[::1]/x", "https://servidor/x", "https://caja.local/x", "https://red.internal/x", "https://usuario:clave@ejemplo.com/x", "https://noticias.capitaltorreon.com/api/v1/webhooks", "ftp://ejemplo.com", "no es una url", "", null, "https://ejemplo.com/" + "a".repeat(700)]) es(!urlValida(u), "acepta " + u);
es(chatDe("https://hooks.slack.com/services/T/B/x") === "slack" && chatDe("https://discord.com/api/webhooks/1/abc") === "discord" && chatDe("https://chat.googleapis.com/v1/spaces/A/messages?key=k") === "google" && chatDe("https://ejemplo.com/x") === null && chatDe("https://discord.com/otra") === null, "no reconoce los chats");
es(cuerpoChat("discord", "hola") === '{"content":"hola"}' && cuerpoChat("slack", "hola") === '{"text":"hola"}' && JSON.parse(cuerpoChat("discord", "x".repeat(3000))).content.length <= 2000, "el mensaje de chat");

// El cursor: va y vuelve igual, y lo que no es un cursor no pasa
const cur = cursorDe(1798340000123, "2a931f5ee71f5523ec"), de = leerCursor(cur);
es(de && de.t === 1798340000123 && de.id === "2a931f5ee71f5523ec" && /^[0-9a-z.]+$/.test(cur), "el cursor no regresa igual");
for (const x of ["", null, "abc", "1.2; DROP TABLE", "zzzzzzzzzzzzz.0", "12.xyz", "../x"]) es(!leerCursor(x), "acepta el cursor " + x);
es(leerCursor(cursorDe(Date.now(), "0")).id === "0", "el cursor de arranque");
es(momento("2026-12-01") === Date.UTC(2026, 11, 1) && momento("2026-12-01T08:00:00Z") === Date.UTC(2026, 11, 1, 8) && momento("1798340000") === 1798340000000 && momento("1798340000123") === 1798340000123 && momento("ayer") === null && momento("") === null, "las fechas");

// El CSV: comillas, comas y saltos de renglón no rompen columnas
const csv = aCSV(["id", "titulo"], [{ id: "a1", titulo: 'Dijo "hola", y se fue' }, { id: "a2", titulo: "Dos\nrenglones" }, { id: "a3", titulo: null }]);
es(csv === '\ufeffid,titulo\r\na1,"Dijo ""hola"", y se fue"\r\na2,"Dos\nrenglones"\r\na3,\r\n', "el CSV");

if (mal) process.exit(1);
console.log("✔ webhooks: firma del estándar, reintentos, destinos, cursor y CSV");
