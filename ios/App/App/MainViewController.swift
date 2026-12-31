import Capacitor
import UIKit

class MainViewController: CAPBridgeViewController {
    private var urlObservation: NSKeyValueObservation?

    override func router() -> Router {
        PackagedFontsRouter()
    }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(GalleryPlugin())
        // In the Quran reader a swipe from the edge turns the page.
        urlObservation = webView?.observe(\.url, options: [.initial, .new]) { webView, _ in
            webView.allowsBackForwardNavigationGestures = webView.url?.path.hasPrefix("/quran") != true
        }
    }
}

/// Live updates leave out the Mushaf fonts (about 50 MB), so /fonts/mushaf/* is always served from the app.
struct PackagedFontsRouter: Router {
    private var bundleRouter = CapacitorRouter()

    var basePath: String {
        get { bundleRouter.basePath }
        set { bundleRouter.basePath = newValue }
    }

    func route(for path: String) -> String {
        guard path.hasPrefix("/fonts/mushaf/") else { return bundleRouter.route(for: path) }
        return Bundle.main.bundlePath + "/public" + path
    }
}
