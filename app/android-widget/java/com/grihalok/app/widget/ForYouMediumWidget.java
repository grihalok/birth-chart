package com.grihalok.app.widget;

import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import com.grihalok.app.R;
import org.json.JSONObject;

/** Right Now and For You, wide (22 Dec 2026): the running Hora and Choghadiya beside the user's own day and best hour. */
public class ForYouMediumWidget extends BaseWidget {
    @Override protected int layout() { return R.layout.w_foryou_medium; }
    @Override protected int refreshMinutes() { return 5; }
    @Override protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        label(v, R.id.w_k_hora, "Hora");
        label(v, R.id.w_k_chog, "Choghadiya");
        v.setTextViewText(R.id.w_place, WidgetCore.L("RIGHT NOW"));
        JSONObject[] h = n.period("horas"), ch = n.period("choghadiya");
        v.setTextViewText(R.id.w_hora, h[0] == null ? "–" : h[0].optString("lord"));
        v.setTextViewText(R.id.w_hora_sub, h[0] == null ? "" : n.until(h[0]));
        String q = ch[0] == null ? null : ch[0].optString("quality");
        v.setTextViewText(R.id.w_chog, ch[0] == null ? "–" : ch[0].optString("name"));
        v.setTextColor(R.id.w_chog, qualityColour(c, q));
        v.setTextViewText(R.id.w_chog_sub, ch[0] == null ? "" : n.until(ch[0]));
        boolean mine = !WidgetCore.me(c).isEmpty();
        JSONObject y = mine ? n.yourDay() : null;
        if (y == null) {
            v.setViewVisibility(R.id.w_yd_box, View.GONE);
            v.setViewVisibility(R.id.w_yd_none, View.VISIBLE);
            v.setTextViewText(R.id.w_yd_none, WidgetCore.L(mine ? "Reading your day…" : "Choose your chart in the app: tap the star beside it in Saved"));
            return;
        }
        v.setViewVisibility(R.id.w_yd_box, View.VISIBLE);
        v.setViewVisibility(R.id.w_yd_none, View.GONE);
        YourDayParts.fill(c, v, y, WidgetCore.meName(c), R.id.w_head, R.id.w_yd_head, R.id.w_yd_brief, R.id.w_k_best, R.id.w_yd_best, "FOR YOU");
    }
}
