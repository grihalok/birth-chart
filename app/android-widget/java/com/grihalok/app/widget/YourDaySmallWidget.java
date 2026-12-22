package com.grihalok.app.widget;

import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import com.grihalok.app.R;
import org.json.JSONObject;

/** Your Day, small (22 Dec 2026): the day read for the user's own chart, the short reason and the best hour. */
public class YourDaySmallWidget extends BaseWidget {
    @Override protected int layout() { return R.layout.w_yourday_small; }
    @Override protected int compactLayout() { return R.layout.w_yourday_small_compact; }
    @Override protected int compactBelowDp() { return 160; }   // phone-drawn (Android 11 and earlier): short widgets
    @Override protected int refreshMinutes() { return 15; }
    @Override protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        boolean mine = !WidgetCore.me(c).isEmpty();
        JSONObject y = mine ? n.yourDay() : null;
        if (y == null) {                         // no chart chosen, or Your Day not in yet (it comes again in 15 minutes)
            v.setViewVisibility(R.id.w_body, View.GONE);
            v.setViewVisibility(R.id.w_wait, View.VISIBLE);
            v.setTextViewText(R.id.w_wait, WidgetCore.L(mine ? "Reading your day…" : "Choose your chart in the app: tap the star beside it in Saved"));
            return;
        }
        YourDayParts.fill(c, v, n, y, WidgetCore.meName(c), "YOUR DAY");
    }
}
