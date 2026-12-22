package com.grihalok.app.widget;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Bitmap;

import org.json.JSONObject;

import java.io.File;
import java.io.FileOutputStream;
import java.util.Date;

/**
 * Real photographs of every widget, drawn by the same code the home screen shows (22 Dec 2026), for Arcchit's approval
 * before a build goes to phones. Only adb can start it (it needs the DUMP permission, which only the shell holds):
 *   adb shell am broadcast -n com.grihalok.app/.widget.WidgetShots
 * It sets the public Sample chart (1 Jan 2000, 12:00, New Delhi) and New Delhi, then saves each widget, light and dark,
 * at a roomy size (as on a Samsung) and a short one (as on an Oppo), to Android/data/com.grihalok.app/files/shots.
 */
public class WidgetShots extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        final PendingResult done = goAsync();
        final Context app = c.getApplicationContext();
        new Thread(() -> {
            try { run(app); } catch (Exception e) { android.util.Log.e("WidgetShots", "failed", e); } finally { done.finish(); }
        }).start();
    }

    private static void run(Context app) throws Exception {
        app.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE).edit()
                .putString("widget-place", new JSONObject().put("label", "New Delhi, Delhi, India").put("lat", 28.6139)
                        .put("lon", 77.209).put("timezone", "Asia/Kolkata").toString())
                .putString("widget-me", new JSONObject().put("me", "2000-01-01|12:00|Asia/Kolkata|28.6139|77.209")
                        .put("name", "Sample").toString())
                .putString("widget-lang", "en").putString("widget-style", "card").commit();
        JSONObject data = WidgetCore.data(app), place = WidgetCore.place(app);
        if (data == null) throw new IllegalStateException("no data from the engine");
        File dir = new File(app.getExternalFilesDir(null), "shots");
        dir.mkdirs();
        for (File f : dir.listFiles() == null ? new File[0] : dir.listFiles()) f.delete();
        for (int night : new int[]{ Configuration.UI_MODE_NIGHT_YES, Configuration.UI_MODE_NIGHT_NO }) {
            Configuration cf = new Configuration(app.getResources().getConfiguration());
            cf.uiMode = (cf.uiMode & ~Configuration.UI_MODE_NIGHT_MASK) | night;
            Context tc = app.createConfigurationContext(cf);
            String theme = night == Configuration.UI_MODE_NIGHT_YES ? "dark" : "light";
            for (Class<?> k : WidgetCore.PROVIDERS) {
                String name = k.getSimpleName();
                boolean wide = name.contains("Medium");
                float[][] sizes = wide ? new float[][]{ { 360, 180 }, { 340, 148 } } : new float[][]{ { 175, 180 }, { 160, 148 } };
                String[] tag = { "roomy", "short" };
                for (int s = 0; s < sizes.length; s++) {
                    BaseWidget w = (BaseWidget) k.getDeclaredConstructor().newInstance();
                    WidgetCore.Now n = new WidgetCore.Now(data, new Date());
                    Bitmap b = w.shot(tc, n, place, sizes[s][0], sizes[s][1]);
                    if (b == null) continue;
                    try (FileOutputStream o = new FileOutputStream(new File(dir, theme + "-" + tag[s] + "-" + name + ".png"))) {
                        b.compress(Bitmap.CompressFormat.PNG, 100, o);
                    }
                }
            }
        }
        new File(dir, "done").createNewFile();
    }
}
