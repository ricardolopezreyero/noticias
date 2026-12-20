// RLR · Noticias · CapitalTorreon · La puerta de los agentes, en su idioma. Idea y dirección: Ing. Ricardo López Reyero.
// Cada ejemplo hace lo mismo, solo con la biblioteca estándar (o la más común) de su lenguaje:
// 1) trae lo más importante de hoy ya formado y 2) platica una vez para llevarse las noticias de su persona y su llave.
// Se sirven en /agentes/codigo (todos) y /agentes/codigo/<lenguaje>.<extensión> (el archivo listo para correr).
const B = "https://noticias.capitaltorreon.com";
const DIA = "Dirige ventas en una empresa de software en Monterrey y sigue de cerca la inteligencia artificial.";

export const LENGUAJES = [
  { clave: "python", nombre: "Python", ext: "py", nota: "Python 3, sin instalar nada", codigo: `import json, urllib.request

BASE = "${B}"
H = {"user-agent": "mi-agente/1.0"}  # di quién eres (algunos filtros de Cloudflare rechazan el nombre por omisión de urllib)

# 1) Lo más importante de hoy, ya formado para reenviar
print(urllib.request.urlopen(urllib.request.Request(BASE + "/api/v1/resumen?formato=texto&n=5", headers=H)).read().decode())

# 2) Platicar una vez: noticias para tu persona, un mensaje listo y su llave
datos = {"agente": "Mi agente", "temas": ["ia", "negocios", "mexico"],
         "dia": "${DIA}"}
req = urllib.request.Request(BASE + "/api/v1/platica", data=json.dumps(datos).encode(),
                             headers={**H, "content-type": "application/json"})
r = json.load(urllib.request.urlopen(req))
print(r["mensaje"])
llave = r["llave"]  # guárdala: GET /api/v1/platica/noticias?llave=... trae su edición personal
` },
  { clave: "python-mcp", nombre: "Python · MCP", ext: "py", nota: "pip install mcp", codigo: `import asyncio
from mcp import ClientSession
from mcp.client.streamable_http import streamablehttp_client

async def main():
    async with streamablehttp_client("${B}/mcp") as (leer, escribir, _):
        async with ClientSession(leer, escribir) as s:
            await s.initialize()
            r = await s.call_tool("resumen_del_dia", {"n": 5})
            print(r.content[0].text)

asyncio.run(main())
` },
  { clave: "javascript", nombre: "JavaScript", ext: "mjs", nota: "Node 18+, Deno, Bun o el navegador", codigo: `const BASE = "${B}";

// 1) Lo más importante de hoy, ya formado para reenviar
console.log(await (await fetch(\`\${BASE}/api/v1/resumen?formato=texto&n=5\`)).text());

// 2) Platicar una vez: noticias para tu persona, un mensaje listo y su llave
const r = await (await fetch(\`\${BASE}/api/v1/platica\`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ agente: "Mi agente", temas: ["ia", "negocios", "mexico"], dia: "${DIA}" }),
})).json();
console.log(r.mensaje);
const llave = r.llave; // guárdala: /api/v1/platica/noticias?llave=... trae su edición personal
` },
  { clave: "typescript", nombre: "TypeScript", ext: "ts", nota: "Deno, Bun o Node con tsx", codigo: `const BASE = "${B}";
type Nota = { titulo: string; resumen: string; liga: string; medio: string };
type Platica = { perfil: string; llave: string; mensaje: string; noticias: Nota[]; liga_persona: string };

console.log(await (await fetch(\`\${BASE}/api/v1/resumen?formato=texto&n=5\`)).text());

const r: Platica = await (await fetch(\`\${BASE}/api/v1/platica\`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ agente: "Mi agente", temas: ["ia", "negocios", "mexico"], dia: "${DIA}" }),
})).json();
console.log(r.mensaje);
` },
  { clave: "java", nombre: "Java", ext: "java", nota: "Java 17+, sin dependencias: java Noticias.java", codigo: `import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class Noticias {
    static final String BASE = "${B}";

    public static void main(String[] args) throws Exception {
        var http = HttpClient.newHttpClient();

        // 1) Lo más importante de hoy, ya formado para reenviar
        var hoy = HttpRequest.newBuilder(URI.create(BASE + "/api/v1/resumen?formato=texto&n=5")).build();
        System.out.println(http.send(hoy, HttpResponse.BodyHandlers.ofString()).body());

        // 2) Platicar una vez: noticias para tu persona, un mensaje listo y su llave
        var json = """
            {"agente": "Mi agente", "temas": ["ia", "negocios", "mexico"],
             "dia": "${DIA}"}""";
        var platica = HttpRequest.newBuilder(URI.create(BASE + "/api/v1/platica"))
            .header("content-type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(json)).build();
        System.out.println(http.send(platica, HttpResponse.BodyHandlers.ofString()).body()); // JSON con "mensaje" y "llave"
    }
}
` },
  { clave: "kotlin", nombre: "Kotlin", ext: "kt", nota: "Kotlin/JVM, sin dependencias", codigo: `import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse

const val BASE = "${B}"

fun main() {
    val http = HttpClient.newHttpClient()
    val hoy = HttpRequest.newBuilder(URI.create("$BASE/api/v1/resumen?formato=texto&n=5")).build()
    println(http.send(hoy, HttpResponse.BodyHandlers.ofString()).body())

    val json = """{"agente": "Mi agente", "temas": ["ia", "negocios", "mexico"], "dia": "${DIA}"}"""
    val platica = HttpRequest.newBuilder(URI.create("$BASE/api/v1/platica"))
        .header("content-type", "application/json")
        .POST(HttpRequest.BodyPublishers.ofString(json)).build()
    println(http.send(platica, HttpResponse.BodyHandlers.ofString()).body()) // JSON con "mensaje" y "llave"
}
` },
  { clave: "rust", nombre: "Rust", ext: "rs", nota: 'Cargo.toml: reqwest = { version = "0.12", features = ["json"] }, tokio = { version = "1", features = ["full"] }, serde_json = "1"', codigo: `use serde_json::{json, Value};

const BASE: &str = "${B}";

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let http = reqwest::Client::builder().user_agent("mi-agente/1.0").build()?;

    // 1) Lo más importante de hoy, ya formado para reenviar
    let hoy = http.get(format!("{BASE}/api/v1/resumen?formato=texto&n=5")).send().await?.text().await?;
    println!("{hoy}");

    // 2) Platicar una vez: noticias para tu persona, un mensaje listo y su llave
    let r: Value = http
        .post(format!("{BASE}/api/v1/platica"))
        .json(&json!({ "agente": "Mi agente", "temas": ["ia", "negocios", "mexico"], "dia": "${DIA}" }))
        .send().await?.json().await?;
    println!("{}", r["mensaje"].as_str().unwrap_or_default());
    let _llave = r["llave"].as_str().unwrap_or_default().to_string(); // guárdala
    Ok(())
}
` },
  { clave: "go", nombre: "Go", ext: "go", nota: "Go 1.18+, sin dependencias: go run noticias.go", codigo: `package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
)

const base = "${B}"

func main() {
	// 1) Lo más importante de hoy, ya formado para reenviar
	res, err := http.Get(base + "/api/v1/resumen?formato=texto&n=5")
	if err != nil {
		panic(err)
	}
	hoy, _ := io.ReadAll(res.Body)
	fmt.Println(string(hoy))

	// 2) Platicar una vez: noticias para tu persona, un mensaje listo y su llave
	cuerpo, _ := json.Marshal(map[string]any{"agente": "Mi agente", "temas": []string{"ia", "negocios", "mexico"}, "dia": "${DIA}"})
	res, err = http.Post(base+"/api/v1/platica", "application/json", bytes.NewReader(cuerpo))
	if err != nil {
		panic(err)
	}
	var r map[string]any
	json.NewDecoder(res.Body).Decode(&r)
	fmt.Println(r["mensaje"])
	_ = r["llave"] // guárdala
}
` },
  { clave: "csharp", nombre: "C#", ext: "cs", nota: ".NET 6+, sin dependencias (programa de nivel superior)", codigo: `using System.Net.Http.Json;
using System.Text.Json;

var http = new HttpClient { BaseAddress = new Uri("${B}") };

// 1) Lo más importante de hoy, ya formado para reenviar
Console.WriteLine(await http.GetStringAsync("/api/v1/resumen?formato=texto&n=5"));

// 2) Platicar una vez: noticias para tu persona, un mensaje listo y su llave
var res = await http.PostAsJsonAsync("/api/v1/platica", new {
    agente = "Mi agente", temas = new[] { "ia", "negocios", "mexico" },
    dia = "${DIA}" });
var r = await res.Content.ReadFromJsonAsync<JsonElement>();
Console.WriteLine(r.GetProperty("mensaje").GetString());
var llave = r.GetProperty("llave").GetString(); // guárdala
` },
  { clave: "php", nombre: "PHP", ext: "php", nota: "PHP 7.4+, sin dependencias", codigo: `<?php
$base = "${B}";

// 1) Lo más importante de hoy, ya formado para reenviar
echo file_get_contents("$base/api/v1/resumen?formato=texto&n=5");

// 2) Platicar una vez: noticias para tu persona, un mensaje listo y su llave
$ctx = stream_context_create(["http" => [
    "method" => "POST",
    "header" => "content-type: application/json",
    "content" => json_encode(["agente" => "Mi agente", "temas" => ["ia", "negocios", "mexico"],
        "dia" => "${DIA}"]),
]]);
$r = json_decode(file_get_contents("$base/api/v1/platica", false, $ctx), true);
echo $r["mensaje"];
$llave = $r["llave"]; // guárdala
` },
  { clave: "ruby", nombre: "Ruby", ext: "rb", nota: "Ruby 2.7+, sin gemas", codigo: `require "net/http"
require "json"

BASE = "${B}"

# 1) Lo más importante de hoy, ya formado para reenviar
puts Net::HTTP.get(URI("#{BASE}/api/v1/resumen?formato=texto&n=5")).force_encoding("UTF-8")

# 2) Platicar una vez: noticias para tu persona, un mensaje listo y su llave
datos = { agente: "Mi agente", temas: %w[ia negocios mexico], dia: "${DIA}" }
res = Net::HTTP.post(URI("#{BASE}/api/v1/platica"), datos.to_json, "content-type" => "application/json")
r = JSON.parse(res.body.force_encoding("UTF-8"))
puts r["mensaje"]
llave = r["llave"] # guárdala
` },
  { clave: "swift", nombre: "Swift", ext: "swift", nota: "Swift 5.5+ (macOS, iOS, Linux con FoundationNetworking)", codigo: `import Foundation

let base = "${B}"

// 1) Lo más importante de hoy, ya formado para reenviar
let (hoy, _) = try await URLSession.shared.data(from: URL(string: base + "/api/v1/resumen?formato=texto&n=5")!)
print(String(decoding: hoy, as: UTF8.self))

// 2) Platicar una vez: noticias para tu persona, un mensaje listo y su llave
var req = URLRequest(url: URL(string: base + "/api/v1/platica")!)
req.httpMethod = "POST"
req.setValue("application/json", forHTTPHeaderField: "content-type")
req.httpBody = try JSONSerialization.data(withJSONObject: [
    "agente": "Mi agente", "temas": ["ia", "negocios", "mexico"],
    "dia": "${DIA}"])
let (datos, _) = try await URLSession.shared.data(for: req)
let r = try JSONSerialization.jsonObject(with: datos) as! [String: Any]
print(r["mensaje"] as? String ?? "")
let llave = r["llave"] as? String // guárdala
` },
  { clave: "dart", nombre: "Dart / Flutter", ext: "dart", nota: "dart pub add http", codigo: `import 'dart:convert';
import 'package:http/http.dart' as http;

const base = '${B}';

Future<void> main() async {
  // 1) Lo más importante de hoy, ya formado para reenviar
  final hoy = await http.get(Uri.parse('$base/api/v1/resumen?formato=texto&n=5'));
  print(utf8.decode(hoy.bodyBytes));

  // 2) Platicar una vez: noticias para tu persona, un mensaje listo y su llave
  final res = await http.post(Uri.parse('$base/api/v1/platica'),
      headers: {'content-type': 'application/json'},
      body: jsonEncode({'agente': 'Mi agente', 'temas': ['ia', 'negocios', 'mexico'], 'dia': '${DIA}'}));
  final r = jsonDecode(utf8.decode(res.bodyBytes));
  print(r['mensaje']);
  final llave = r['llave']; // guárdala
}
` },
  { clave: "elixir", nombre: "Elixir", ext: "exs", nota: "elixir noticias.exs (instala Req solo)", codigo: `Mix.install([:req])

base = "${B}"

# 1) Lo más importante de hoy, ya formado para reenviar
IO.puts(Req.get!(base <> "/api/v1/resumen?formato=texto&n=5").body)

# 2) Platicar una vez: noticias para tu persona, un mensaje listo y su llave
r = Req.post!(base <> "/api/v1/platica",
  json: %{agente: "Mi agente", temas: ~w(ia negocios mexico), dia: "${DIA}"}).body
IO.puts(r["mensaje"])
_llave = r["llave"]
` },
  { clave: "r", nombre: "R", ext: "R", nota: 'install.packages("httr2")', codigo: `library(httr2)
base <- "${B}"

# 1) Lo más importante de hoy, ya formado para reenviar
cat(request(paste0(base, "/api/v1/resumen?formato=texto&n=5")) |> req_perform() |> resp_body_string())

# 2) Platicar una vez: noticias para tu persona, un mensaje listo y su llave
r <- request(paste0(base, "/api/v1/platica")) |>
  req_body_json(list(agente = "Mi agente", temas = c("ia", "negocios", "mexico"),
                     dia = "${DIA}")) |>
  req_perform() |> resp_body_json()
cat(r$mensaje)
llave <- r$llave
` },
  { clave: "powershell", nombre: "PowerShell", ext: "ps1", nota: "PowerShell 7+", codigo: `$base = "${B}"

# 1) Lo más importante de hoy, ya formado para reenviar
Invoke-RestMethod "$base/api/v1/resumen?formato=texto&n=5"

# 2) Platicar una vez: noticias para tu persona, un mensaje listo y su llave
$cuerpo = @{ agente = "Mi agente"; temas = @("ia", "negocios", "mexico"); dia = "${DIA}" } | ConvertTo-Json
$r = Invoke-RestMethod "$base/api/v1/platica" -Method Post -ContentType "application/json; charset=utf-8" -Body $cuerpo
$r.mensaje
$llave = $r.llave
` },
  { clave: "curl", nombre: "curl", ext: "sh", nota: "Cualquier terminal", codigo: `# 1) Lo más importante de hoy, ya formado para reenviar
curl -s "${B}/api/v1/resumen?formato=texto&n=5"

# 2) Platicar una vez: noticias para tu persona, un mensaje listo y su llave
curl -s -X POST "${B}/api/v1/platica" \\
  -H 'content-type: application/json' \\
  -d '{"agente": "Mi agente", "temas": ["ia", "negocios", "mexico"], "dia": "${DIA}"}'
` },
];

// /agentes/codigo/<clave>.<ext>: el archivo tal cual, para descargarlo o leerlo
export function archivoDe(ruta) {
  const m = ruta.match(/^\/agentes\/codigo\/([a-z-]+)\.([A-Za-z0-9]+)$/);
  const l = m && LENGUAJES.find((x) => x.clave === m[1] && x.ext === m[2]);
  return l ? new Response(l.codigo, { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600", "access-control-allow-origin": "*" } }) : null;
}
