package com.grihalok.app.widget;

import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import com.grihalok.app.R;
import org.json.JSONObject;

/** Today's Panchang, small: tithi, nakshatra, yoga, karana, sunrise and sunset. */
public class TodaySmallWidget extends BaseWidget {
    @Override protected int layout() { return R.layout.w_today_small; }
    @Override protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        JSONObject d = n.day(), t = n.running("tithi"), k = n.running("nakshatra");
        v.setTextViewText(R.id.w_head, n.fmt(n.at, "EEE d MMM").toUpperCase());
        v.setTextViewText(R.id.w_paksha, firstWord(n.name(t)));
        v.setTextViewText(R.id.w_tithi, lastWord(n.name(t)));
        v.setTextViewText(R.id.w_nak, n.name(k) + "  " + n.until(k));
        small(v, n, R.id.w_yoga_row, R.id.w_l_yoga, R.id.w_yoga, "Yoga", n.running("yoga"));
        small(v, n, R.id.w_kar_row, R.id.w_l_kar, R.id.w_kar, "Karana", n.running("karana"));
        v.setTextViewText(R.id.w_rise, "↑ " + WidgetCore.Now.hm(d.optString("sunrise")));
        v.setTextViewText(R.id.w_set, "↓ " + WidgetCore.Now.hm(d.optString("sunset")));
    }

    static void small(RemoteViews v, WidgetCore.Now n, int row, int l, int val, String label, JSONObject o) {
        if (o == null) { v.setViewVisibility(row, View.GONE); return; }
        v.setViewVisibility(row, View.VISIBLE);
        label(v, l, label);
        v.setTextViewText(val, n.name(o));
    }
}
