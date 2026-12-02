package me.rafeeq.twa;

import android.graphics.Color;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.LayerDrawable;
import android.view.Gravity;
import android.view.View;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * WebViews before 140 can't draw under the system bars, so Capacitor pads them and the window shows through
 * the bar strips. This paints those strips in the page's own colours: its top colour behind the status bar,
 * its background behind the navigation bar. Newer WebViews cover the whole window and hide it.
 */
@CapacitorPlugin(name = "WindowColors")
public class WindowColorsPlugin extends Plugin {

    @PluginMethod
    public void set(PluginCall call) {
        int top;
        int bottom;
        try {
            top = Color.parseColor(call.getString("top"));
            bottom = Color.parseColor(call.getString("bottom"));
        } catch (IllegalArgumentException | NullPointerException e) {
            call.reject("Colours must be #rrggbb");
            return;
        }
        getActivity().runOnUiThread(() -> {
            View decor = getActivity().getWindow().getDecorView();
            WindowInsetsCompat insets = ViewCompat.getRootWindowInsets(decor);
            int statusBar = insets == null
                ? 0
                : insets.getInsets(WindowInsetsCompat.Type.statusBars() | WindowInsetsCompat.Type.displayCutout()).top;
            LayerDrawable background = new LayerDrawable(new Drawable[] { new ColorDrawable(bottom), new ColorDrawable(top) });
            background.setLayerGravity(1, Gravity.TOP | Gravity.FILL_HORIZONTAL);
            background.setLayerHeight(1, statusBar);
            getActivity().getWindow().setBackgroundDrawable(background);
            call.resolve();
        });
    }
}
