package com.grihalok.app.widget;

import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import com.grihalok.app.R;
import org.json.JSONArray;
import org.json.JSONObject;

/** Today's Panchang, medium: tithi, nakshatra, yoga and karana with their end times, sun and moon times, today's festival. */
public class TodayMediumWidget extends BaseWidget {
    @Override protected int layout() { return R.layout.w_today_medium; }
    @Override protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        label(v, R.id.w_k_sunrise, "SUNRISE");
        label(v, R.id.w_k_sunset, "SUNSET");
        label(v, R.id.w_k_moonrise, "MOONRISE");
        label(v, R.id.w_k_moonset, "MOONSET");
        JSONObject d = n.day(), t = n.running("tithi"), k = n.running("nakshatra"), y = n.running("yoga");
        v.setTextViewText(R.id.w_head, (n.fmt(n.at, "EEEE d MMM") + " · " + shortPlace(place)).toUpperCase());
        v.setTextViewText(R.id.w_month, d.optString("month_purnimanta", ""));
        v.setTextViewText(R.id.w_tithi, n.name(t));
        v.setTextViewText(R.id.w_tithi_end, n.until(t));
        limbRow(v, n, R.id.w_nak_row, R.id.w_l_nak, R.id.w_nak, R.id.w_nak_end, "Nakshatra", k);
        limbRow(v, n, R.id.w_yoga_row, R.id.w_l_yoga, R.id.w_yoga, R.id.w_yoga_end, "Yoga", y);
        limbRow(v, n, R.id.w_kar_row, R.id.w_l_kar, R.id.w_kar, R.id.w_kar_end, "Karana", n.running("karana"));
        v.setTextViewText(R.id.w_sunrise, WidgetCore.Now.hm(d.optString("sunrise")));
        v.setTextViewText(R.id.w_sunset, WidgetCore.Now.hm(d.optString("sunset")));
        v.setTextViewText(R.id.w_moonrise, WidgetCore.Now.hm(d.optString("moonrise", null)));
        v.setTextViewText(R.id.w_moonset, WidgetCore.Now.hm(d.optString("moonset", null)));
        fit(c, v, n, t, k, y, n.running("karana"));
        JSONArray f = d.optJSONArray("festivals");
        if (f != null && f.length() > 0) {
            StringBuilder s = new StringBuilder();
            for (int i = 0; i < Math.min(2, f.length()); i++) s.append(i > 0 ? " · " : "").append(f.optJSONObject(i).optString("name"));
            v.setTextViewText(R.id.w_fest, s.toString());
            v.setViewVisibility(R.id.w_fest, View.VISIBLE);
        } else v.setViewVisibility(R.id.w_fest, View.GONE);
    }

    /** Text sizes in sp at full size: tithi, its end; label, name, end of the other rows. */
    private static final float TITHI = 16f, TITHI_END = 11f, LABEL = 12.5f, NAME = 12.5f, END = 11f;

    /** Measures every row at full size and scales them all by the same amount so the longest one fits, end time included. */
    private void fit(Context c, RemoteViews v, WidgetCore.Now n, JSONObject t, JSONObject... limbs) {
        android.util.DisplayMetrics dm = c.getResources().getDisplayMetrics();
        float sp = android.util.TypedValue.applyDimension(android.util.TypedValue.COMPLEX_UNIT_SP, 1, dm), dp = dm.density;
        int w = widthDp > 0 ? widthDp : 300;
        float pane = ((w - 24 - 7) * 1.3f / 2.3f - 19 - 4) * dp;      // the left pane's inner width, with a little room to spare
        android.graphics.Typeface face = android.graphics.Typeface.SERIF;     // measure with the bundled face the layout uses
        if (android.os.Build.VERSION.SDK_INT >= 26) try { face = c.getResources().getFont(R.font.w_serif); } catch (Exception ignored) {}
        android.graphics.Paint plain = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
        plain.setTypeface(android.graphics.Typeface.create(face, android.graphics.Typeface.NORMAL));
        android.graphics.Paint bold = new android.graphics.Paint(plain);
        bold.setTypeface(android.graphics.Typeface.create(face, android.graphics.Typeface.BOLD));
        bold.setTextSize(TITHI * sp); plain.setTextSize(TITHI_END * sp);
        float need = bold.measureText(n.name(t)) + 6 * dp + plain.measureText(n.until(t));
        String[] labels = { "Nakshatra", "Yoga", "Karana" };
        for (int i = 0; i < limbs.length; i++) {
            if (limbs[i] == null) continue;
            bold.setTextSize(LABEL * sp); plain.setTextSize(NAME * sp);
            float r = bold.measureText(WidgetCore.L(labels[i])) + 5 * dp + plain.measureText(n.name(limbs[i])) + 5 * dp;
            plain.setTextSize(END * sp);
            need = Math.max(need, r + plain.measureText(n.until(limbs[i])));
        }
        float k = need <= pane ? 1f : Math.max(0.7f, pane / need);
        int u = android.util.TypedValue.COMPLEX_UNIT_SP;
        v.setTextViewTextSize(R.id.w_tithi, u, TITHI * k);
        v.setTextViewTextSize(R.id.w_tithi_end, u, TITHI_END * k);
        for (int id : new int[]{ R.id.w_l_nak, R.id.w_l_yoga, R.id.w_l_kar }) v.setTextViewTextSize(id, u, LABEL * k);
        for (int id : new int[]{ R.id.w_nak, R.id.w_yoga, R.id.w_kar }) v.setTextViewTextSize(id, u, NAME * k);
        for (int id : new int[]{ R.id.w_nak_end, R.id.w_yoga_end, R.id.w_kar_end }) v.setTextViewTextSize(id, u, END * k);
    }

    /** One limb in three parts, as on the iPhone: the label in brass, the name, and "to 8:39 am" in muted text. */
    static void limbRow(RemoteViews v, WidgetCore.Now n, int row, int l, int val, int e, String label, JSONObject o) {
        if (o == null) { v.setViewVisibility(row, View.GONE); return; }
        v.setViewVisibility(row, View.VISIBLE);
        label(v, l, label);
        v.setTextViewText(val, n.name(o));
        v.setTextViewText(e, n.until(o));
    }
}
