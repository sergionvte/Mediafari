#!/bin/bash
# Pruebas: primero las de código (node) y luego las de página, en WebKit con la extensión cargada.
#   Tools/test.sh            todo; las de YouTube necesitan conexión
#   Tools/test.sh --rapido   sin YouTube
set -uo pipefail
cd "$(dirname "$0")/.."

if compgen -G "Tests/unit/*.test.mjs" >/dev/null; then node --test --test-reporter=dot "Tests/unit/*.test.mjs" || exit 1; fi

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
swiftc -O -suppress-warnings Tests/webkit/run.swift -o "$work/run" || exit 1

slot=0
page() { # nombre, página, prueba, ajustes, [idioma]
  local name=$1; shift
  slot=$((slot + 1))
  { SLOT=$slot "$work/run" "CleanTube Extension/Resources" "$1" "Tests/webkit/$2" "$3" "${CAPTURAS:-$work}/$name.png" ${4:+-AppleLanguages "($4)"} >"$work/$name.txt" 2>/dev/null
    echo $? >"$work/$name.exit"; } &
}
video=https://www.youtube.com/watch?v=aqz-KE-bpKQ
if [[ ${1:-} != --rapido ]]; then
  page youtube-es "$video" youtube.js '{"relatedLimit":"5"}' es-MX
  page youtube-en "$video" youtube.js '{"relatedLimit":"5"}' en-US
fi
blank=Tests/pages/blank.html
page video-x "Tests/pages/media.html@https://x.com/home" media.js -
page video-instagram "Tests/pages/media.html@https://www.instagram.com/" media.js -
page popup-es "popup@$blank@https://www.youtube.com/" popup.js - es-MX
page popup-en "popup@$blank@https://www.youtube.com/" popup.js - en-US
wait

failed=0
for result in "$work"/*.exit; do
  [[ -e $result ]] || continue
  name=$(basename "$result" .exit)
  echo "$name: $(cat "$work/$name.txt")"
  [[ $(<"$result") == 0 ]] || failed=1
done
((failed)) && { echo "Hay pruebas que fallan"; exit 1; }
echo "Todas las pruebas pasan"
