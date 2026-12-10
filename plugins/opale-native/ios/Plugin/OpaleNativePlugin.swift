import Capacitor
import Foundation
import UIKit
import WebKit

/// Plugin natif de l'appli Opale (Capacitor 7).
/// - request : requêtes vers le serveur d'Opale avec le réseau d'iOS. Les cookies (session « opale ») sont gardés
///   dans HTTPCookieStorage.shared, envoyés et renouvelés automatiquement. Le corps de la réponse revient en base64,
///   tel que le serveur l'a envoyé.
/// - signIn : ouvre la page de connexion d'Opale (/auth/login) dans une fenêtre de l'appli. Quand Discord renvoie
///   vers /auth/callback, le serveur pose le cookie « opale » : il est recopié pour les requêtes de l'appli.
/// - signOut, hasSession : effacer ou vérifier la session enregistrée sur l'appareil.
/// Les boîtes de dialogue du dashboard (alert, confirm, prompt) s'affichent en français.
@objc(OpaleNativePlugin)
public class OpaleNativePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "OpaleNativePlugin"
    public let jsName = "OpaleNative"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "request", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "signOut", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "hasSession", returnType: CAPPluginReturnPromise)
    ]

    static let sessionCookie = "opale"
    /// Le plugin ne parle qu'au serveur d'Opale.
    static let servers: Set<String> = ["opale-bot.com", "www.opale-bot.com"]
    private var flow: OpaleLoginFlow?
    private var dialogs: OpaleDialogs?
    private lazy var session: URLSession = {
        let config = URLSessionConfiguration.default
        config.httpCookieStorage = HTTPCookieStorage.shared
        config.httpCookieAcceptPolicy = .always
        config.httpShouldSetCookies = true
        config.requestCachePolicy = .reloadIgnoringLocalCacheData
        config.urlCache = nil
        config.timeoutIntervalForRequest = 45
        return URLSession(configuration: config)
    }()

    override public func load() {
        HTTPCookieStorage.shared.cookieAcceptPolicy = .always
        DispatchQueue.main.async { [weak self] in
            guard let self = self, let webView = self.bridge?.webView else { return }
            let proxy = OpaleDialogs(original: webView.uiDelegate) { [weak self] in self?.bridge?.viewController }
            self.dialogs = proxy
            webView.uiDelegate = proxy
        }
    }

    // MARK: - Requêtes

    @objc func request(_ call: CAPPluginCall) {
        guard let raw = call.getString("url"), let url = URL(string: raw), url.scheme == "https",
              let host = url.host?.lowercased(), OpaleNativePlugin.servers.contains(host) else {
            call.reject("Adresse invalide.", "INVALID_URL")
            return
        }
        var req = URLRequest(url: url)
        req.httpMethod = (call.getString("method") ?? "GET").uppercased()
        req.timeoutInterval = (call.getDouble("timeout") ?? 45000) / 1000
        if let headers = call.getObject("headers") {
            for (name, value) in headers {
                if let text = value as? String {
                    req.setValue(text, forHTTPHeaderField: name)
                }
            }
        }
        if let body = call.getString("body") {
            req.httpBody = Data(body.utf8)
        }
        session.dataTask(with: req) { data, response, error in
            if let error = error {
                call.reject(error.localizedDescription, "NETWORK", error)
                return
            }
            guard let http = response as? HTTPURLResponse else {
                call.reject("Réponse invalide.", "NETWORK")
                return
            }
            var headers: [String: String] = [:]
            for (key, value) in http.allHeaderFields {
                let name = (key as? String) ?? String(describing: key)
                headers[name.lowercased()] = (value as? String) ?? String(describing: value)
            }
            call.resolve([
                "status": http.statusCode,
                "headers": headers,
                "body": (data ?? Data()).base64EncodedString()
            ])
        }.resume()
    }

    // MARK: - Session

    @objc func signIn(_ call: CAPPluginCall) {
        guard let raw = call.getString("url"), let url = URL(string: raw), url.scheme == "https",
              let host = url.host?.lowercased(), OpaleNativePlugin.servers.contains(host), url.path.hasPrefix("/auth/login") else {
            call.reject("Adresse de connexion invalide.", "INVALID_URL")
            return
        }
        DispatchQueue.main.async {
            if self.flow != nil {
                call.reject("Une connexion est déjà en cours.", "BUSY")
                return
            }
            guard let presenter = self.bridge?.viewController else {
                call.reject("Fenêtre indisponible.", "NO_WINDOW")
                return
            }
            let flow = OpaleLoginFlow(start: url, host: host) { [weak self] result in
                self?.flow = nil
                switch result {
                case .success(let redirect):
                    call.resolve(["redirect": redirect])
                case .failure(let failure):
                    call.reject(failure.message, failure.code)
                }
            }
            self.flow = flow
            flow.present(from: presenter)
        }
    }

    @objc func signOut(_ call: CAPPluginCall) {
        let jar = HTTPCookieStorage.shared
        for cookie in jar.cookies ?? [] where cookie.name == OpaleNativePlugin.sessionCookie {
            jar.deleteCookie(cookie)
        }
        DispatchQueue.main.async {
            let store = WKWebsiteDataStore.default().httpCookieStore
            store.getAllCookies { cookies in
                let group = DispatchGroup()
                for cookie in cookies where cookie.name == OpaleNativePlugin.sessionCookie || cookie.name == "opale_state" {
                    group.enter()
                    store.delete(cookie) { group.leave() }
                }
                group.notify(queue: .main) { call.resolve() }
            }
        }
    }

    @objc func hasSession(_ call: CAPPluginCall) {
        let now = Date()
        let found = (HTTPCookieStorage.shared.cookies ?? []).contains { cookie in
            cookie.name == OpaleNativePlugin.sessionCookie && (cookie.expiresDate.map { $0 > now } ?? true)
        }
        call.resolve(["value": found])
    }

    /// Remplace la session de l'appli par celle reçue dans la fenêtre de connexion.
    static func keepSession(_ cookie: HTTPCookie) {
        let jar = HTTPCookieStorage.shared
        for old in jar.cookies ?? [] where old.name == sessionCookie {
            jar.deleteCookie(old)
        }
        jar.setCookie(cookie)
    }

    static let accent = UIColor(red: 63 / 255, green: 107 / 255, blue: 87 / 255, alpha: 1)
}

