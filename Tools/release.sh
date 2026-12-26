#!/bin/bash
# Prepara dist/CleanTube-X.Y.Z.zip con firma ad hoc (sin identidad). Con --publicar crea también la release.
set -euo pipefail
cd "$(dirname "$0")/.."

version=$(plutil -extract version raw "CleanTube Extension/Resources/manifest.json")
notes=$(awk -v v="## [$version]" 'index($0, v) == 1 { on = 1; next } /^## / { on = 0 } on' CHANGELOG.md)
[[ -n $notes ]] || { echo "Falta la sección [$version] en CHANGELOG.md" >&2; exit 1; }

xcodebuild -quiet -project CleanTube.xcodeproj -scheme CleanTube -configuration Release -derivedDataPath build \
  -destination 'generic/platform=macOS' ONLY_ACTIVE_ARCH=NO DEPLOYMENT_POSTPROCESSING=YES STRIP_INSTALLED_PRODUCT=YES \
  CODE_SIGN_STYLE=Manual CODE_SIGN_IDENTITY=- DEVELOPMENT_TEAM= PROVISIONING_PROFILE_SPECIFIER= \
  MARKETING_VERSION="$version" build
app=build/Build/Products/Release/CleanTube.app
codesign --verify --deep --strict "$app"
if codesign -dvv "$app" 2>&1 | grep -q '^Authority='; then
  echo "La app lleva una firma con identidad: no se publica." >&2
  exit 1
fi
if LC_ALL=C grep -rlaE "$HOME|@icloud|@gmail" "$app"; then
  echo "La app contiene rutas o datos personales: no se publica." >&2
  exit 1
fi

name=CleanTube-$version.zip
rm -rf dist && mkdir dist
ditto -c -k --keepParent "$app" "dist/$name"
(cd dist && shasum -a 256 "$name" > "$name.sha256")
rm -rf build
echo "Listo: dist/$name"

[[ ${1:-} == --publicar ]] || exit 0
[[ -z $(git status --porcelain) ]] || { echo "Hay cambios sin guardar." >&2; exit 1; }
git fetch -q origin
[[ $(git rev-parse HEAD) == $(git rev-parse origin/main) ]] || { echo "Hay commits sin subir a main." >&2; exit 1; }
gh release create "v$version" "dist/$name" "dist/$name.sha256" --target "$(git rev-parse HEAD)" --title "CleanTube $version" --notes "$notes"
