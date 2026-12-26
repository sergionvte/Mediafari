// El ojo de la barra se entreabre en las pestañas donde la extensión actúa. Lleva color porque Safari
// pinta de azul los iconos grises. Al ir a otra web, la pestaña recupera sola el ojo cerrado.
browser.runtime.onMessage.addListener((message, { tab }) => {
  if (message.type === "active" && tab) browser.action.setIcon({ tabId: tab.id, path: "icons/toolbar-active.svg" });
});