// MARK: - Fenêtre de connexion avec Discord

final class OpaleLoginFlow: NSObject, WKNavigationDelegate, WKUIDelegate, UIAdaptivePresentationControllerDelegate {
    struct Failure: Error {
        let message: String
        let code: String
    }

    private let start: URL
    private let host: String
    private let completion: (Result<String, Failure>) -> Void
    private let webView: WKWebView
    private let page = UIViewController()
    private let progress = UIProgressView(progressViewStyle: .bar)
    private var navigation: UINavigationController?
    private var progressWatch: NSKeyValueObservation?
    private var sawCallback = false
    private var errorPage = false
    private var finished = false

    init(start: URL, host: String, completion: @escaping (Result<String, Failure>) -> Void) {
        self.start = start
        self.host = host.lowercased()
        self.completion = completion
        let config = WKWebViewConfiguration()
        config.websiteDataStore = WKWebsiteDataStore.default()
        let version = UIDevice.current.systemVersion.split(separator: ".").prefix(2).joined(separator: ".")
        config.applicationNameForUserAgent = "Version/\(version) Mobile/15E148 Safari/604.1"
        webView = WKWebView(frame: .zero, configuration: config)
        super.init()
        webView.navigationDelegate = self
        webView.uiDelegate = self
    }

    func present(from presenter: UIViewController) {
        page.title = "Connexion avec Discord"
        page.view.backgroundColor = .systemBackground
        webView.frame = page.view.bounds
        webView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        page.view.addSubview(webView)
        progress.translatesAutoresizingMaskIntoConstraints = false
        progress.progressTintColor = OpaleNativePlugin.accent
        page.view.addSubview(progress)
        NSLayoutConstraint.activate([
            progress.leadingAnchor.constraint(equalTo: page.view.leadingAnchor),
            progress.trailingAnchor.constraint(equalTo: page.view.trailingAnchor),
            progress.topAnchor.constraint(equalTo: page.view.safeAreaLayoutGuide.topAnchor)
        ])
        page.navigationItem.leftBarButtonItem = UIBarButtonItem(title: "Annuler", style: .plain, target: self, action: #selector(cancelTapped))
        progressWatch = webView.observe(\.estimatedProgress, options: [.new]) { [weak self] view, _ in
            DispatchQueue.main.async {
                guard let self = self else { return }
                self.progress.setProgress(Float(view.estimatedProgress), animated: true)
                self.progress.isHidden = view.estimatedProgress >= 1
            }
        }
        let nav = UINavigationController(rootViewController: page)
        nav.navigationBar.tintColor = OpaleNativePlugin.accent
        nav.presentationController?.delegate = self
        navigation = nav
        var top = presenter
        while let next = top.presentedViewController {
            top = next
        }
        top.present(nav, animated: true)
        // Une ancienne session restée dans cette fenêtre ne doit pas être reprise par erreur.
        let store = webView.configuration.websiteDataStore.httpCookieStore
        store.getAllCookies { [weak self] cookies in
            let group = DispatchGroup()
            for cookie in cookies where cookie.name == OpaleNativePlugin.sessionCookie {
                group.enter()
                store.delete(cookie) { group.leave() }
            }
            group.notify(queue: .main) {
                guard let self = self, !self.finished else { return }
                self.webView.load(URLRequest(url: self.start))
            }
        }
    }

    @objc private func cancelTapped() {
        finish(.failure(Failure(message: "Connexion annulée.", code: "CANCELED")))
    }

    func presentationControllerDidDismiss(_ presentationController: UIPresentationController) {
        finish(.failure(Failure(message: "Connexion annulée.", code: "CANCELED")))
    }

    private func isOurs(_ url: URL) -> Bool {
        return url.host?.lowercased() == host
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url, !finished else {
            decisionHandler(finished ? .cancel : .allow)
            return
        }
        let scheme = (url.scheme ?? "").lowercased()
        if scheme != "https" && scheme != "http" && scheme != "about" && scheme != "blob" && scheme != "data" {
            if scheme == "mailto" || scheme == "tel" {
                UIApplication.shared.open(url)
            }
            decisionHandler(.cancel)
            return
        }
        if isOurs(url) && url.path == "/auth/callback" {
            let items = URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems ?? []
            if let problem = items.first(where: { $0.name == "error" })?.value {
                decisionHandler(.cancel)
                if problem == "access_denied" {
                    finish(.failure(Failure(message: "Connexion annulée.", code: "CANCELED")))
                } else {
                    finish(.failure(Failure(message: "Discord a refusé la connexion. Réessaie.", code: "DISCORD_ERROR")))
                }
                return
            }
            sawCallback = true
            decisionHandler(.allow)
            return
        }
        if isOurs(url) && sawCallback && !url.path.hasPrefix("/auth/") {
            // Le serveur a ouvert la session et renvoie vers le dashboard : on garde la session, sans charger le site.
            decisionHandler(.cancel)
            var back = url.path.isEmpty ? "/" : url.path
            if let query = url.query, !query.isEmpty {
                back += "?" + query
            }
            keepSession(redirect: back, attempt: 0)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, decidePolicyFor navigationResponse: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        if let http = navigationResponse.response as? HTTPURLResponse, let url = http.url,
           isOurs(url), url.path.hasPrefix("/auth/"), http.statusCode >= 400 {
            errorPage = true
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        guard errorPage, !finished else { return }
        webView.evaluateJavaScript("document.body ? document.body.innerText : ''") { [weak self] value, _ in
            var message = "La connexion avec Discord n'a pas abouti. Réessaie."
            if let text = value as? String, let data = text.data(using: .utf8),
               let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
               let error = object["error"] as? String, !error.isEmpty {
                message = error
            }
            self?.finish(.failure(Failure(message: message, code: "LOGIN_FAILED")))
        }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        failed(error)
    }

    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) {
        failed(error)
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        if !finished {
            webView.load(URLRequest(url: start))
        }
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        // Liens « nouvelle fenêtre » des pages Discord (aide, conditions…) : ouverts dans Safari.
        if navigationAction.targetFrame == nil, let url = navigationAction.request.url {
            UIApplication.shared.open(url)
        }
        return nil
    }

    private func failed(_ error: Error) {
        let nsError = error as NSError
        // Navigation annulée par nous ou remplacée par une autre : ce n'est pas une erreur.
        if finished || nsError.code == NSURLErrorCancelled || (nsError.domain == "WebKitErrorDomain" && nsError.code == 102) {
            return
        }
        let message = nsError.domain == NSURLErrorDomain
            ? "Pas de connexion internet. Vérifie ton réseau puis réessaie."
            : "La page de connexion n'a pas pu s'ouvrir. Réessaie."
        finish(.failure(Failure(message: message, code: "NETWORK")))
    }

    private func keepSession(redirect: String, attempt: Int) {
        let store = webView.configuration.websiteDataStore.httpCookieStore
        store.getAllCookies { [weak self] cookies in
            guard let self = self, !self.finished else { return }
            let mine = cookies.filter { $0.name == OpaleNativePlugin.sessionCookie && self.matches($0.domain) }
            if let cookie = mine.max(by: { ($0.expiresDate ?? .distantPast) < ($1.expiresDate ?? .distantPast) }) {
                OpaleNativePlugin.keepSession(cookie)
                for old in mine {
                    store.delete(old)
                }
                self.finish(.success(redirect))
            } else if attempt < 12 {
                DispatchQueue.main.asyncAfter(deadline: .now() + 0.25) {
                    self.keepSession(redirect: redirect, attempt: attempt + 1)
                }
            } else {
                self.finish(.failure(Failure(message: "La connexion n'a pas pu être enregistrée. Réessaie.", code: "NO_SESSION")))
            }
        }
    }

    private func matches(_ domain: String) -> Bool {
        let clean = (domain.hasPrefix(".") ? String(domain.dropFirst()) : domain).lowercased()
        return host == clean || host.hasSuffix("." + clean)
    }

    private func finish(_ result: Result<String, Failure>) {
        guard !finished else { return }
        finished = true
        progressWatch?.invalidate()
        progressWatch = nil
        webView.stopLoading()
        webView.navigationDelegate = nil
        webView.uiDelegate = nil
        let completion = self.completion
        if let nav = navigation, nav.presentingViewController != nil, !nav.isBeingDismissed {
            nav.dismiss(animated: true) { completion(result) }
        } else {
            completion(result)
        }
        navigation = nil
    }
}

// MARK: - Boîtes de dialogue en français

/// Remplace les boîtes de dialogue anglaises par défaut (« Ok », « Cancel ») et transmet tout le reste au délégué
/// d'origine de Capacitor.
final class OpaleDialogs: NSObject, WKUIDelegate {
    private weak var original: WKUIDelegate?
    private let presenter: () -> UIViewController?

    init(original: WKUIDelegate?, presenter: @escaping () -> UIViewController?) {
        self.original = original
        self.presenter = presenter
        super.init()
    }

    override func responds(to aSelector: Selector!) -> Bool {
        if super.responds(to: aSelector) {
            return true
        }
        return original?.responds(to: aSelector) ?? false
    }

    override func forwardingTarget(for aSelector: Selector!) -> Any? {
        if let original = original, original.responds(to: aSelector) {
            return original
        }
        return super.forwardingTarget(for: aSelector)
    }

    private func top() -> UIViewController? {
        guard var top = presenter() else { return nil }
        while let next = top.presentedViewController, !next.isBeingDismissed {
            top = next
        }
        return top
    }

    /// Message interne de Capacitor : un objet JSON avec un champ « type ».
    private static func isBridgeMessage(_ text: String) -> Bool {
        guard text.hasPrefix("{"), let data = text.data(using: .utf8),
              let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
            return false
        }
        return object["type"] is String
    }

    private static func isDestructive(_ message: String) -> Bool {
        let text = message.lowercased()
        return ["supprimer", "effacer", "retirer", "annuler ce", "à zéro", "quitter", "écraser"].contains { text.contains($0) }
    }

    func webView(_ webView: WKWebView, runJavaScriptAlertPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping () -> Void) {
        guard let top = top() else {
            completionHandler()
            return
        }
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "OK", style: .default) { _ in completionHandler() })
        top.present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptConfirmPanelWithMessage message: String, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (Bool) -> Void) {
        guard let top = top() else {
            completionHandler(false)
            return
        }
        let alert = UIAlertController(title: nil, message: message, preferredStyle: .alert)
        alert.addAction(UIAlertAction(title: "Annuler", style: .cancel) { _ in completionHandler(false) })
        let confirm = UIAlertAction(title: "Confirmer", style: OpaleDialogs.isDestructive(message) ? .destructive : .default) { _ in completionHandler(true) }
        alert.addAction(confirm)
        alert.preferredAction = confirm
        top.present(alert, animated: true)
    }

    func webView(_ webView: WKWebView, runJavaScriptTextInputPanelWithPrompt prompt: String, defaultText: String?, initiatedByFrame frame: WKFrameInfo, completionHandler: @escaping (String?) -> Void) {
        // Capacitor se sert de prompt() pour parler à iOS sans rien afficher, avec un message JSON
        // (par exemple {"type":"CapacitorCookies.isEnabled"}) : ces messages repartent tels quels vers Capacitor.
        if OpaleDialogs.isBridgeMessage(prompt) {
            if let original = original {
                let handled: Void? = original.webView?(webView, runJavaScriptTextInputPanelWithPrompt: prompt, defaultText: defaultText, initiatedByFrame: frame, completionHandler: completionHandler)
                if handled != nil {
                    return
                }
            }
            completionHandler(nil)
            return
        }
        guard let top = top() else {
            completionHandler(nil)
            return
        }
        let alert = UIAlertController(title: nil, message: prompt, preferredStyle: .alert)
        alert.addTextField { field in
            field.text = defaultText
            field.clearButtonMode = .whileEditing
        }
        alert.addAction(UIAlertAction(title: "Annuler", style: .cancel) { _ in completionHandler(nil) })
        let ok = UIAlertAction(title: "OK", style: .default) { [weak alert] _ in completionHandler(alert?.textFields?.first?.text ?? "") }
        alert.addAction(ok)
        alert.preferredAction = ok
        top.present(alert, animated: true)
    }
}
