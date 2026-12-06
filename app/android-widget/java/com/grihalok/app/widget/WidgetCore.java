package com.grihalok.app.widget;

// NavGraha home screen widgets: the place, the data from charts.grihalok.com/api/widget (kept for offline use)
// and reading which period is running. The figures come from the same engine as the app; nothing is worked out here.

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.TimeZone;

public final class WidgetCore {
    static final String API = "https://charts.grihalok.com";
    static final Class<?>[] PROVIDERS = { TodaySmallWidget.class, TodayMediumWidget.class, NowSmallWidget.class,
            NowMediumWidget.class, FestivalsWidget.class, CountdownWidget.class };

    private WidgetCore() {}

    // ---------------------------------------------------------------- language (More > Language in the app, saved as "widget-lang")
    static String lang = "en";
    static String lang(Context c) {
        String s = c.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE).getString("widget-lang", "en");
        return "hi".equals(s) ? "hi" : "en";
    }
    static Locale locale() { return "hi".equals(lang) ? new Locale("hi", "IN") : Locale.UK; }
    private static final String[][] HINDI = {
        {"Today", "आज"}, {"Tomorrow", "कल"}, {"Hora", "होरा"}, {"Choghadiya", "चौघड़िया"}, {"Now", "अभी"},
        {"Right now", "अभी"}, {"then", "फिर"}, {"Abhijit ", "अभिजित "}, {"Rahu Kaal ", "राहुकाल "},
        {"SUNRISE", "सूर्योदय"}, {"SUNSET", "सूर्यास्त"}, {"MOONRISE", "चंद्रोदय"}, {"MOONSET", "चंद्रास्त"},
        {"COMING UP", "आगामी"}, {"day", "दिन"}, {"days", "दिन"}, {"and", "और"}, {"FESTIVALS", "त्योहार"},
        {"Connecting to the Panchang…", "पंचांग से जुड़ रहे हैं…"},
        {"No major festival in the next six weeks", "अगले छह सप्ताह में कोई बड़ा त्योहार नहीं"},
        {"None in the next weeks", "आने वाले सप्ताहों में कोई नहीं"},
    };
    static String L(String en) {
        if (!"hi".equals(lang)) return en;
        for (String[] x : HINDI) if (x[0].equals(en)) return x[1];
        return en;
    }
    static String to(String hm) { return "hi".equals(lang) ? hm + " तक" : "to " + hm; }

    /** The Panchang place chosen in the app (saved by the app through Capacitor Preferences), else New Delhi. */
    static JSONObject place(Context c) {
        try {
            String s = c.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE).getString("widget-place", null);
            if (s != null) {
                JSONObject p = new JSONObject(s);
                if (p.has("lat") && p.has("lon") && p.has("timezone")) return p;
            }
        } catch (Exception ignored) {}
        try {
            return new JSONObject().put("label", "New Delhi, Delhi, India").put("lat", 28.6139).put("lon", 77.209)
                    .put("timezone", "Asia/Kolkata");
        } catch (Exception e) { return new JSONObject(); }
    }

    static String placeKey(JSONObject p) {
        return p.optDouble("lat") + "|" + p.optDouble("lon") + "|" + p.optString("timezone");
    }

    /** Today's data: the saved copy while it is fresh, else a new download (falls back to the saved copy offline). */
    static JSONObject data(Context c) {
        SharedPreferences sp = c.getSharedPreferences("navgraha-widget", Context.MODE_PRIVATE);
        JSONObject p = place(c);
        lang = lang(c);
        String key = lang + "|" + placeKey(p);
        JSONObject saved = null;
        try {
            String s = sp.getString("feed", null);
            if (s != null && key.equals(sp.getString("feedPlace", ""))) saved = new JSONObject(s);
        } catch (Exception ignored) {}
        long age = System.currentTimeMillis() - sp.getLong("feedAt", 0);
        if (saved != null && age < 6 * 3600_000L && hasToday(saved)) return saved;
        try {
            String q = "lat=" + p.optDouble("lat") + "&lon=" + p.optDouble("lon") + "&timezone="
                    + URLEncoder.encode(p.optString("timezone"), "UTF-8") + "&lang=" + lang;
            HttpURLConnection h = (HttpURLConnection) new URL(API + "/api/widget?" + q).openConnection();
            h.setConnectTimeout(8000); h.setReadTimeout(8000);
            if (h.getResponseCode() == 200) {
                InputStream in = h.getInputStream();
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] b = new byte[8192]; int n;
                while ((n = in.read(b)) > 0) out.write(b, 0, n);
                in.close();
                String body = out.toString("UTF-8");
                JSONObject d = new JSONObject(body);
                sp.edit().putString("feed", body).putString("feedPlace", key).putLong("feedAt", System.currentTimeMillis()).apply();
                return d;
            }
        } catch (Exception ignored) {}
        return saved;
    }

    private static boolean hasToday(JSONObject d) {
        try {
            Now n = new Now(d, new Date());
            return n.dayIndex() >= 0;
        } catch (Exception e) { return false; }
    }

    /** Asks every NavGraha widget on the home screen to redraw (after the place changes in the app). */
    public static void refreshAll(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (Class<?> k : PROVIDERS) {
            int[] ids = m.getAppWidgetIds(new ComponentName(c, k));
            if (ids.length == 0) continue;
            Intent i = new Intent(c, k).setAction(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                    .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids);
            c.sendBroadcast(i);
        }
    }

    // ---------------------------------------------------------------- reading the data at a moment
    static final class Now {
        final JSONObject data;
        final Date at;
        final TimeZone tz;
        private final SimpleDateFormat f;
        private final JSONArray days;

        Now(JSONObject data, Date at) {
            this.data = data; this.at = at;
            tz = TimeZone.getTimeZone(data.optString("timezone", "Asia/Kolkata"));
            f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm", Locale.UK);
            f.setTimeZone(tz);
            days = data.optJSONArray("days");
        }

        Date d(String s) {
            if (s == null || s.length() < 16 || s.equals("null")) return null;
            try { return f.parse(s.substring(0, 16)); } catch (Exception e) { return null; }
        }
        static String hm(String s) { return s == null || s.length() < 16 || s.equals("null") ? "–" : s.substring(11, 16); }
        String hm(Date x) { SimpleDateFormat g = new SimpleDateFormat("HH:mm", Locale.UK); g.setTimeZone(tz); return g.format(x); }
        String fmt(Date x, String pattern) { SimpleDateFormat g = new SimpleDateFormat(pattern, locale()); g.setTimeZone(tz); return g.format(x); }

        /** The Vedic day (sunrise to sunrise) running now; -1 if the data does not cover this moment. */
        int dayIndex() {
            for (int i = 0; i < days.length(); i++) {
                JSONObject x = days.optJSONObject(i);
                Date a = d(x.optString("sunrise")), b = d(x.optString("next_sunrise"));
                if (a != null && b != null && !at.before(a) && at.before(b)) return i;
            }
            return -1;
        }
        JSONObject day() { int i = dayIndex(); return days.optJSONObject(i < 0 ? Math.min(1, days.length() - 1) : i); }
        JSONObject nextDay() { int i = dayIndex(); return i >= 0 && i + 1 < days.length() ? days.optJSONObject(i + 1) : null; }

        JSONObject running(String key) {
            JSONArray a = day().optJSONArray(key);
            if (a == null || a.length() == 0) return null;
            for (int i = 0; i < a.length(); i++) {
                Date e = d(a.optJSONObject(i).optString("end"));
                if (e == null || e.after(at)) return a.optJSONObject(i);
            }
            return a.optJSONObject(a.length() - 1);
        }
        String name(JSONObject o) { return o == null ? "" : o.optString("name"); }
        String until(JSONObject o) { return o == null ? "" : to(hm(o.optString("end"))); }

        /** [current, next] hora or choghadiya; key = "horas" or "choghadiya". */
        JSONObject[] period(String key) {
            JSONArray all = new JSONArray();
            JSONObject h = day().optJSONObject(key);
            if (h != null) {
                JSONArray dd = h.optJSONArray("day"), nn = h.optJSONArray("night");
                for (int i = 0; dd != null && i < dd.length(); i++) all.put(dd.opt(i));
                for (int i = 0; nn != null && i < nn.length(); i++) all.put(nn.opt(i));
            }
            for (int i = 0; i < all.length(); i++) {
                JSONObject x = all.optJSONObject(i);
                Date a = d(x.optString("start")), b = d(x.optString("end"));
                if (a != null && b != null && !at.before(a) && at.before(b)) {
                    JSONObject nx = i + 1 < all.length() ? all.optJSONObject(i + 1) : null;
                    if (nx == null && nextDay() != null) {
                        JSONObject nh = nextDay().optJSONObject(key);
                        JSONArray nd = nh == null ? null : nh.optJSONArray("day");
                        if (nd != null && nd.length() > 0) nx = nd.optJSONObject(0);
                    }
                    return new JSONObject[] { x, nx };
                }
            }
            return new JSONObject[] { null, null };
        }

        String todayCivil() { return fmt(at, "yyyy-MM-dd"); }
        int daysUntil(String date) {
            Date a = d(todayCivil() + "T12:00"), b = d(date + "T12:00");
            return a == null || b == null ? 0 : Math.round((b.getTime() - a.getTime()) / 86400000f);
        }
        String when(String date) {
            int n = daysUntil(date);
            if (n == 0) return L("Today");
            if (n == 1) return L("Tomorrow");
            Date x = d(date + "T12:00");
            return x == null ? date : fmt(x, n < 7 ? "EEE" : "d MMM");
        }
        /** Upcoming days with festivals, from today on. */
        JSONArray upcoming() {
            JSONArray out = new JSONArray(), u = data.optJSONArray("upcoming");
            String t = todayCivil();
            for (int i = 0; u != null && i < u.length(); i++) {
                JSONObject x = u.optJSONObject(i);
                if (x.optString("date").compareTo(t) >= 0) out.put(x);
            }
            return out;
        }

        /** The next moment any widget shows something new. */
        long nextChange() {
            long best = at.getTime() + 3600_000L;
            for (int i = 0; i < days.length(); i++) {
                JSONObject x = days.optJSONObject(i);
                String[] keys = { "sunrise", "sunset", "next_sunrise" };
                for (String k : keys) best = earlier(best, d(x.optString(k)));
                for (String k : new String[] { "tithi", "nakshatra", "yoga" }) {
                    JSONArray a = x.optJSONArray(k);
                    for (int j = 0; a != null && j < a.length(); j++) best = earlier(best, d(a.optJSONObject(j).optString("end")));
                }
                for (String k : new String[] { "horas", "choghadiya" }) {
                    JSONObject h = x.optJSONObject(k);
                    if (h == null) continue;
                    for (String half : new String[] { "day", "night" }) {
                        JSONArray a = h.optJSONArray(half);
                        for (int j = 0; a != null && j < a.length(); j++) best = earlier(best, d(a.optJSONObject(j).optString("start")));
                    }
                }
            }
            Calendar c = Calendar.getInstance(tz); c.setTime(at);
            c.add(Calendar.DAY_OF_MONTH, 1); c.set(Calendar.HOUR_OF_DAY, 0); c.set(Calendar.MINUTE, 0); c.set(Calendar.SECOND, 5);
            return Math.min(best, c.getTimeInMillis());
        }
        private long earlier(long best, Date x) {
            return x != null && x.after(at) && x.getTime() < best ? x.getTime() : best;
        }
    }
}
