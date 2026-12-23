package com.grihalok.app.widget;

// NavGraha home screen widgets: the place, the data from navgraha.grihalok.com/api/widget (kept for offline use)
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
    static final String API = "https://navgraha.grihalok.com";
    static final Class<?>[] PROVIDERS = { TodaySmallWidget.class, NowSmallWidget.class, NowMediumWidget.class, PakshiWidget.class,
            ClockSmallWidget.class, ClockMediumWidget.class, HoraMediumWidget.class, MoonSmallWidget.class, MoonMediumWidget.class,
            YourDaySmallWidget.class, ForYouMediumWidget.class };

    private WidgetCore() {}

    // ---------------------------------------------------------------- language (More > Language in the app, saved as "widget-lang")
    static String lang = "en";
    static String lang(Context c) {
        String s = c.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE).getString("widget-lang", "en");
        return "hi".equals(s) ? "hi" : "en";
    }
    /** The birth bird for the Pancha Pakshi widget (More > Home Screen Widgets), or "" when none is chosen. */
    static String bird(Context c) {
        String s = c.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE).getString("widget-bird", "");
        return s == null || !s.matches("Vulture|Owl|Crow|Cock|Peacock") ? "" : s;
    }
    /** The user's own chart (My Chart in the app, 22 Dec 2026): "date|time|zone|lat|lon", or "" when none is chosen. */
    static String me(Context c) {
        try {
            String s = c.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE).getString("widget-me", "");
            if (s == null || s.isEmpty()) return "";
            String m = new JSONObject(s).optString("me", "");
            return m.split("\\|").length == 5 ? m : "";
        } catch (Exception e) { return ""; }
    }
    static String meName(Context c) {
        try { return new JSONObject(c.getSharedPreferences("CapacitorStorage", Context.MODE_PRIVATE).getString("widget-me", "{}")).optString("name", ""); }
        catch (Exception e) { return ""; }
    }
    static Locale locale() { return "hi".equals(lang) ? new Locale("hi", "IN") : Locale.UK; }
    private static final String[][] HINDI = {
        {"Today", "आज"}, {"Tomorrow", "कल"}, {"Hora", "होरा"}, {"Choghadiya", "चौघड़िया"}, {"Now", "अभी"},
        {"Right now", "अभी"}, {"then", "फिर"}, {"%s left", "%s शेष"}, {"NEXT", "अगला"}, {"Abhijit ", "अभिजित "}, {"Rahu Kaal ", "राहुकाल "},
        {"SUNRISE", "सूर्योदय"}, {"SUNSET", "सूर्यास्त"}, {"MOONRISE", "चंद्रोदय"}, {"MOONSET", "चंद्रास्त"},
        {"COMING UP", "आगामी"}, {"day", "दिन"}, {"days", "दिन"}, {"and", "और"}, {"FESTIVALS", "त्योहार"},
        {"Connecting to the Panchang…", "पंचांग से जुड़ रहे हैं…"},
        {"No major festival in the next six weeks", "अगले छह सप्ताह में कोई बड़ा त्योहार नहीं"},
        {"None in the next weeks", "आने वाले सप्ताहों में कोई नहीं"},
        {"PANCHA PAKSHI", "पंच पक्षी"}, {"Pancha Pakshi", "पंच पक्षी"}, {"Sub-period", "उप-काल"}, {"Vulture", "गिद्ध"}, {"Owl", "उल्लू"}, {"Crow", "कौआ"},
        {"Cock", "मुर्गा"}, {"Peacock", "मोर"}, {"Ruling", "शासन"}, {"Eating", "भोजन"}, {"Walking", "गमन"},
        {"Sleeping", "शयन"}, {"Dying", "मरण"},
        {"Nakshatra", "नक्षत्र"}, {"Yoga", "योग"}, {"Karana", "करण"}, {"Next", "अगला"}, {"Next Hora", "अगली होरा"}, {"Sub-hora", "उप-होरा"},
        {"min", "मिनट"}, {"left", "शेष"}, {"Abhijit", "अभिजित"}, {"Rahu Kaal", "राहुकाल"}, {"Good for everything", "सभी कार्यों के लिए शुभ"},
        {"Auspicious", "शुभ"}, {"Good for travel", "यात्रा के लिए अच्छा"}, {"Better to wait", "प्रतीक्षा करें"},
        {"Choose your birth bird in the app: More > Home Screen Widgets", "ऐप में अपना जन्म पक्षी चुनें: अधिक > होम स्क्रीन विजेट"},
        {"YOUR DAY", "आपका दिन"}, {"FOR YOU", "आपके लिए"}, {"Your Best Hour", "आपका सर्वोत्तम समय"}, {"None today", "आज कोई नहीं"},
        {"My Chart", "मेरी कुंडली"}, {"RIGHT NOW", "अभी"}, {"Reading your day…", "आपका दिन पढ़ा जा रहा है…"},
        {"Moon", "चंद्र"}, {"Tara", "तारा"}, {"Dasha", "दशा"}, {"Best", "सर्वोत्तम"},
        {"BEST HOUR · NOW", "सर्वोत्तम समय · अभी"}, {"Passed", "बीत गया"},
        {"Choose your chart in the app: tap the star beside it in Saved", "ऐप में अपनी कुंडली चुनें: सहेजी में उसके पास का तारा दबाएँ"},
    };
    static String L(String en) {
        if (!"hi".equals(lang)) return en;
        for (String[] x : HINDI) if (x[0].equals(en)) return x[1];
        return en;
    }
    /** "ends 9:38 am"; in Hindi "9:38 पूर्वाह्न तक". */
    static String ends(String hm) { return "hi".equals(lang) ? hm + " तक" : "ends " + hm; }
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

    /** The app's version (1.4.2), sent with each call so the engine knows which widgets still need its older fields. */
    static String appVersion(Context c) {
        try { return c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName; } catch (Exception e) { return "0"; }
    }

    /** Today's data: the saved copy while it is fresh, else a new download (falls back to the saved copy offline). */
    static JSONObject data(Context c) {
        SharedPreferences sp = c.getSharedPreferences("navgraha-widget", Context.MODE_PRIVATE);
        JSONObject p = place(c);
        lang = lang(c);
        String bird = bird(c), me = me(c);
        String key = lang + "|" + bird + "|" + me + "|" + placeKey(p);
        JSONObject saved = null;
        try {
            String s = sp.getString("feed", null);
            if (s != null && key.equals(sp.getString("feedPlace", ""))) saved = new JSONObject(s);
        } catch (Exception ignored) {}
        long age = System.currentTimeMillis() - sp.getLong("feedAt", 0);
        if (saved != null && age < 6 * 3600_000L && hasToday(saved) && hasKarana(saved) && (me.isEmpty() || hasYourDay(saved))) return saved;
        try {
            String q = "lat=" + p.optDouble("lat") + "&lon=" + p.optDouble("lon") + "&timezone="
                    + URLEncoder.encode(p.optString("timezone"), "UTF-8") + "&lang=" + lang + (bird.isEmpty() ? "" : "&bird=" + bird)
                    + (me.isEmpty() ? "" : "&me=" + URLEncoder.encode(me, "UTF-8"))
                    + "&app=" + URLEncoder.encode(appVersion(c) + " android widget", "UTF-8");   // which version asks (Step 4, 24 Dec 2026)
            HttpURLConnection h = (HttpURLConnection) new URL(API + "/api/widget?" + q).openConnection();
            h.setConnectTimeout(8000); h.setReadTimeout(me.isEmpty() ? 8000 : 20000);   // Your Day takes the server a few seconds more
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
        if (saved == null) {                     // no copy for this chart yet: the last copy for the same place still shows the Panchang
            try {
                String s = sp.getString("feed", null), k = sp.getString("feedPlace", "");
                if (s != null && k.endsWith("|" + placeKey(p))) saved = new JSONObject(s);
            } catch (Exception ignored) {}
        }
        return saved;
    }

    /** A copy saved before the feed carried Your Day in full (Dasha, Taras, the Moon's houses; 22 Dec 2026): fetch it again. */
    private static boolean hasYourDay(JSONObject d) {
        JSONArray a = d.optJSONArray("yourday");
        if (a == null || a.length() == 0) return false;
        JSONObject y = a.optJSONObject(0);
        return y != null && y.has("dasha") && y.has("taras") && y.has("moons");
    }

    /** Feeds saved before 8 Dec 2026 have no karana; fetch those again. */
    private static boolean hasKarana(JSONObject d) {
        JSONArray a = d.optJSONArray("days");
        return a != null && a.length() > 0 && a.optJSONObject(0).has("karana");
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
        static String hm(String s) { return s == null || s.length() < 16 || s.equals("null") ? "–" : t12(s.substring(11, 16)); }
        String hm(Date x) { SimpleDateFormat g = new SimpleDateFormat("HH:mm", Locale.UK); g.setTimeZone(tz); return t12(g.format(x)); }
        /** "4:02–5:19 pm" (one am/pm when both ends share it), else "11:51 am–12:32 pm". */
        static String span(String a, String b) {
            String x = hm(a), y = hm(b); int i = x.indexOf(' '), j = y.indexOf(' ');
            if (i > 0 && j > 0 && x.substring(i).equals(y.substring(j))) return x.substring(0, i) + "–" + y;
            return x + "–" + y;
        }
        /** 12-hour clock (6 Dec 2026): "19:04" -> "7:04 pm"; in Hindi "7:04 अपराह्न". */
        static String t12(String hhmm) {
            try {
                int h = Integer.parseInt(hhmm.substring(0, 2));
                boolean hi = "hi".equals(lang);
                String ap = h < 12 ? (hi ? "पूर्वाह्न" : "am") : (hi ? "अपराह्न" : "pm");
                return (h % 12 == 0 ? 12 : h % 12) + hhmm.substring(2, 5) + " " + ap;
            } catch (Exception e) { return hhmm; }
        }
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
        /** "to 9:00 pm", with the weekday when the end falls on another calendar day: "to Wed 9:00 pm". */
        String until(JSONObject o) {
            if (o == null) return "";
            String e = o.optString("end"), h = hm(e);
            Date x = d(e);
            if (x != null && e.length() >= 10 && !e.substring(0, 10).equals(todayCivil())) h = fmt(x, "EEE") + " " + h;
            return to(h);
        }
        /** "Yoga Sukarma to 8:06 am" with the label in bold (no end time when withEnd is false). */
        CharSequence limb(String label, JSONObject o, boolean withEnd) {
            android.text.SpannableStringBuilder b = new android.text.SpannableStringBuilder(L(label));
            b.setSpan(new android.text.style.StyleSpan(android.graphics.Typeface.BOLD), 0, b.length(), 0);
            b.append(" ").append(name(o));
            if (withEnd && o != null) b.append("  ").append(until(o));
            return b;
        }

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

        /** [yama, sub-period] of the chosen bird running now, or null. */
        JSONObject[] pakshi() {
            JSONObject pk = data.optJSONObject("pakshi");
            JSONArray pd = pk == null ? null : pk.optJSONArray("days");
            for (int i = 0; pd != null && i < pd.length(); i++) {
                for (String half : new String[] { "day", "night" }) {
                    JSONObject h = pd.optJSONObject(i).optJSONObject(half);
                    JSONArray ys = h == null ? null : h.optJSONArray("yamas");
                    for (int j = 0; ys != null && j < ys.length(); j++) {
                        JSONObject y = ys.optJSONObject(j);
                        Date a = d(y.optString("start")), b = d(y.optString("end"));
                        if (a == null || b == null || at.before(a) || !at.before(b)) continue;
                        JSONArray ss = y.optJSONArray("subs");
                        for (int k = 0; ss != null && k < ss.length(); k++) {
                            JSONObject s = ss.optJSONObject(k);
                            Date sa = d(s.optString("start")), sb = d(s.optString("end"));
                            if (sa != null && sb != null && !at.before(sa) && at.before(sb)) return new JSONObject[] { y, s };
                        }
                    }
                }
            }
            return null;
        }

        /** Your Day for the Vedic day running now (from the feed's "yourday"), or null. */
        JSONObject yourDay() {
            JSONArray a = data.optJSONArray("yourday");
            for (int i = 0; a != null && i < a.length(); i++) {
                JSONObject y = a.optJSONObject(i);
                Date s = d(y.optString("sunrise")), e = d(y.optString("next_sunrise"));
                if (s != null && e != null && !at.before(s) && at.before(e)) return y;
            }
            return a != null && a.length() > 0 && dayIndex() <= 0 ? a.optJSONObject(0) : null;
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
                for (String k : new String[] { "tithi", "nakshatra", "yoga", "karana" }) {
                    JSONArray a = x.optJSONArray(k);
                    for (int j = 0; a != null && j < a.length(); j++) best = earlier(best, d(a.optJSONObject(j).optString("end")));
                }
                for (String k : new String[] { "horas", "choghadiya" }) {
                    JSONObject h = x.optJSONObject(k);
                    if (h == null) continue;
                    for (String half : new String[] { "day", "night" }) {
                        JSONArray a = h.optJSONArray(half);
                        for (int j = 0; a != null && j < a.length(); j++) {
                            best = earlier(best, d(a.optJSONObject(j).optString("start")));
                            JSONArray sh = a.optJSONObject(j).optJSONArray("sub");      // and each sub-hora
                            for (int m = 0; sh != null && m < sh.length(); m++) best = earlier(best, d(sh.optJSONObject(m).optString("start")));
                        }
                    }
                }
            }
            JSONArray yd = data.optJSONArray("yourday");          // the best hour starting and ending (22 Dec 2026)
            for (int i = 0; yd != null && i < yd.length(); i++) {
                JSONObject b = yd.optJSONObject(i).optJSONObject("best");
                if (b != null) { best = earlier(best, d(b.optString("start"))); best = earlier(best, d(b.optString("end"))); }
            }
            JSONObject pk = data.optJSONObject("pakshi");
            JSONArray pd = pk == null ? null : pk.optJSONArray("days");
            for (int i = 0; pd != null && i < pd.length(); i++)
                for (String half : new String[] { "day", "night" }) {
                    JSONObject h = pd.optJSONObject(i).optJSONObject(half);
                    JSONArray ys = h == null ? null : h.optJSONArray("yamas");
                    for (int j = 0; ys != null && j < ys.length(); j++) {
                        JSONArray ss = ys.optJSONObject(j).optJSONArray("subs");
                        for (int k = 0; ss != null && k < ss.length(); k++) best = earlier(best, d(ss.optJSONObject(k).optString("start")));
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
