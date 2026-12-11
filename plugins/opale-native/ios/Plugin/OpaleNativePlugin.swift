import AuthenticationServices
import Capacitor
import CryptoKit
import Foundation
import Security
import UIKit
import WebKit

/// Plugin natif de l'appli Opale (Capacitor 7).
/// - request : requêtes vers le serveur d'Opale avec le réseau d'iOS. Les cookies (session « opale ») sont gardés
///   dans HTTPCookieStorage.shared, envoyés et renouvelés automatiquement. Le corps de la réponse revient en base64,
///   tel que le serveur l'a envoyé.
/// - signIn : ouvre la page de connexion d'Opale (/auth/login?app=ios) dans la fenêtre de connexion sécurisée d'iOS.
///   Le serveur renvoie un code à usage unique (opale://connexion?code=…), échangé contre le cookie « opale » avec le
///   secret de l'appli (PKCE, POST /auth/app).
/// - signOut, hasSession : effacer ou vérifier la session enregistrée sur l'appareil.
/// La session est aussi gardée dans le trousseau d'iOS (SessionVault) : iOS n'écrit pas toujours les cookies sur le disque
/// avant que l'appli soit fermée ou mise en veille, ce qui déconnectait à la réouverture. Au lancement, le cookie est remis
/// depuis le trousseau s'il manque.
/// Les boîtes de dialogue du dashboard (alert, confirm, prompt) s'affichent en français.
@objc(OpaleNativePlugin)
public class OpaleNativePlugin: CAPPlugin, CAPBridgedPlugin, ASWebAuthenticationPresentationContextProviding {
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
    private var auth: ASWebAuthenticationSession?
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
        SessionVault.restore()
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
            SessionVault.sync()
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
        guard let raw = call.getString("url"), let start = URL(string: raw), start.scheme == "https",
              let host = start.host?.lowercased(), OpaleNativePlugin.servers.contains(host), start.path.hasPrefix("/auth/login"),
              var parts = URLComponents(url: start, resolvingAgainstBaseURL: false) else {
            call.reject("Adresse de connexion invalide.", "INVALID_URL")
            return
        }
        // Secret de l'appli (PKCE) : le serveur ne rend la session qu'à celle qui connaît le secret de ce défi.
        let verifier = SymmetricKey(size: .bits256).withUnsafeBytes { Data($0) }.base64URL
        let challenge = Data(SHA256.hash(data: Data(verifier.utf8))).base64URL
        parts.queryItems = (parts.queryItems ?? []).filter { $0.name != "app" && $0.name != "defi" }
            + [URLQueryItem(name: "app", value: "ios"), URLQueryItem(name: "defi", value: challenge)]
        guard let url = parts.url else {
            call.reject("Adresse de connexion invalide.", "INVALID_URL")
            return
        }
        DispatchQueue.main.async {
            if self.auth != nil {
                call.reject("Une connexion est déjà en cours.", "BUSY")
                return
            }
            // La page de connexion d'Opale s'ouvre dans la fenêtre sécurisée d'iOS (comme Safari) : les clés d'accès
            // et l'authentification multi-facteurs de Discord y fonctionnent, et la session Discord de Safari est reprise.
            let auth = ASWebAuthenticationSession(url: url, callbackURLScheme: "opale") { [weak self] callback, error in
                DispatchQueue.main.async {
                    guard let self = self else { return }
                    self.auth = nil
                    if let error = error {
                        if (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin {
                            call.reject("Connexion annulée.", "CANCELED")
                        } else {
                            call.reject("La page de connexion n'a pas pu s'ouvrir. Réessaie.", "LOGIN_FAILED")
                        }
                        return
                    }
                    let items = callback.flatMap { URLComponents(url: $0, resolvingAgainstBaseURL: false)?.queryItems } ?? []
                    if items.contains(where: { $0.name == "erreur" }) {
                        call.reject("Connexion annulée.", "CANCELED")
                        return
                    }
                    guard let code = items.first(where: { $0.name == "code" })?.value, !code.isEmpty else {
                        call.reject("La connexion avec Discord n'a pas abouti. Réessaie.", "LOGIN_FAILED")
                        return
                    }
                    self.exchange(code: code, verifier: verifier, host: host, call: call)
                }
            }
            auth.presentationContextProvider = self
            auth.prefersEphemeralWebBrowserSession = false
            self.auth = auth
            if !auth.start() {
                self.auth = nil
                call.reject("La page de connexion n'a pas pu s'ouvrir. Réessaie.", "LOGIN_FAILED")
            }
        }
    }

