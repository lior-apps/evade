#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
magick -background none design/brand/hazard-mark.svg -background '#0A0A0B' -alpha remove -alpha off PNG24:design/brand/icon.png
magick -background none design/brand/hazard-mark.svg -resize 768x768 -gravity center -background none -extent 1024x1024 PNG32:design/brand/adaptive-icon.png
magick design/brand/icon.png PNG24:design/brand/splash-icon.png
sed "s/#EDEDE6/#0A0A0B/g" design/brand/hazard-mark.svg | magick -background "#EDEDE6" svg:- -alpha remove -alpha off PNG24:design/brand/splash-light.png
magick design/brand/icon.png -resize 64x64 PNG24:design/brand/favicon.png
test "$(magick identify -format '%w %h %[opaque]' design/brand/icon.png)" = '1024 1024 True'
test "$(magick identify -format '%w %h' design/brand/adaptive-icon.png)" = '1024 1024'
test "$(magick design/brand/adaptive-icon.png -alpha extract -threshold 0 '(' -size 1024x1024 xc:black -fill white -draw 'circle 512,512 824,512' ')' -compose DstOut -composite -format '%[fx:maxima]' info:)" = '0'
