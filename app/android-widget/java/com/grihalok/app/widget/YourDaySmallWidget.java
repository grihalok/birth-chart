package com.grihalok.app.widget;

import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import com.grihalok.app.R;
import org.json.JSONObject;

/** Your Day, small (22 Dec 2026): the day read for the user's own chart, the short reason and the best hour. */
public class YourDaySmallWidget extends BaseWidget {
    @Override protected int layout() { return R.layout.w_yourday_small; }
    @Override protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        JSONObject y = WidgetCore.me(c).isEmpty() ? null : n.yourDay();
        if (y == null) {
            v.setViewVisibility(R.id.w_body, View.GONE);
            v.setViewVisibility(R.id.w_wait, View.VISIBLE);
            v.setTextViewText(R.id.w_wait, WidgetCore.L("Choose your chart in the app: tap the star beside it in Saved"));
            return;
        }
        YourDayParts.fill(c, v, y, WidgetCore.meName(c), R.id.w_head, R.id.w_yd_head, R.id.w_yd_brief, R.id.w_k_best, R.id.w_yd_best, "YOUR DAY");
    }
}