    /// Échange le code à usage unique contre la session : le serveur pose le cookie « opale » dans HTTPCookieStorage.shared.
    private func exchange(code: String, verifier: String, host: String, call: CAPPluginCall) {
        guard let url = URL(string: "https://\(host)/auth/app") else {
            call.reject("Adresse de connexion invalide.", "INVALID_URL")
            return
        }
        var req = URLRequest(url: url)
        req.httpMethod = "POST"
        req.timeoutInterval = 30
        req.setValue("application/json", forHTTPHeaderField: "Content-Type")
        req.httpBody = try? JSONSerialization.data(withJSONObject: ["code": code, "verifier": verifier])
        session.dataTask(with: req) { data, response, error in
            if error != nil {
                call.reject("Pas de connexion internet. Vérifie ton réseau puis réessaie.", "NETWORK")
                return
            }
            SessionVault.sync()
            let object = data.flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any]
            guard let http = response as? HTTPURLResponse, http.statusCode == 200 else {
                call.reject((object?["error"] as? String) ?? "La connexion n'a pas pu être enregistrée. Réessaie.", "LOGIN_FAILED")
                return
            }
            let redirect = (object?["redirect"] as? String) ?? "/"
            call.resolve(["redirect": redirect.hasPrefix("/") ? redirect : "/"])
        }.resume()
    }

    public func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
        if let window = bridge?.viewController?.view.window {
            return window
        }
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        return scenes.flatMap { $0.windows }.first { $0.isKeyWindow } ?? ASPresentationAnchor()
    }

    @objc func signOut(_ call: CAPPluginCall) {
        SessionVault.clear()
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
        SessionVault.restore()
        let now = Date()
        let found = (HTTPCookieStorage.shared.cookies ?? []).contains { cookie in
            cookie.name == OpaleNativePlugin.sessionCookie && (cookie.expiresDate.map { $0 > now } ?? true)
        }
        call.resolve(["value": found])
    }

    static let accent = UIColor(red: 63 / 255, green: 107 / 255, blue: 87 / 255, alpha: 1)
}

// MARK: - Session gardée dans le trousseau

/// Copie du cookie « opale » dans le trousseau d'iOS (seulement sur cet appareil, lisible après le premier déverrouillage).
/// sync() suit chaque réponse du serveur : session posée ou renouvelée → copiée ; session retirée par le serveur → effacée.
enum SessionVault {
    private static let service = "com.elaahiara.opale.session"
    private static let account = "opale"
    private static let lock = NSLock()

    private static func current() -> HTTPCookie? {
        let now = Date()
        return (HTTPCookieStorage.shared.cookies ?? []).first { c in
            c.name == OpaleNativePlugin.sessionCookie && OpaleNativePlugin.servers.contains(c.domain.lowercased().trimmingCharacters(in: CharacterSet(charactersIn: ".")))
                && (c.expiresDate.map { $0 > now } ?? true)
        }
    }

    private static var query: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service, kSecAttrAccount as String: account]
    }

    /// Enregistre la session actuelle, ou l'efface si le serveur l'a retirée.
    static func sync() {
        lock.lock(); defer { lock.unlock() }
        guard let c = current(), let expires = c.expiresDate else { clearLocked(); return }
        let saved: [String: Any] = ["name": c.name, "value": c.value, "domain": c.domain, "path": c.path,
                                    "secure": c.isSecure, "expires": expires.timeIntervalSince1970]
        guard let data = try? JSONSerialization.data(withJSONObject: saved) else { return }
        if read() == data { return }
        SecItemDelete(query as CFDictionary)
        var add = query
        add[kSecValueData as String] = data
        add[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
        SecItemAdd(add as CFDictionary, nil)
    }

    /// Remet la session dans le stockage des cookies si iOS l'a perdue.
    static func restore() {
        lock.lock(); defer { lock.unlock() }
        guard current() == nil, let data = read(),
              let saved = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let name = saved["name"] as? String, let value = saved["value"] as? String,
              let domain = saved["domain"] as? String, let path = saved["path"] as? String,
              let expires = saved["expires"] as? Double else { return }
        let date = Date(timeIntervalSince1970: expires)
        guard date > Date() else { clearLocked(); return }
        var props: [HTTPCookiePropertyKey: Any] = [.name: name, .value: value, .domain: domain, .path: path, .expires: date]
        if saved["secure"] as? Bool == true { props[.secure] = "TRUE" }
        if let cookie = HTTPCookie(properties: props) { HTTPCookieStorage.shared.setCookie(cookie) }
    }

    static func clear() {
        lock.lock(); defer { lock.unlock() }
        clearLocked()
    }

    private static func clearLocked() { SecItemDelete(query as CFDictionary) }

    private static func read() -> Data? {
        var q = query
        q[kSecReturnData as String] = true
        q[kSecMatchLimit as String] = kSecMatchLimitOne
        var out: CFTypeRef?
        return SecItemCopyMatching(q as CFDictionary, &out) == errSecSuccess ? out as? Data : nil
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

extension Data {
    /// Base64 pour les adresses (RFC 4648 §5), sans « = » à la fin.
    var base64URL: String {
        return base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
    }
}
