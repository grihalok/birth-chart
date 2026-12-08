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
        android.text.SpannableStringBuilder tt = new android.text.SpannableStringBuilder(n.name(t));
        int e = tt.length(); tt.append("  ").append(n.until(t));
        tt.setSpan(new android.text.style.RelativeSizeSpan(0.7f), e, tt.length(), 0);
        tt.setSpan(new android.text.style.StyleSpan(android.graphics.Typeface.NORMAL), e, tt.length(), 0);
        v.setTextViewText(R.id.w_tithi, tt);
        v.setTextViewText(R.id.w_nak, n.limb("Nakshatra", k, true));
        v.setTextViewText(R.id.w_yoga, n.limb("Yoga", y, true));
        v.setTextViewText(R.id.w_kar, n.limb("Karana", n.running("karana"), true));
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
}
