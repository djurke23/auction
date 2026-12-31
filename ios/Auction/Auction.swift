import SwiftUI
import WebKit
import UserNotifications

@MainActor
final class PushDelegate: NSObject, UIApplicationDelegate {
    static weak var game: WKWebView?

    func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken token: Data) {
        let value = token.map { String(format: "%02x", $0) }.joined()
        Self.reply(value)
    }
    func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
        Self.reply("")
    }
    static func reply(_ value: String) {
        guard let game, game.url?.host == Browser.Controller.site.host else { return }
        game.callAsyncJavaScript("window.dispatchEvent(new CustomEvent('auction-token',{detail:token}))", arguments: ["token": value], in: nil, in: .page)
    }
}

@main
struct SilentAuction: App {
    @UIApplicationDelegateAdaptor(PushDelegate.self) var pushDelegate
    var body: some Scene {
        WindowGroup {
            Browser().background(Color.black.ignoresSafeArea()).preferredColorScheme(.dark)
        }
    }
}

struct Browser: UIViewRepresentable {
    func makeCoordinator() -> Controller { Controller() }

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.userContentController.add(context.coordinator, name: "shareClip")
        config.userContentController.add(context.coordinator, name: "impact")
        #if AUCTION_PUSH
        config.userContentController.add(context.coordinator, name: "invitePush")
        #endif
        let web = WKWebView(frame: .zero, configuration: config)
        PushDelegate.game = web
        web.navigationDelegate = context.coordinator
        web.isOpaque = false
        web.backgroundColor = .black
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.load(URLRequest(url: Controller.site, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 12))
        return web
    }
    func updateUIView(_ web: WKWebView, context: Context) {}

    final class Controller: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
        static let site = URL(string: "https://silent-auction.longether512.chatgpt.site/")!
        func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
            webView.reload()
        }
        func webView(_ web: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
            guard (error as NSError).code != NSURLErrorCancelled,
                  let local = Bundle.main.url(forResource: "Silent-Auction", withExtension: "html") else { return }
            web.loadFileURL(local, allowingReadAccessTo: local)
        }
        func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
            let url = action.request.url
            let allowed = url?.isFileURL == true || (url?.host == Self.site.host && url?.scheme == "https")
            if url?.host == "localhost" { webView.load(URLRequest(url: Self.site)) }
            decisionHandler(allowed ? .allow : .cancel)
        }
        func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
            guard message.frameInfo.isMainFrame,
                  let origin = message.frameInfo.request.url, origin.host == Self.site.host || origin.isFileURL,
                  let value = message.body as? String, value.count < 30000000,
                  message.name == "shareClip" || message.name == "impact" || message.name == "invitePush" else { return }
            if message.name == "impact" {
                switch value {
                case "bid": UIImpactFeedbackGenerator(style: .light).impactOccurred()
                case "slam": UIImpactFeedbackGenerator(style: .heavy).impactOccurred()
                case "win": UINotificationFeedbackGenerator().notificationOccurred(.success)
                case "loss": UINotificationFeedbackGenerator().notificationOccurred(.error)
                default: break
                }
                return
            }
            if message.name == "invitePush" {
                guard !origin.isFileURL else { return }
                if value == "off" { UIApplication.shared.unregisterForRemoteNotifications(); return }
                Task { @MainActor in
                    if (try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])) == true {
                        UIApplication.shared.registerForRemoteNotifications()
                    } else { PushDelegate.reply("") }
                }
                return
            }
            guard let data = Data(base64Encoded: value),
                  let root = message.webView?.window?.rootViewController else { return }
            let path = FileManager.default.temporaryDirectory.appendingPathComponent("Silent-Auction-\(UUID().uuidString).mp4")
            do { try data.write(to: path, options: .atomic) } catch { return }
            let sheet = UIActivityViewController(activityItems: [path], applicationActivities: nil)
            sheet.completionWithItemsHandler = { _,_,_,_ in try? FileManager.default.removeItem(at: path) }
            root.present(sheet, animated: true)
        }
    }
}
