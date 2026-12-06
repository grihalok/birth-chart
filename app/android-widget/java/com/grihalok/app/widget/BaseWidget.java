package com.grihalok.app.widget;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.view.View;
import android.widget.RemoteViews;

import com.grihalok.app.MainActivity;
import com.grihalok.app.R;

import org.json.JSONObject;

import java.util.Date;

/** Shared by every NavGraha widget: load the data off the main thread, draw, and wake again at the next change. */
public abstract class BaseWidget extends AppWidgetProvider {
    protected abstract int layout();
    protected abstract void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place);

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        final PendingResult done = goAsync();
        final Context app = c.getApplicationContext();
        new Thread(() -> {
            try {
                JSONObject data = WidgetCore.data(app);
                JSONObject place = WidgetCore.place(app);
                WidgetCore.Now n = data == null ? null : new WidgetCore.Now(data, new Date());
                for (int id : ids) m.updateAppWidget(id, draw(app, n, place));
                schedule(app, n == null ? System.currentTimeMillis() + 30 * 60_000L : n.nextChange() + 5_000L);
            } catch (Exception ignored) {
            } finally {
                done.finish();
            }
        }).start();
    }

    private RemoteViews draw(Context c, WidgetCore.Now n, JSONObject place) {
        RemoteViews v = new RemoteViews(c.getPackageName(), layout());
        Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(c, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        WidgetCore.lang = WidgetCore.lang(c);
        v.setTextViewText(R.id.w_wait, WidgetCore.L("Connecting to the Panchang…"));
        if (n == null) {
            v.setViewVisibility(R.id.w_body, View.GONE);
            v.setViewVisibility(R.id.w_wait, View.VISIBLE);
        } else {
            v.setViewVisibility(R.id.w_body, View.VISIBLE);
            v.setViewVisibility(R.id.w_wait, View.GONE);
            bind(c, v, n, place);
        }
        applyStyle(c, v);
        return v;
    }

    // ---------------------------------------------------------------- background: card (default) or transparent
    // Chosen in the app (More > Widget background), saved through Capacitor Preferences as "widget-style":
    // "card", "clear-light" (light text, for dark wallpapers) or "clear-dark" (dark text, for light wallpapers).
    private static final int[] TITLE = { R.id.w_tithi, R.id.w_hora, R.id.w_first, R.id.w_num };
    private static final int[] LABEL = { R.id.w_head };
    private static final int[] MUTED = { R.id.w_paksha, R.id.w_month, R.id.w_hora_sub, R.id.w_chog_sub, R.id.w_unit, R.id.w_sub,
            R.id.w_k_sunrise, R.id.w_k_sunset, R.id.w_k_moonrise, R.id.w_k_moonset, R.id.w_k_hora, R.id.w_k_chog, R.id.w_wait,
            R.id.w_pp_until, R.id.w_k_sub, R.id.w_pp_sub_until };
    private static final int[] TEXT = { R.id.w_nak, R.id.w_yoga, R.id.w_rise, R.id.w_set, R.id.w_sunrise, R.id.w_sunset,
            R.id.w_moonrise, R.id.w_moonset, R.id.w_l1, R.id.w_l2, R.id.w_l3, R.id.w_name, R.id.w_abhijit, R.id.w_rahu, R.id.w_pp_sub };
    private static final int[] RULES = { R.id.w_rule, R.id.w_rule2 };

    static String style(Context c) {
        String s = c.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE).getString("widget-style", "card");
        return s == null ? "card" : s;
    }

    private void applyStyle(Context c, RemoteViews v) {
        String s = style(c);
        if (!s.startsWith("clear")) return;
        v.setInt(R.id.w_root, "setBackgroundColor", Color.TRANSPARENT);
        boolean light = s.equals("clear-light");     // light text: the dark-mode colours; dark text: the light-mode colours
        paint(v, TITLE, light ? 0xFFF3EBDD : 0xFF2E3A56);
        paint(v, LABEL, light ? 0xFFE3BC6E : 0xFF7A5A20);
        paint(v, MUTED, light ? 0xFFD5D9E3 : 0xFF4A443B);
        paint(v, TEXT, light ? 0xFFFFFFFF : 0xFF2F2B26);
        for (int r : RULES) v.setInt(r, "setBackgroundColor", light ? 0x40FFFFFF : 0x332E3A56);
    }
    private static void paint(RemoteViews v, int[] ids, int colour) { for (int id : ids) v.setTextColor(id, colour); }

    private void schedule(Context c, long when) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, getClass()));
        if (ids.length == 0) return;
        Intent i = new Intent(c, getClass()).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
        PendingIntent pi = PendingIntent.getBroadcast(c, getClass().getName().hashCode(), i,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.set(AlarmManager.RTC, when, pi);    // inexact is fine: a minute or two late at most
    }

    @Override
    public void onDisabled(Context c) {
        Intent i = new Intent(c, getClass()).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE);
        PendingIntent pi = PendingIntent.getBroadcast(c, getClass().getName().hashCode(), i,
                PendingIntent.FLAG_NO_CREATE | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (pi != null && am != null) am.cancel(pi);
    }

    // ---------------------------------------------------------------- small helpers for the widgets
    static String shortPlace(JSONObject p) {
        String s = p.optString("label", "");
        int k = s.indexOf(',');
        return k > 0 ? s.substring(0, k) : s;
    }
    static String lastWord(String s) {
        int k = s.lastIndexOf(' ');
        return k >= 0 ? s.substring(k + 1) : s;
    }
    static String firstWord(String s) {
        int k = s.indexOf(' ');
        return k >= 0 ? s.substring(0, k) : "";
    }
    static int qualityColour(Context c, String q) {
        String s = style(c);
        if (s.equals("clear-light")) return "good".equals(q) ? 0xFF9BE0B3 : "bad".equals(q) ? 0xFFFFB3A3 : 0xFFF3EBDD;
        if (s.equals("clear-dark")) return "good".equals(q) ? 0xFF2E6B47 : "bad".equals(q) ? 0xFF9A3A2C : 0xFF2E3A56;
        if ("good".equals(q)) return c.getColor(R.color.w_good);
        if ("bad".equals(q)) return c.getColor(R.color.w_bad);
        return c.getColor(R.color.w_title);
    }

    /** A fixed label in the layout, in the chosen language (only for ids the widget's own layout has). */
    protected static void label(RemoteViews v, int id, String en) { v.setTextViewText(id, WidgetCore.L(en)); }
}
