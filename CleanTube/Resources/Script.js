// La página está en inglés; en un Mac en español se traduce aquí.
const spanish = navigator.language.startsWith("es") && {
    "state-on": "La extensión Mediafari está activada. Puedes desactivarla en Safari → Ajustes → Extensiones.",
    "state-off": "La extensión Mediafari está desactivada. Puedes activarla en Safari → Ajustes → Extensiones.",
    "state-unknown": "Puedes activar la extensión Mediafari en Safari → Ajustes → Extensiones.",
    "open-preferences": "Salir y abrir los ajustes de Safari…",
};

function show(enabled, useSettingsInsteadOfPreferences) {
    if (useSettingsInsteadOfPreferences) {
        document.getElementsByClassName('state-on')[0].innerText = "Mediafari’s extension is currently on. You can turn it off in the Extensions section of Safari Settings.";
        document.getElementsByClassName('state-off')[0].innerText = "Mediafari’s extension is currently off. You can turn it on in the Extensions section of Safari Settings.";
        document.getElementsByClassName('state-unknown')[0].innerText = "You can turn on Mediafari’s extension in the Extensions section of Safari Settings.";
        document.getElementsByClassName('open-preferences')[0].innerText = "Quit and Open Safari Settings…";
    }

    for (const [name, text] of Object.entries(spanish || {})) {
        document.getElementsByClassName(name)[0].innerText = text;
    }

    if (typeof enabled === "boolean") {
        document.body.classList.toggle(`state-on`, enabled);
        document.body.classList.toggle(`state-off`, !enabled);
    } else {
        document.body.classList.remove(`state-on`);
        document.body.classList.remove(`state-off`);
    }
}

function openPreferences() {
    webkit.messageHandlers.controller.postMessage("open-preferences");
}

document.querySelector("button.open-preferences").addEventListener("click", openPreferences);
