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
    /** Taps set while drawing (view id, what it opens), so the EB Garamond picture can carry them as tap zones. */
    private static final ThreadLocal<java.util.List<Object[]>> CLICKS = ThreadLocal.withInitial(java.util.ArrayList::new);
    /** setOnClickPendingIntent, remembered for the picture's tap zones. */
    protected static void click(RemoteViews v, int id, PendingIntent pi) {
        v.setOnClickPendingIntent(id, pi);
        if (id != R.id.w_root) CLICKS.get().add(new Object[]{ id, pi });
    }

    /** The widget's width in dp as the launcher reports it (portrait); 0 when unknown. Set before each bind. */
    protected int widthDp = 0;

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, android.os.Bundle o) {
        onUpdate(c, m, new int[]{ id });      // resized: fit the text again
    }

    /** The widget shows a countdown or the clock's hands: as a picture it redraws each minute. */
    protected boolean ticks() { return refreshMinutes() > 0 && refreshMinutes() <= 5; }

    /** Widgets with a time-left bar redraw this often (the countdown text itself ticks live). 0 = only at the next change. */
    protected int refreshMinutes() { return 0; }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        final PendingResult done = goAsync();
        final Context app = c.getApplicationContext();
        new Thread(() -> {
            try {
                JSONObject data = WidgetCore.data(app);
                JSONObject place = WidgetCore.place(app);
                WidgetCore.Now n = data == null ? null : new WidgetCore.Now(data, new Date());
                boolean pictured = false;
                for (int id : ids) {
                    android.os.Bundle o = m.getAppWidgetOptions(id);
                    widthDp = o == null ? 0 : o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
                    float[] size = sizeDp(app, o);
                    heightDp = (int) size[1];
                    // Android 11 and earlier: the phone draws the widget; a short one gets the compact version
                    compact = size[1] > 0 && compactBelowDp() > 0 && size[1] < compactBelowDp() && compactLayout() != 0;
                    CLICKS.get().clear();
                    RemoteViews plain = draw(app, n, place);
                    RemoteViews shown = plain;
                    if (android.os.Build.VERSION.SDK_INT >= 31 && size[0] > 0 && size[1] > 0) {
                        RemoteViews art = fitted(app, n, place, size[0], size[1]);
                        if (art != null) { shown = art; pictured = true; }
                    }
                    m.updateAppWidget(id, shown);
                }
                long next = n == null ? System.currentTimeMillis() + 30 * 60_000L : n.nextChange() + 5_000L;
                // pictures do not tick: widgets with a countdown or the clock's hands redraw each minute
                int every = pictured && ticks() ? 1 : refreshMinutes();
                if (n != null && every > 0) next = Math.min(next, System.currentTimeMillis() + every * 60_000L);
                schedule(app, next);
            } catch (Exception ignored) {
            } finally {
                done.finish();
            }
        }).start();
    }

    /** The widget's height in dp as drawn now (portrait); 0 when unknown. Set before each bind (compact versions). */
    protected int heightDp = 0;

    /** The widget's size in dp as the home screen shows it now: exact sizes on Android 12+, else min width x max height. */
    static float[] sizeDp(Context c, android.os.Bundle o) {
        if (o == null) return new float[]{ 0, 0 };
        boolean land = c.getResources().getConfiguration().orientation == android.content.res.Configuration.ORIENTATION_LANDSCAPE;
        if (android.os.Build.VERSION.SDK_INT >= 31) {
            java.util.ArrayList<android.util.SizeF> all = o.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES);
            if (all != null && !all.isEmpty()) {
                android.util.SizeF pick = all.get(0);
                for (android.util.SizeF s : all)
                    if (land ? s.getWidth() > pick.getWidth() : s.getWidth() < pick.getWidth()) pick = s;
                return new float[]{ pick.getWidth(), pick.getHeight() };
            }
        }
        int w = o.getInt(land ? AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH : AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
        int h = o.getInt(land ? AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT : AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
        return new float[]{ w, h };
    }

    /** The compact version's layout, for short widgets (labels and values on one line); 0 when the widget has none. */
    protected int compactLayout() { return 0; }
    /** Below this height (dp) the phone-drawn widget (Android 11 and earlier) uses the compact version. */
    protected int compactBelowDp() { return 0; }
    /** The last picture drawn (for the real-widget photographs, WidgetShots). */
    android.graphics.Bitmap lastArt;

    /** The widget's picture at w x h dp, as the home screen would show it (WidgetShots). */
    android.graphics.Bitmap shot(Context c, WidgetCore.Now n, JSONObject place, float w, float h) {
        widthDp = Math.round(w); heightDp = Math.round(h); lastArt = null;
        return fitted(c, n, place, w, h) == null ? null : lastArt;
    }

    /** Set while drawing: the compact version is being drawn. */
    protected boolean compact = false;

    /** The picture that fits (22 Dec 2026): the full version; if any text would be cut off, the compact version;
     *  if still cut off, the text a step smaller, until everything fits. */
    private RemoteViews fitted(Context c, WidgetCore.Now n, JSONObject place, float wDp, float hDp) {
        compact = false;
        RemoteViews best = null;
        float[] steps = { 1f, 0.92f, 0.85f, 0.78f };
        // a short widget goes straight to its compact version; a roomy one never does (22 Dec 2026)
        boolean shortOne = compactLayout() != 0 && compactBelowDp() > 0 && hDp > 0 && hDp < compactBelowDp();
        for (int pass = shortOne ? 1 : 0; pass < (compactBelowDp() > 0 ? (shortOne ? 2 : 1) : 2); pass++) {
            if (pass == 1) {
                if (compactLayout() == 0) break;
                compact = true;
            }
            for (float k : steps) {
                CLICKS.get().clear();
                RemoteViews plain = draw(c, n, place);
                RemoteViews art = picture(c, plain, wDp, hDp, k);
                if (art == null) return best;
                best = art;
                if (!WidgetArt.clipped) return art;
                if (pass == 0 && compactLayout() != 0 && compactBelowDp() == 0 && k == 1f) break;   // try the compact version before shrinking
            }
        }
        return best;
    }

    /** The widget as an EB Garamond picture with invisible tap zones over its arrows and tiles (Android 12+, 22 Dec 2026). */
    private RemoteViews picture(Context c, RemoteViews plain, float wDp, float hDp, float textScale) {
        java.util.List<Object[]> taps = new java.util.ArrayList<>(CLICKS.get());
        int[] ids = new int[taps.size()];
        for (int i = 0; i < ids.length; i++) ids[i] = (int) taps.get(i)[0];
        android.graphics.RectF[] at = new android.graphics.RectF[ids.length];
        android.graphics.Bitmap b = WidgetArt.render(c, plain, Math.round(wDp), Math.round(hDp), ids, at, textScale);
        if (b == null) return null;
        lastArt = b;
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_art_host);
        v.setImageViewBitmap(R.id.w_art, b);
        Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        v.setOnClickPendingIntent(R.id.w_root, PendingIntent.getActivity(c, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        int[] zones = { R.id.w_z0, R.id.w_z1, R.id.w_z2, R.id.w_z3, R.id.w_z4, R.id.w_z5,
                R.id.w_z6, R.id.w_z7, R.id.w_z8, R.id.w_z9, R.id.w_z10, R.id.w_z11 };
        for (int i = 0, z = 0; i < ids.length && z < zones.length; i++) {
            android.graphics.RectF r = at[i];
            if (r == null || r.width() <= 0 || r.height() <= 0) continue;
            int zone = zones[z++];
            v.setViewLayoutMargin(zone, RemoteViews.MARGIN_LEFT, r.left, android.util.TypedValue.COMPLEX_UNIT_DIP);
            v.setViewLayoutMargin(zone, RemoteViews.MARGIN_TOP, r.top, android.util.TypedValue.COMPLEX_UNIT_DIP);
            v.setViewLayoutWidth(zone, r.width(), android.util.TypedValue.COMPLEX_UNIT_DIP);
            v.setViewLayoutHeight(zone, r.height(), android.util.TypedValue.COMPLEX_UNIT_DIP);
            v.setViewVisibility(zone, View.VISIBLE);
            v.setOnClickPendingIntent(zone, (PendingIntent) taps.get(i)[1]);
        }
        return v;
    }

    private RemoteViews draw(Context c, WidgetCore.Now n, JSONObject place) {
        RemoteViews v = new RemoteViews(c.getPackageName(), compact && compactLayout() != 0 ? compactLayout() : layout());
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
    private static final int[] LABEL = { R.id.w_head, R.id.w_place, R.id.w_hora_left };
    private static final int[] MUTED = { R.id.w_paksha, R.id.w_month, R.id.w_hora_sub, R.id.w_chog_sub, R.id.w_unit, R.id.w_sub,
            R.id.w_k_sunrise, R.id.w_k_sunset, R.id.w_k_moonrise, R.id.w_k_moonset, R.id.w_k_hora, R.id.w_k_chog, R.id.w_wait,
            R.id.w_pp_until, R.id.w_k_sub, R.id.w_pp_sub_until, R.id.w_k_best, R.id.w_yd_none,
            R.id.w_m_tend, R.id.w_m_nend, R.id.w_k_pp, R.id.w_k_now };
    private static final int[] TEXT = { R.id.w_nak, R.id.w_yoga, R.id.w_rise, R.id.w_set, R.id.w_sunrise, R.id.w_sunset,
            R.id.w_moonrise, R.id.w_moonset, R.id.w_l1, R.id.w_l2, R.id.w_l3, R.id.w_name, R.id.w_abhijit, R.id.w_rahu, R.id.w_pp_sub,
            R.id.w_hora_next, R.id.w_chog_next, R.id.w_hora_subh };

    static String style(Context c) {
        String s = c.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE).getString("widget-style", "card");
        return s == null ? "card" : s;
    }

    private void applyStyle(Context c, RemoteViews v) {
        String s = style(c);
        if (!s.startsWith("clear")) return;
        v.setInt(R.id.w_root, "setBackgroundColor", Color.TRANSPARENT);
        boolean light = s.equals("clear-light");     // light text: the dark-mode colours; dark text: the light-mode colours
        paint(v, TITLE, light ? 0xFFFFF8EC : 0xFF2E3A56);
        paint(v, LABEL, light ? 0xFFEDC26C : 0xFF7A5A20);
        paint(v, MUTED, light ? 0xFFD5D9E3 : 0xFF4A443B);
        paint(v, TEXT, light ? 0xFFFFFFFF : 0xFF2F2B26);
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

    // ---------------------------------------------------------------- time left (Right Now, 7 Dec 2026)
    /** Fills a bar with the part of the period already gone and starts a live countdown to its end ("22:48 left"). */
    static void timeLeft(RemoteViews v, WidgetCore.Now n, JSONObject p, int bar, int left, int ends) {
        if (p == null) { v.setProgressBar(bar, 1000, 0, false); v.setTextViewText(left, ""); v.setTextViewText(ends, ""); return; }
        java.util.Date a = n.d(p.optString("start")), b = n.d(p.optString("end"));
        long now = n.at.getTime();
        int prog = (a == null || b == null || !b.after(a)) ? 0 : (int) Math.max(0, Math.min(1000, (now - a.getTime()) * 1000 / (b.getTime() - a.getTime())));
        v.setProgressBar(bar, 1000, prog, false);
        v.setTextViewText(ends, WidgetCore.ends(WidgetCore.Now.hm(p.optString("end"))));
        if (b != null && android.os.Build.VERSION.SDK_INT >= 24) {
            long base = android.os.SystemClock.elapsedRealtime() + (b.getTime() - System.currentTimeMillis());
            v.setChronometer(left, base, WidgetCore.L("%s left"), true);
            v.setChronometerCountDown(left, true);
        } else v.setTextViewText(left, WidgetCore.to(WidgetCore.Now.hm(p.optString("end"))));
    }
    /** "Sub-hora  Moon  to 9:57 am": the sub-hora running inside the hora (Arcchit, 15 Dec 2026). */
    static CharSequence subHora(WidgetCore.Now n, JSONObject hora) {
        org.json.JSONArray ss = hora == null ? null : hora.optJSONArray("sub");
        for (int i = 0; ss != null && i < ss.length(); i++) {
            JSONObject s = ss.optJSONObject(i);
            java.util.Date a = n.d(s.optString("start")), b = n.d(s.optString("end"));
            if (a == null || b == null || n.at.before(a) || !n.at.before(b)) continue;
            android.text.SpannableStringBuilder t = new android.text.SpannableStringBuilder();
            t.append(WidgetCore.L("Sub-hora") + "  ", new android.text.style.RelativeSizeSpan(0.85f), 0);
            int k = t.length();
            t.append(s.optString("lord"));
            t.setSpan(new android.text.style.StyleSpan(android.graphics.Typeface.BOLD), k, t.length(), 0);
            t.append("  ").append(WidgetCore.to(WidgetCore.Now.hm(s.optString("end"))));
            return t;
        }
        return "";
    }
    /** "NEXT  Mars · 9:38–10:29 am": the label small, the name bold and in its own colour. */
    static CharSequence next(JSONObject p, String name, Integer colour) {
        if (p == null) return "";
        android.text.SpannableStringBuilder s = new android.text.SpannableStringBuilder();
        String k = WidgetCore.L("NEXT") + "  ";
        s.append(k, new android.text.style.RelativeSizeSpan(0.78f), 0);
        int i = s.length();
        s.append(name);
        s.setSpan(new android.text.style.StyleSpan(android.graphics.Typeface.BOLD), i, s.length(), 0);
        if (colour != null) s.setSpan(new android.text.style.ForegroundColorSpan(colour), i, s.length(), 0);
        s.append(" · ").append(WidgetCore.Now.span(p.optString("start"), p.optString("end")));
        return s;
    }
    /** Shows the Choghadiya bar in the colour of its nature. */
    static void chogBar(RemoteViews v, String q, JSONObject p, WidgetCore.Now n, int left, int ends) {
        int good = R.id.w_chog_bar_good, bad = R.id.w_chog_bar_bad, plain = R.id.w_chog_bar_plain;
        int on = "good".equals(q) ? good : "bad".equals(q) ? bad : plain;
        for (int id : new int[]{good, bad, plain}) v.setViewVisibility(id, id == on ? View.VISIBLE : View.GONE);
        timeLeft(v, n, p, on, left, ends);
    }

    /** A fixed label in the layout, in the chosen language (only for ids the widget's own layout has). */
    protected static void label(RemoteViews v, int id, String en) { v.setTextViewText(id, WidgetCore.L(en)); }
}
