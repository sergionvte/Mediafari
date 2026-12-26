#!/bin/bash
# Compila Calma con tu certificado de desarrollo, la copia en Aplicaciones y la abre.
set -euo pipefail
cd "$(dirname "$0")/.."

# El equipo sale del certificado «Apple Development» del llavero; también se puede indicar: TEAM=XXXXXXXXXX Tools/install.sh
certificate=$(security find-certificate -c "Apple Development" -p 2>/dev/null || true)
TEAM=${TEAM:-$(openssl x509 -noout -subject <<<"$certificate" 2>/dev/null | grep -oE 'OU ?= ?[A-Z0-9]+' | grep -oE '[A-Z0-9]+$' || true)}
if [[ -z $TEAM ]]; then
  echo "No hay ningún certificado de desarrollo. En Xcode → Settings → Accounts, añade tu cuenta de Apple (sirve una gratuita) y crea uno en Manage Certificates." >&2
  exit 1
fi

xcodebuild -quiet -project CleanTube.xcodeproj -scheme CleanTube -configuration Release \
  -derivedDataPath build DEVELOPMENT_TEAM="$TEAM" CODE_SIGN_STYLE=Automatic build
app=build/Build/Products/Release/Calma.app
codesign --verify --deep --strict "$app"

# Calma se llamaba CleanTube: se retiran las dos copias, pero solo si son de esta extensión.
for old in /Applications/Calma.app /Applications/CleanTube.app; do
  [[ -d $old ]] || continue
  if [[ $(plutil -extract CFBundleIdentifier raw "$old/Contents/Info.plist") == com.personal.cleantube ]]; then
    osascript -e "quit app \"$old\"" || true
    rm -rf "$old"
  elif [[ $old == */Calma.app ]]; then
    echo "Ya hay otra app llamada Calma en Aplicaciones: no se toca ni se instala." >&2
    exit 1
  fi
done
ditto "$app" /Applications/Calma.app
rm -rf build
open /Applications/Calma.app
echo "Instalada. Cierra Safari con ⌘Q y vuelve a abrirlo."
