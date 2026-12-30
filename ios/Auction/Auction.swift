import SwiftUI
import WebKit

@main
struct SilentAuction: App {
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
        let web = WKWebView(frame: .zero, configuration: config)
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
                  let data = Data(base64Encoded: value),
                  let root = message.webView?.window?.rootViewController else { return }
            let path = FileManager.default.temporaryDirectory.appendingPathComponent("Silent-Auction-\(UUID().uuidString).mp4")
            do { try data.write(to: path, options: .atomic) } catch { return }
            let sheet = UIActivityViewController(activityItems: [path], applicationActivities: nil)
            sheet.completionWithItemsHandler = { _,_,_,_ in try? FileManager.default.removeItem(at: path) }
            root.present(sheet, animated: true)
        }
    }
}
