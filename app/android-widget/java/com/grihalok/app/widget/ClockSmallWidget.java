package com.grihalok.app.widget;

import android.content.Context;
import android.widget.RemoteViews;
import com.grihalok.app.R;
import org.json.JSONObject;

/** Day Clock, small: live hands over the next 12 hours of Choghadiya and Hora; the running ones named below. */
public class ClockSmallWidget extends BaseWidget {
    @Override protected int layout() { return R.layout.w_clock_small; }
    @Override protected int refreshMinutes() { return 5; }
    @Override protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        ClockMediumWidget.common(c, v, n, false);
    }
}
