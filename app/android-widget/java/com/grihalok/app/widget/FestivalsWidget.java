package com.grihalok.app.widget;

import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import com.grihalok.app.R;
import org.json.JSONArray;
import org.json.JSONObject;

/** Festivals: today's (or the next) festival or vrat, and the three after it. */
public class FestivalsWidget extends BaseWidget {
    @Override protected int layout() { return R.layout.w_festivals; }
    @Override protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        JSONArray up = n.upcoming();
        int[] rows = { R.id.w_l1, R.id.w_l2, R.id.w_l3 }, days = { R.id.w_d1, R.id.w_d2, R.id.w_d3 }, nm = { R.id.w_n1, R.id.w_n2, R.id.w_n3 };
        if (up.length() == 0) {
            v.setTextViewText(R.id.w_head, WidgetCore.L("FESTIVALS"));
            v.setTextViewText(R.id.w_first, WidgetCore.L("None in the next weeks"));
            for (int r : rows) v.setViewVisibility(r, View.INVISIBLE);
            return;
        }
        JSONObject first = up.optJSONObject(0);
        v.setTextViewText(R.id.w_head, n.when(first.optString("date")).toUpperCase());
        v.setTextViewText(R.id.w_first, names(first.optJSONArray("festivals"), " · "));
        for (int i = 0; i < rows.length; i++) {
            JSONObject u = up.optJSONObject(i + 1);
            if (u == null) { v.setViewVisibility(rows[i], View.INVISIBLE); continue; }
            v.setViewVisibility(rows[i], View.VISIBLE);
            JSONArray f = u.optJSONArray("festivals");
            v.setTextViewText(days[i], n.when(u.optString("date")));
            v.setTextViewText(nm[i], f != null && f.length() > 0 ? f.optJSONObject(0).optString("name") : "");
        }
    }
    static String names(JSONArray f, String sep) {
        StringBuilder s = new StringBuilder();
        for (int i = 0; f != null && i < f.length(); i++) s.append(i > 0 ? sep : "").append(f.optJSONObject(i).optString("name"));
        return s.toString();
    }
}
