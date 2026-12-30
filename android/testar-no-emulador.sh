#!/usr/bin/env bash
# Instala o APK de teste e o exercita na mesma tela do Galaxy Tab S6 Lite: 2000 × 1200 a 240 dpi.
set -euo pipefail
mkdir -p telas
trap 'adb logcat -d > telas/logcat.txt || true' EXIT
adb shell wm size 1200x2000
adb shell wm density 240
adb install -g apk/outputs/apk/debug/app-debug.apk
adb install -g apk/outputs/apk/androidTest/debug/app-debug-androidTest.apk
saida=$(adb shell am instrument -w app.sirene.musica.teste.test/androidx.test.runner.AndroidJUnitRunner | tee telas/resultado.txt)
adb pull /sdcard/Android/data/app.sirene.musica.teste/files/telas/. telas/ || true
echo "$saida"
if ! grep -q '^OK (' <<< "$saida"; then
  adb logcat -d -b crash | tail -60
  exit 1
fi
