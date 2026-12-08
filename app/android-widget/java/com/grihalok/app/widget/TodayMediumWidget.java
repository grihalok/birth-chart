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
        JSONArray f = d.optJSONArray("festivals");
        if (f != null && f.length() > 0) {
            StringBuilder s = new StringBuilder();
            for (int i = 0; i < Math.min(2, f.length()); i++) s.append(i > 0 ? " · " : "").append(f.optJSONObject(i).optString("name"));
            v.setTextViewText(R.id.w_fest, s.toString());
            v.setViewVisibility(R.id.w_fest, View.VISIBLE);
        } else v.setViewVisibility(R.id.w_fest, View.GONE);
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
