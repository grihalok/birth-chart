package com.grihalok.app.widget;

import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import com.grihalok.app.R;
import org.json.JSONObject;

/** Pancha Pakshi, small: the chosen birth bird's main activity and sub-period now. */
public class PakshiWidget extends BaseWidget {
    @Override protected int layout() { return R.layout.w_pakshi; }
    private static String q(String activity) { return "Ruling".equals(activity) ? "good" : "Dying".equals(activity) ? "bad" : null; }
    @Override protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        String bird = WidgetCore.bird(c);
        if (bird.isEmpty() && n.data.optJSONObject("pakshi") != null) bird = n.data.optJSONObject("pakshi").optString("bird", "");   // My Chart's bird (22 Dec 2026)
        JSONObject[] p = bird.isEmpty() ? null : n.pakshi();
        if (p == null) {
            v.setViewVisibility(R.id.w_body, View.GONE);
            v.setViewVisibility(R.id.w_wait, View.VISIBLE);
            if (bird.isEmpty()) v.setTextViewText(R.id.w_wait, WidgetCore.L("Choose your birth bird in the app: More > Home Screen Widgets"));
            return;
        }
        label(v, R.id.w_k_sub, "Sub-period");
        label(v, R.id.w_k_pp, "Pancha Pakshi");
        label(v, R.id.w_k_now, "Now");
        String main = p[0].optString("activity"), sub = p[1].optString("activity");
        v.setTextViewText(R.id.w_head, WidgetCore.L(bird).toUpperCase());
        v.setTextViewText(R.id.w_pp_main, WidgetCore.L(main));
        v.setTextColor(R.id.w_pp_main, qualityColour(c, q(main)));
        v.setTextViewText(R.id.w_pp_until, WidgetCore.to(WidgetCore.Now.hm(p[0].optString("end"))));
        v.setTextViewText(R.id.w_pp_sub, WidgetCore.L(p[1].optString("bird")) + " · " + WidgetCore.L(sub));
        v.setTextViewText(R.id.w_pp_sub_until, WidgetCore.to(WidgetCore.Now.hm(p[1].optString("end"))));
    }
}
