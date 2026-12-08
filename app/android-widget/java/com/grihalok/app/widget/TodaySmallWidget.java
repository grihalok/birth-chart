package com.grihalok.app.widget;

import android.content.Context;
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
        v.setTextViewText(R.id.w_yoga, n.limb("Yoga", n.running("yoga"), false));
        v.setTextViewText(R.id.w_kar, n.limb("Karana", n.running("karana"), false));
        v.setTextViewText(R.id.w_rise, "↑ " + WidgetCore.Now.hm(d.optString("sunrise")));
        v.setTextViewText(R.id.w_set, "↓ " + WidgetCore.Now.hm(d.optString("sunset")));
    }
}
