package com.grihalok.app.widget;

import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import com.grihalok.app.R;
import org.json.JSONObject;

/** Right Now and For You, wide (22 Dec 2026): the running Hora and Choghadiya beside the user's own day and best hour. */
public class ForYouMediumWidget extends BaseWidget {
    @Override protected int layout() { return R.layout.w_foryou_medium; }
    @Override protected int compactLayout() { return R.layout.w_foryou_medium_compact; }
    @Override protected int compactBelowDp() { return 160; }   // phone-drawn (Android 11 and earlier): short widgets
    @Override protected int refreshMinutes() { return 5; }   // the bars; the countdowns tick by themselves
    @Override protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        label(v, R.id.w_k_hora, "Hora");
        label(v, R.id.w_k_chog, "Choghadiya");
        v.setTextViewText(R.id.w_place, (WidgetCore.L("RIGHT NOW") + " · " + n.hm(n.at)).toUpperCase());
        JSONObject[] h = n.period("horas"), ch = n.period("choghadiya");
        v.setTextViewText(R.id.w_hora, h[0] == null ? "–" : h[0].optString("lord"));
        timeLeft(v, n, h[0], R.id.w_hora_bar, R.id.w_hora_left, R.id.w_hora_sub);
        CharSequence sh = subHora(n, h[0]);
        v.setTextViewText(R.id.w_hora_subh, sh.length() > 0 ? sh : (h[1] == null ? "" : next(h[1], h[1].optString("lord"), null)));
        String q = ch[0] == null ? null : ch[0].optString("quality");
        v.setTextViewText(R.id.w_chog, ch[0] == null ? "–" : ch[0].optString("name"));
        v.setTextColor(R.id.w_chog, qualityColour(c, q));
        v.setTextColor(R.id.w_chog_left, qualityColour(c, q));
        chogBar(v, q, ch[0], n, R.id.w_chog_left, R.id.w_chog_sub);
        v.setTextViewText(R.id.w_chog_next, ch[1] == null ? "" : next(ch[1], ch[1].optString("name"), qualityColour(c, ch[1].optString("quality"))));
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
        YourDayParts.fill(c, v, n, y, WidgetCore.meName(c), "FOR YOU");
    }
}
