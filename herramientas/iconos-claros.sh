#!/bin/sh
# RLR · Noticias CapitalTorreon — el ícono blanco (para quien usa la app en tema claro)
set -e
cd "$(dirname "$0")/.."
logo() { # $1 = escala del dibujo dentro del cuadro de 64
  echo "<g transform=\"translate(32 32) scale($1) translate(-32 -32)\"><rect x=\"13\" y=\"13\" width=\"38\" height=\"22\" rx=\"6\" fill=\"#f7931a\"/><rect x=\"13\" y=\"40\" width=\"38\" height=\"5\" rx=\"2.5\" fill=\"#16181d\"/><rect x=\"13\" y=\"48\" width=\"24\" height=\"5\" rx=\"2.5\" fill=\"#a3a9b5\"/><circle cx=\"43\" cy=\"21\" r=\"3.2\" fill=\"#ffffff\"/></g>"
}
redondo="<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\"><!-- RLR · Noticias CapitalTorreon --><rect width=\"64\" height=\"64\" rx=\"15\" fill=\"#ffffff\"/>$(logo 1)</svg>"
cuadro() { echo "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 64 64\"><rect width=\"64\" height=\"64\" fill=\"#ffffff\"/>$(logo $1)</svg>"; }
echo "$redondo" > publico/marca-claro.svg
echo "$redondo" | rsvg-convert -w 192 -h 192 -o publico/icono-claro-192.png
echo "$redondo" | rsvg-convert -w 512 -h 512 -o publico/icono-claro-512.png
cuadro 0.94 | rsvg-convert -w 180 -h 180 -o publico/icono-claro-180.png
cuadro 0.78 | rsvg-convert -w 512 -h 512 -o publico/icono-claro-mascara-512.png
