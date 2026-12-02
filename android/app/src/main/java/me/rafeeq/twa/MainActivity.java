package me.rafeeq.twa;

import android.net.Uri;
import android.os.Bundle;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.BridgeWebViewClient;
import java.io.IOException;
import java.io.InputStream;
import java.util.Collections;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WindowColorsPlugin.class);
        registerPlugin(GalleryPlugin.class);
        registerPlugin(StatusBarMotionPlugin.class);
        super.onCreate(savedInstanceState);
        bridge.setWebViewClient(new PackagedFontsWebViewClient(bridge));
        StatusBarMotionPlugin.keepStatusBarInset(bridge.getWebView());
    }

    /**
     * Live update bundles leave out the Mushaf page fonts (about 50 MB), so /fonts/mushaf/* is always served
     * from the copy packed in the APK, whichever bundle is running. The fonts change only with a store release.
     */
    private static class PackagedFontsWebViewClient extends BridgeWebViewClient {

        private static final String FONTS_PATH = "/fonts/mushaf/";
        private static final String ASSETS_ROOT = "public";

        private final Bridge bridge;

        PackagedFontsWebViewClient(Bridge bridge) {
            super(bridge);
            this.bridge = bridge;
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri url = request.getUrl();
            String path = url.getPath();
            boolean isFont =
                bridge.getHost().equals(url.getHost()) &&
                path != null &&
                path.startsWith(FONTS_PATH) &&
                !path.contains("..") &&
                "GET".equals(request.getMethod());
            if (isFont) {
                try {
                    InputStream stream = view.getContext().getAssets().open(ASSETS_ROOT + path);
                    return new WebResourceResponse(
                        "font/woff2",
                        null,
                        200,
                        "OK",
                        Collections.singletonMap("Cache-Control", "no-cache"),
                        stream
                    );
                } catch (IOException ignored) {
                    // Not packed: fall through to the bundle, which answers with a 404.
                }
            }
            return super.shouldInterceptRequest(view, request);
        }
    }
}
