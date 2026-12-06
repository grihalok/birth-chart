package com.grihalok.app.widget;

import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import com.grihalok.app.R;
import org.json.JSONArray;
import org.json.JSONObject;

/** Coming Up: days to the next major festival or named Ekadashi. */
public class CountdownWidget extends BaseWidget {
    @Override protected int layout() { return R.layout.w_countdown; }
    @Override protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        label(v, R.id.w_head, "COMING UP");
        JSONArray up = n.upcoming();
        for (int i = 0; i < up.length(); i++) {
            JSONObject u = up.optJSONObject(i);
            JSONArray f = u.optJSONArray("festivals"), major = new JSONArray();
            for (int j = 0; f != null && j < f.length(); j++) if (f.optJSONObject(j).optBoolean("major")) major.put(f.opt(j));
            if (major.length() == 0) continue;
            int d = n.daysUntil(u.optString("date"));
            v.setTextViewText(R.id.w_num, d == 0 ? WidgetCore.L("Today") : String.valueOf(d));
            v.setViewVisibility(R.id.w_unit, d == 0 ? View.GONE : View.VISIBLE);
            v.setTextViewText(R.id.w_unit, WidgetCore.L(d == 1 ? "day" : "days"));
            v.setTextViewText(R.id.w_name, major.optJSONObject(0).optString("name"));
            v.setTextViewText(R.id.w_sub, (major.length() > 1 ? WidgetCore.L("and") + " " + major.optJSONObject(1).optString("name") + " · " : "") + n.when(u.optString("date")));
            return;
        }
        v.setTextViewText(R.id.w_num, "–");
        v.setViewVisibility(R.id.w_unit, View.GONE);
        v.setTextViewText(R.id.w_name, WidgetCore.L("No major festival in the next six weeks"));
        v.setTextViewText(R.id.w_sub, "");
    }
}
