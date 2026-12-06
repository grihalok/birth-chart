package com.grihalok.app.widget;

import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import com.grihalok.app.R;
import org.json.JSONObject;

/** Right Now, medium: Hora and Choghadiya with what comes next, Abhijit and Rahu Kaal. */
public class NowMediumWidget extends BaseWidget {
    @Override protected int layout() { return R.layout.w_now_medium; }
    @Override protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        label(v, R.id.w_k_hora, "Hora");
        label(v, R.id.w_k_chog, "Choghadiya");
        label(v, R.id.w_k_abhijit, "Abhijit ");
        label(v, R.id.w_k_rahu, "Rahu Kaal ");
        JSONObject d = n.day();
        JSONObject[] h = n.period("horas"), ch = n.period("choghadiya");
        v.setTextViewText(R.id.w_head, (WidgetCore.L("Right now") + " · " + n.hm(n.at) + " · " + shortPlace(place)).toUpperCase());
        v.setTextViewText(R.id.w_hora, h[0] == null ? "–" : h[0].optString("lord"));
        v.setTextViewText(R.id.w_hora_sub, h[0] == null ? "" : WidgetCore.to(WidgetCore.Now.hm(h[0].optString("end")))
                + (h[1] == null ? "" : ", " + WidgetCore.L("then") + " " + h[1].optString("lord")));
        v.setTextViewText(R.id.w_chog, ch[0] == null ? "–" : ch[0].optString("name"));
        v.setTextColor(R.id.w_chog, qualityColour(c, ch[0] == null ? null : ch[0].optString("quality")));
        v.setTextViewText(R.id.w_chog_sub, ch[0] == null ? "" : WidgetCore.to(WidgetCore.Now.hm(ch[0].optString("end")))
                + (ch[1] == null ? "" : ", " + WidgetCore.L("then") + " " + ch[1].optString("name")));
        JSONObject a = d.optJSONObject("abhijit"), r = d.optJSONObject("rahu_kaal");
        if (a != null) {
            v.setTextViewText(R.id.w_abhijit, WidgetCore.Now.hm(a.optString("start")) + "–" + WidgetCore.Now.hm(a.optString("end")));
            v.setViewVisibility(R.id.w_abhijit_box, View.VISIBLE);
        } else v.setViewVisibility(R.id.w_abhijit_box, View.GONE);
        if (r != null) v.setTextViewText(R.id.w_rahu, WidgetCore.Now.hm(r.optString("start")) + "–" + WidgetCore.Now.hm(r.optString("end")));
    }
}
