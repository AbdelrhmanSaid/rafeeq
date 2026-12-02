package me.rafeeq.twa;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.animation.ValueAnimator;
import android.content.pm.PackageInfo;
import android.os.Build;
import android.os.CancellationSignal;
import android.view.View;
import android.view.Window;
import android.view.animation.Interpolator;
import android.view.animation.PathInterpolator;
import android.webkit.WebView;
import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsAnimationControlListenerCompat;
import androidx.core.view.WindowInsetsAnimationControllerCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Hides and shows the status bar on the page's own timing: it slides with the reader's bars, at their speed and on
 * their curve, where Android's own animation fades it out more slowly. Before Android 11, or when Android won't hand
 * over the animation, the bar just hides and shows.
 */
@CapacitorPlugin(name = "StatusBarMotion")
public class StatusBarMotionPlugin extends Plugin {

    private CancellationSignal running;
    // The bar Android has handed over, while it slides.
    private WindowInsetsAnimationControllerCompat active;
    private ValueAnimator animator;

    @PluginMethod
    public void setHidden(PluginCall call) {
        boolean hidden = Boolean.TRUE.equals(call.getBoolean("hidden", false));
        long duration = call.getInt("duration", 250);
        Interpolator easing = easingOf(call.getArray("easing"));
        getActivity().runOnUiThread(() -> {
            animate(hidden, duration, easing);
            call.resolve();
        });
    }

    private void animate(boolean hidden, long duration, Interpolator easing) {
        Window window = getActivity().getWindow();
        WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());

        // A tap while the bar is still sliding turns it round from where it is.
        if (active != null && active.isReady()) {
            slide(active, hidden, duration, easing);
            return;
        }
        cancel();

        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            toggle(controller, hidden);
            return;
        }

        CancellationSignal signal = new CancellationSignal();
        running = signal;
        controller.controlWindowInsetsAnimation(
            WindowInsetsCompat.Type.statusBars(),
            duration,
            easing,
            signal,
            new WindowInsetsAnimationControlListenerCompat() {
                @Override
                public void onReady(@NonNull WindowInsetsAnimationControllerCompat bar, int types) {
                    if (running != signal) return;
                    active = bar;
                    slide(bar, hidden, duration, easing);
                }

                @Override
                public void onFinished(@NonNull WindowInsetsAnimationControllerCompat bar) {
                    release(signal);
                }

                @Override
                public void onCancelled(@Nullable WindowInsetsAnimationControllerCompat bar) {
                    // Null: Android wouldn't hand the animation over (the window has no focus, say).
                    if (bar == null && running == signal) toggle(controller, hidden);
                    release(signal);
                }
            }
        );
    }

    private void slide(WindowInsetsAnimationControllerCompat bar, boolean hidden, long duration, Interpolator easing) {
        stopAnimator();
        Insets from = bar.getCurrentInsets();
        Insets to = hidden ? bar.getHiddenStateInsets() : bar.getShownStateInsets();
        ValueAnimator slide = ValueAnimator.ofFloat(0f, 1f);
        slide.setDuration(duration);
        slide.setInterpolator(easing);
        // Fully opaque the whole way: the bar slides, it doesn't fade.
        slide.addUpdateListener((a) -> {
            if (bar.isReady()) bar.setInsetsAndAlpha(lerp(from, to, (float) a.getAnimatedValue()), 1f, a.getAnimatedFraction());
        });
        slide.addListener(
            new AnimatorListenerAdapter() {
                @Override
                public void onAnimationEnd(Animator a) {
                    animator = null;
                    if (bar.isReady()) bar.finish(!hidden);
                }
            }
        );
        animator = slide;
        slide.start();
    }

    private void release(CancellationSignal signal) {
        if (running != signal) return;
        running = null;
        active = null;
        stopAnimator();
    }

    private void stopAnimator() {
        if (animator == null) return;
        ValueAnimator stopped = animator;
        animator = null;
        stopped.removeAllListeners();
        stopped.cancel();
    }

    private void cancel() {
        stopAnimator();
        active = null;
        if (running != null) {
            CancellationSignal signal = running;
            running = null;
            signal.cancel();
        }
    }

    private static void toggle(WindowInsetsControllerCompat controller, boolean hidden) {
        if (hidden) controller.hide(WindowInsetsCompat.Type.statusBars());
        else controller.show(WindowInsetsCompat.Type.statusBars());
    }

    private static Insets lerp(Insets from, Insets to, float f) {
        return Insets.of(
            Math.round(from.left + (to.left - from.left) * f),
            Math.round(from.top + (to.top - from.top) * f),
            Math.round(from.right + (to.right - from.right) * f),
            Math.round(from.bottom + (to.bottom - from.bottom) * f)
        );
    }

    // A CSS cubic-bezier(x1, y1, x2, y2); CSS's ease-in when it's missing.
    private static Interpolator easingOf(@Nullable JSArray points) {
        try {
            if (points != null && points.length() == 4) {
                return new PathInterpolator(
                    (float) points.getDouble(0),
                    (float) points.getDouble(1),
                    (float) points.getDouble(2),
                    (float) points.getDouble(3)
                );
            }
        } catch (Exception ignored) {
            // Falls through to the default.
        }
        return new PathInterpolator(0.42f, 0f, 1f, 1f);
    }

    /**
     * Keeps the page's top inset at the status bar's height while the bar is hidden, so hiding it moves nothing. In
     * portrait the camera cutout already holds the inset; with the phone on its side the cutout is at a side, and
     * the top inset would drop to 0 and shift the page up. Only WebViews 140 and later get the insets (Capacitor's
     * SystemBars pads the window for older ones), so those are left alone.
     */
    static void keepStatusBarInset(View webView) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        PackageInfo info = WebView.getCurrentWebViewPackage();
        int major = 0;
        try {
            if (info != null && info.versionName != null) major = Integer.parseInt(info.versionName.split("\\.")[0]);
        } catch (NumberFormatException ignored) {
            // Unknown: treated as old.
        }
        if (major < 140) return;

        ViewCompat.setOnApplyWindowInsetsListener(webView, (v, insets) -> {
            int statusBar = insets.getInsetsIgnoringVisibility(WindowInsetsCompat.Type.statusBars()).top;
            int bars = WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout();
            Insets current = insets.getInsets(bars);
            if (current.top >= statusBar) return ViewCompat.onApplyWindowInsets(v, insets);
            WindowInsetsCompat kept = new WindowInsetsCompat.Builder(insets)
                .setInsets(bars, Insets.of(current.left, statusBar, current.right, current.bottom))
                .build();
            return ViewCompat.onApplyWindowInsets(v, kept);
        });
    }
}
