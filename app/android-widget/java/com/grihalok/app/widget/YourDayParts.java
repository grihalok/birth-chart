package com.grihalok.app.widget;

import android.content.Context;
import android.widget.RemoteViews;
import com.grihalok.app.R;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.Date;

/** The Your Day lines and the four tiles (Moon, Tara, Dasha, bird), shared by the Your Day and For You widgets
 *  (Option A in glass, Arcchit 22 Dec 2026). */
final class YourDayParts {
    private YourDayParts() {}
    static final int GOOD = 0xFF3F9A5E, BAD = 0xFFC25A42, MIXED = 0xFFC8902D, NAVY = 0xFF7D8BB0, MUTED = 0xFF9A948A;
    private static final String[][] SHORT = { {"Sun", "Su", "सू"}, {"Moon", "Mo", "चं"}, {"Mars", "Ma", "मं"}, {"Mercury", "Me", "बु"},
            {"Jupiter", "Ju", "गु"}, {"Venus", "Ve", "शु"}, {"Saturn", "Sa", "श"}, {"Rahu", "Ra", "रा"}, {"Ketu", "Ke", "के"} };

    static String quality(String verdict) {
        return "good".equals(verdict) ? "good" : ("gently".equals(verdict) || "quiet".equals(verdict)) ? "bad" : null;
    }
    static int natureColour(String n) { return "favourable".equals(n) ? GOOD : "unfavourable".equals(n) ? BAD : MIXED; }
    static int birdColour(String a) {
        return "Ruling".equals(a) || "Eating".equals(a) ? GOOD : "Dying".equals(a) ? BAD : "Walking".equals(a) ? MIXED : MUTED;
    }
    static String shortLord(String l, boolean hi) {
        for (String[] s : SHORT) if (s[0].equals(l)) return hi ? s[2] : s[1];
        return l;
    }
    static String nth(int n, boolean hi) {
        if (hi) return n + "वाँ";
        String s = (n % 100 >= 11 && n % 100 <= 13) ? "th" : n % 10 == 1 ? "st" : n % 10 == 2 ? "nd" : n % 10 == 3 ? "rd" : "th";
        return n + s;
    }
    /** The part of a list running at this moment (start <= at < end), else the first. */
    static JSONObject at(WidgetCore.Now n, JSONArray a) {
        if (a == null || a.length() == 0) return null;
        for (int i = 0; i < a.length(); i++) {
            JSONObject x = a.optJSONObject(i);
            Date s = n.d(x.optString("start")), e = n.d(x.optString("end"));
            if (s != null && e != null && !n.at.before(s) && n.at.before(e)) return x;
        }
        return a.optJSONObject(0);
    }
    private static void chip(RemoteViews v, int k, int dot, int val, String label, String value, int colour) {
        v.setTextViewText(k, label.toUpperCase());
        v.setTextViewText(val, value);
        v.setTextColor(dot, colour);
    }

    static void fill(Context c, RemoteViews v, WidgetCore.Now n, JSONObject y, String name, String title) {
        boolean hi = "hi".equals(WidgetCore.lang);
        String who = name == null || name.isEmpty() ? WidgetCore.L("My Chart") : name;
        v.setTextViewText(R.id.w_head, (WidgetCore.L(title) + " · " + who).toUpperCase());
        v.setTextViewText(R.id.w_yd_head, y.optString(hi ? "headline_hi" : "headline"));
        v.setTextColor(R.id.w_yd_head, BaseWidget.qualityColour(c, quality(y.optString("verdict"))));
        // Moon from the natal Moon, the Tara running now, the Dasha, the bird's activity now
        JSONObject m = at(n, y.optJSONArray("moons"));
        if (m == null) m = new JSONObject();
        chip(v, R.id.w_c1_k, R.id.w_c1_dot, R.id.w_c1_v, WidgetCore.L("Moon"), nth(m.optInt("house", y.optInt("moon_house")), hi), natureColour(m.optString("nature")));
        JSONObject t = at(n, y.optJSONArray("taras"));
        chip(v, R.id.w_c2_k, R.id.w_c2_dot, R.id.w_c2_v, WidgetCore.L("Tara"),
                t == null ? y.optString(hi ? "tara_hi" : "tara") : t.optString(hi ? "tara_hi" : "tara"), t == null ? MIXED : natureColour(t.optString("nature")));
        JSONObject d = y.optJSONObject("dasha");
        chip(v, R.id.w_c3_k, R.id.w_c3_dot, R.id.w_c3_v, WidgetCore.L("Dasha"),
                d == null ? "–" : shortLord(d.optString("maha"), hi) + " · " + shortLord(d.optString("antar"), hi), NAVY);
        JSONObject[] p = n.pakshi();
        String bird = y.optString("bird"), act = p == null ? "" : p[0].optString("activity");
        chip(v, R.id.w_c4_k, R.id.w_c4_dot, R.id.w_c4_v, WidgetCore.L(bird), act.isEmpty() ? "–" : WidgetCore.L(act), birdColour(act));
        best(v, n, y, "FOR YOU".equals(title));
    }

    /** The best hour as the day goes on (22 Dec 2026): coming ("Best"), running (gold, "Best hour · now", "to 2:24 pm"),
     *  or passed (tomorrow's best hour, or "Passed" when tomorrow has none). */
    static void best(RemoteViews v, WidgetCore.Now n, JSONObject y, boolean wide) {
        JSONObject b = y.optJSONObject("best");
        Date s = b == null ? null : n.d(b.optString("start")), e = b == null ? null : n.d(b.optString("end"));
        v.setInt(R.id.w_best_row, "setBackgroundResource", R.drawable.w_pane);   // its own pane (spacing fix, 22 Dec 2026)
        if (b == null) {
            v.setTextViewText(R.id.w_k_best, WidgetCore.L("Best"));
            v.setTextViewText(R.id.w_yd_best, WidgetCore.L("None today"));
        } else if (s != null && e != null && !n.at.before(s) && n.at.before(e)) {
            v.setInt(R.id.w_best_row, "setBackgroundResource", R.drawable.w_pane_gold);
            v.setTextViewText(R.id.w_k_best, WidgetCore.L("BEST HOUR · NOW"));
            v.setTextViewText(R.id.w_yd_best, WidgetCore.to(WidgetCore.Now.hm(b.optString("end"))));
        } else if (e != null && !n.at.before(e)) {
            JSONObject t = next(n, y), tb = t == null ? null : t.optJSONObject("best");
            v.setTextViewText(R.id.w_k_best, tb == null ? WidgetCore.L("Best") : wide ? WidgetCore.L("Best") + " · " + WidgetCore.L("Tomorrow") : WidgetCore.L("Tomorrow"));
            v.setTextViewText(R.id.w_yd_best, tb == null ? WidgetCore.L("Passed") : WidgetCore.Now.span(tb.optString("start"), tb.optString("end")));
        } else {
            v.setTextViewText(R.id.w_k_best, WidgetCore.L("Best"));
            v.setTextViewText(R.id.w_yd_best, WidgetCore.Now.span(b.optString("start"), b.optString("end")));
        }
    }
    /** The day after y in the feed's Your Day list. */
    static JSONObject next(WidgetCore.Now n, JSONObject y) {
        JSONArray a = n.data.optJSONArray("yourday");
        for (int i = 0; a != null && i + 1 < a.length(); i++)
            if (a.optJSONObject(i).optString("date").equals(y.optString("date"))) return a.optJSONObject(i + 1);
        return null;
    }
}
