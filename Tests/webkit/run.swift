// Abre una página con la extensión cargada en WebKit y ejecuta una prueba dentro.
//   run <extensión> <página> <prueba.js> <ajustes JSON|-> [captura.png] [-AppleLanguages '(en-US)']
// <página>: una URL, «archivo.html@URL» (el archivo se sirve como si fuera esa URL),
//           o «popup@…» para probar la ventana de la extensión sobre esa página.
// La prueba dispone de check(condición, motivo), until(función, segundos), sleep(ms), configure(ajustes)
// y message(tipo), que devuelve la respuesta de la pestaña. En la página, icon() da el color del icono
// de la barra: «gris», «color» o «ninguno».
import AppKit
import WebKit

final class PageWindow: NSWindow {
  override var isKeyWindow: Bool { true }
  override var canBecomeKey: Bool { true }
}

@MainActor final class Tab: NSObject, WKWebExtensionTab {
  let web: WKWebView
  weak var window: Window?
  init(_ web: WKWebView) { self.web = web }
  func webView(for context: WKWebExtensionContext) -> WKWebView? { web }
  func window(for context: WKWebExtensionContext) -> (any WKWebExtensionWindow)? { window }
  func isSelected(for context: WKWebExtensionContext) -> Bool { true }
}

@MainActor final class Window: NSObject, WKWebExtensionWindow {
  let tab: Tab
  init(_ tab: Tab) {
    self.tab = tab
    super.init()
    tab.window = self
  }
  func tabs(for context: WKWebExtensionContext) -> [any WKWebExtensionTab] { [tab] }
  func activeTab(for context: WKWebExtensionContext) -> (any WKWebExtensionTab)? { tab }
  func isPrivate(for context: WKWebExtensionContext) -> Bool { false }
}

struct Failure: Error, CustomStringConvertible { let description: String }

@MainActor final class Runner: NSObject, NSApplicationDelegate, WKWebExtensionControllerDelegate, WKNavigationDelegate, WKDownloadDelegate {
  let arguments = CommandLine.arguments
  var window: Window!
  var controller: WKWebExtensionController!
  var action: WKWebExtension.Action?
  var shown: [NSWindow] = []

  static let helpers = """
    const failures = window.__failures = [], sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const check = (ok, reason) => { if (!ok) failures.push(reason); return ok; };
    const until = async (test, seconds = 15) => {
      for (let i = 0; i < seconds * 10; i++) { const value = await test(); if (value) return value; await sleep(100); }
    };
    const painting = () => Promise.race([new Promise((resolve) => requestAnimationFrame(() => resolve(true))), sleep(400)]);
    check(await until(painting, 10), "la página está frenada: no pinta fotogramas");
    const configure = async (settings) => { window.__settings = JSON.stringify(settings); await until(() => !window.__settings); await sleep(600); };
    const icon = async () => { window.__icon = "?"; await until(() => window.__icon !== "?", 5); return window.__icon; };
    // Envía un mensaje a la pestaña, como hace la ventana de la extensión.
    const message = async (type) => { window.__reply = null; window.__message = type; return until(() => window.__reply, 5); };
    """

  func webExtensionController(_ controller: WKWebExtensionController, openWindowsFor context: WKWebExtensionContext) -> [any WKWebExtensionWindow] { [window] }
  func webExtensionController(_ controller: WKWebExtensionController, focusedWindowFor context: WKWebExtensionContext) -> (any WKWebExtensionWindow)? { window }
  func webExtensionController(
    _ controller: WKWebExtensionController, presentActionPopup action: WKWebExtension.Action,
    for context: WKWebExtensionContext, completionHandler: @escaping ((any Error)?) -> Void
  ) {
    self.action = action
    action.popupPopover?.behavior = .applicationDefined
    action.popupPopover?.animates = false
    action.popupPopover?.show(relativeTo: NSRect(x: 600, y: 700, width: 20, height: 20), of: window.tab.web, preferredEdge: .minY)
    if let popup = action.popupWebView?.window { hide(popup) }
    completionHandler(nil)
  }

