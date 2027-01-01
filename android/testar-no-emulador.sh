#!/usr/bin/env bash
# Instala o APK de teste e o exercita na mesma tela do Galaxy Tab S6 Lite: 2000 × 1200 a 240 dpi.
set -euo pipefail
mkdir -p telas
trap 'adb logcat -d > telas/logcat.txt || true' EXIT
adb shell wm size 1200x2000
adb shell wm density 240
# O aviso de travamento de outro app, como o launcher, cobre o Sirene e recebe os toques do teste.
# Sem o aviso, o Android encerra quem travou. Se for o Sirene, o teste continua falhando.
adb shell settings put global hide_error_dialogs 1
adb install -g apk/outputs/apk/debug/app-debug.apk
adb install -g apk/outputs/apk/androidTest/debug/app-debug-androidTest.apk
# Compilar antes evita que a primeira abertura dispute processador com o fim da inicialização.
adb shell cmd package compile -m speed -f app.sirene.musica.teste
saida=$(adb shell am instrument -w app.sirene.musica.teste.test/androidx.test.runner.AndroidJUnitRunner | tee telas/resultado.txt)
adb pull /sdcard/Android/data/app.sirene.musica.teste/files/telas/. telas/ || true
echo "$saida"
if ! grep -q '^OK (' <<< "$saida"; then
  adb logcat -d -b crash | tail -60
  # Quando o app para de responder, a pilha da thread principal mostra em que ponto.
  adb root > /dev/null && adb wait-for-device
  adb shell 'for a in /data/anr/anr_*; do [ -f "$a" ] && grep -m1 Subject "$a" && grep -m1 -A25 "^\"main\"" "$a"; done' || true
  adb logcat -d | grep -E 'ANR in|CPU usage|TOTAL' | tail -12
  exit 1
fi
