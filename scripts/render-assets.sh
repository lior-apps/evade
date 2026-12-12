#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
magick -background none assets/hazard-mark.svg -background '#0A0A0B' -alpha remove -alpha off PNG24:assets/icon.png
magick -background none assets/hazard-mark.svg -resize 768x768 -gravity center -background none -extent 1024x1024 PNG32:assets/adaptive-icon.png
magick assets/icon.png PNG24:assets/splash-icon.png
sed "s/#EDEDE6/#0A0A0B/g" assets/hazard-mark.svg | magick -background "#EDEDE6" svg:- -alpha remove -alpha off PNG24:assets/splash-light.png
magick assets/icon.png -resize 64x64 PNG24:assets/favicon.png
test "$(magick identify -format '%w %h %[opaque]' assets/icon.png)" = '1024 1024 True'
test "$(magick identify -format '%w %h' assets/adaptive-icon.png)" = '1024 1024'
test "$(magick assets/adaptive-icon.png -alpha extract -threshold 0 '(' -size 1024x1024 xc:black -fill white -draw 'circle 512,512 824,512' ')' -compose DstOut -composite -format '%[fx:maxima]' info:)" = '0'