  // Las pruebas casi no se ven ni reciben clics, para no estorbar a quien usa el Mac. No pueden ser
  // del todo transparentes ni taparse entre sí: WebKit frena las páginas que no están a la vista.
  func hide(_ window: NSWindow) {
    window.alphaValue = 0.01
    window.ignoresMouseEvents = true
    window.level = .floating
    window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary]
  }

  // Las descargas van a la carpeta DESCARGAS.
  func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
    decisionHandler(action.shouldPerformDownload ? .download : .allow)
  }
  func webView(_ webView: WKWebView, navigationAction: WKNavigationAction, didBecome download: WKDownload) { download.delegate = self }
  func download(_ download: WKDownload, decideDestinationUsing response: URLResponse, suggestedFilename: String, completionHandler: @escaping @MainActor (URL?) -> Void) {
    completionHandler(ProcessInfo.processInfo.environment["DESCARGAS"].map { URL(fileURLWithPath: $0).appendingPathComponent(suggestedFilename) })
  }

  func show(_ web: WKWebView) {
    let window = PageWindow(contentRect: web.frame, styleMask: [.titled], backing: .buffered, defer: false)
    window.isReleasedWhenClosed = false
    window.contentView = web
    hide(window)
    let slot = Int(ProcessInfo.processInfo.environment["SLOT"] ?? "") ?? 0
    window.setFrameOrigin(NSPoint(x: slot * 330 - 300, y: 40))
    window.orderFrontRegardless()
    shown.append(window)
  }

  func load(_ page: String, in web: WKWebView) throws {
    let parts = page.split(separator: "@", maxSplits: 1).map(String.init)
    if parts.count == 2, parts[0].hasSuffix(".html"), let url = URL(string: parts[1]) {
      web.loadSimulatedRequest(URLRequest(url: url), responseHTML: try String(contentsOfFile: parts[0], encoding: .utf8))
    } else if let url = URL(string: page) {
      web.load(URLRequest(url: url))
    }
  }

  // Safari pinta de azul los iconos grises; los que llevan color los deja como son.
  func iconKind(_ context: WKWebExtensionContext) -> String {
    guard let tiff = context.action(for: window.tab)?.icon(for: CGSize(width: 32, height: 32))?.tiffRepresentation,
      let image = NSBitmapImageRep(data: tiff) else { return "ninguno" }
    for x in 0..<image.pixelsWide {
      for y in 0..<image.pixelsHigh {
        guard let color = image.colorAt(x: x, y: y)?.usingColorSpace(.deviceRGB), color.alphaComponent > 0.5 else { continue }
        if color.saturationComponent > 0.1 { return "color" }
      }
    }
    return "gris"
  }

  func save(_ settings: String, from background: WKWebView) async throws {
    _ = try await background.callAsyncJavaScript(
      "await browser.storage.local.set(JSON.parse(settings))", arguments: ["settings": settings], contentWorld: .page)
  }

  func test() async throws {
    let webExtension = try await WKWebExtension(resourceBaseURL: URL(fileURLWithPath: arguments[1], isDirectory: true).absoluteURL)
    if let error = webExtension.errors.first { throw Failure(description: "manifest: \(error.localizedDescription)") }
    let context = WKWebExtensionContext(for: webExtension)
    context.hasAccessToPrivateData = true // El perfil de pruebas no guarda nada: para WebKit es privado.
    for permission in webExtension.requestedPermissions { context.setPermissionStatus(.grantedExplicitly, for: permission) }
    for pattern in webExtension.allRequestedMatchPatterns { context.setPermissionStatus(.grantedExplicitly, for: pattern) }
    controller = WKWebExtensionController(configuration: .nonPersistent())
    controller.delegate = self

    let configuration = WKWebViewConfiguration()
    configuration.webExtensionController = controller
    // Con caché propia no se descarga cada web entera en cada prueba. Los ajustes sí empiezan de cero.
    let slot = Int(ProcessInfo.processInfo.environment["SLOT"] ?? "") ?? 0
    let cache = UUID(uuidString: String(format: "CA17A000-0000-4000-8000-%012d", slot))!
    configuration.websiteDataStore = WKWebsiteDataStore(forIdentifier: cache)
    configuration.mediaTypesRequiringUserActionForPlayback = []
    let web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1280, height: 800), configuration: configuration)
    web.customUserAgent = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Safari/605.1.15"
    let mute = NSSelectorFromString("_setPageMuted:")
    if web.responds(to: mute) {
      typealias Mute = @convention(c) (AnyObject, Selector, UInt) -> Void
      unsafeBitCast(web.method(for: mute), to: Mute.self)(web, mute, 1)
    }
    web.navigationDelegate = self
    window = Window(Tab(web))
    try controller.load(context)
    controller.didOpenWindow(window)
    controller.didFocusWindow(window)
    show(web)

    // Una página de la extensión, para guardar ajustes.
    let background = WKWebView(frame: NSRect(x: 0, y: 0, width: 340, height: 600), configuration: context.webViewConfiguration!)
    background.load(URLRequest(url: context.baseURL.appendingPathComponent("popup.html")))
    try await Task.sleep(for: .seconds(1.5))
    if arguments[4] != "-" { try await save(arguments[4], from: background) }

    let isPopup = arguments[2].hasPrefix("popup@")
    try load(isPopup ? String(arguments[2].dropFirst(6)) : arguments[2], in: web)
    try await Task.sleep(for: .seconds(2))
    var target = web
    if isPopup {
      context.performAction(for: window.tab)
      try await Task.sleep(for: .seconds(2))
      guard let popup = action?.popupWebView else { throw Failure(description: "la ventana no se abrió") }
      popup.window?.appearance = NSAppearance(named: .darkAqua)
      target = popup
    }
    let sync = Task { @MainActor in
      while !Task.isCancelled {
        try? await Task.sleep(for: .milliseconds(150))
        if let type = try? await target.evaluateJavaScript("window.__message || ''") as? String, !type.isEmpty {
          let reply = try? await background.callAsyncJavaScript(
            "const [tab] = await browser.tabs.query({ active: true }); return JSON.stringify(await browser.tabs.sendMessage(tab.id, { type }) ?? {})",
            arguments: ["type": type], contentWorld: .page) as? String
          _ = try? await target.evaluateJavaScript("window.__message = ''; window.__reply = \(reply ?? "{ error: true }")")
        }
        if (try? await target.evaluateJavaScript("window.__icon === '?'") as? Bool) == true {
          _ = try? await target.evaluateJavaScript("window.__icon = '\(iconKind(context))'")
        }
        guard let settings = try? await target.evaluateJavaScript("window.__settings || ''") as? String, !settings.isEmpty else { continue }
        try? await save(settings, from: background)
        _ = try? await target.evaluateJavaScript("window.__settings = ''")
      }
    }
    let body = try String(contentsOfFile: arguments[3], encoding: .utf8)
    let script = """
      (async () => { \(Runner.helpers)
      \(body)
      ;return failures; })().then((failures) => { window.__result = failures.join("\\n") || "OK"; },
        (error) => { window.__result = "excepción: " + error + " " + (error.stack ?? ""); }); 1
      """
    var result = ""
    for _ in 0..<750 where result.isEmpty {
      // Algunas webs se recargan solas al abrirse: la prueba empieza de nuevo.
      if (try? await target.evaluateJavaScript("!window.__failures") as? Bool) == true { _ = try? await target.evaluateJavaScript(script) }
      try await Task.sleep(for: .milliseconds(100))
      result = (try? await target.evaluateJavaScript("window.__result || ''") as? String) ?? ""
    }
    if result.isEmpty {
      let partial = try? await target.evaluateJavaScript("(window.__failures ?? ['la página se recargó']).join('\\n')") as? String
      result = "sin terminar en 75 s. \(partial ?? "")"
    }
    sync.cancel()
    if arguments.count > 5, arguments[5].hasSuffix(".png"), let image = try? await target.takeSnapshot(configuration: nil),
      let tiff = image.tiffRepresentation, let png = NSBitmapImageRep(data: tiff)?.representation(using: .png, properties: [:]) {
      try png.write(to: URL(fileURLWithPath: arguments[5]))
    }
    if result != "OK" { throw Failure(description: result) }
  }

  func applicationDidFinishLaunching(_ notification: Notification) {
    Task { @MainActor in
      do {
        try await test()
        print("OK")
        exit(0)
      } catch {
        print("FALLO: \(error)")
        exit(1)
      }
    }
  }
}

setbuf(stdout, nil)
let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let runner = MainActor.assumeIsolated { Runner() }
app.delegate = runner
app.run()
