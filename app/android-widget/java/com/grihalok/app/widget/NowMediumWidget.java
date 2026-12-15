package com.grihalok.app.widget;

import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import com.grihalok.app.R;
import org.json.JSONObject;

/** Right Now, wide: Hora and Choghadiya, each with a time-left bar, a live countdown and what comes next; Abhijit and Rahu Kaal. */
public class NowMediumWidget extends BaseWidget {
    @Override protected int layout() { return R.layout.w_now_medium; }
    @Override protected int refreshMinutes() { return 5; }
    @Override protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        label(v, R.id.w_k_hora, "Hora");
        label(v, R.id.w_k_chog, "Choghadiya");
        label(v, R.id.w_k_abhijit, "Abhijit ");
        label(v, R.id.w_k_rahu, "Rahu Kaal ");
        JSONObject d = n.day();
        JSONObject[] h = n.period("horas"), ch = n.period("choghadiya");
        v.setTextViewText(R.id.w_head, (WidgetCore.L("Right now") + " · " + n.hm(n.at)).toUpperCase());
        v.setTextViewText(R.id.w_place, shortPlace(place).toUpperCase());
        v.setTextViewText(R.id.w_hora, h[0] == null ? "–" : h[0].optString("lord"));
        timeLeft(v, n, h[0], R.id.w_hora_bar, R.id.w_hora_left, R.id.w_hora_sub);
        v.setTextViewText(R.id.w_hora_subh, subHora(n, h[0]));
        v.setTextViewText(R.id.w_hora_next, h[1] == null ? "" : next(h[1], h[1].optString("lord"), null));
        String q = ch[0] == null ? null : ch[0].optString("quality");
        v.setTextViewText(R.id.w_chog, ch[0] == null ? "–" : ch[0].optString("name"));
        v.setTextColor(R.id.w_chog, qualityColour(c, q));
        v.setTextColor(R.id.w_chog_left, qualityColour(c, q));
        chogBar(v, q, ch[0], n, R.id.w_chog_left, R.id.w_chog_sub);
        v.setTextViewText(R.id.w_chog_next, ch[1] == null ? "" : next(ch[1], ch[1].optString("name"), qualityColour(c, ch[1].optString("quality"))));
        JSONObject a = d.optJSONObject("abhijit"), r = d.optJSONObject("rahu_kaal");
        if (a != null) {
            v.setTextViewText(R.id.w_abhijit, WidgetCore.Now.span(a.optString("start"), a.optString("end")));
            v.setViewVisibility(R.id.w_abhijit_box, View.VISIBLE);
        } else v.setViewVisibility(R.id.w_abhijit_box, View.GONE);
        if (r != null) v.setTextViewText(R.id.w_rahu, WidgetCore.Now.span(r.optString("start"), r.optString("end")));
    }
}
