package com.grihalok.app.widget;

import android.content.Context;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** The Your Day lines shared by the Your Day and For You widgets. */
final class YourDayParts {
    private YourDayParts() {}
    static String quality(String verdict) {
        return "good".equals(verdict) ? "good" : ("gently".equals(verdict) || "quiet".equals(verdict)) ? "bad" : null;
    }
    static void fill(Context c, RemoteViews v, JSONObject y, String name, int head, int headline, int brief, int kBest, int best, String title) {
        boolean hi = "hi".equals(WidgetCore.lang);
        String who = name == null || name.isEmpty() ? WidgetCore.L("My Chart") : name;
        v.setTextViewText(head, (WidgetCore.L(title) + " · " + who).toUpperCase());
        v.setTextViewText(headline, y.optString(hi ? "headline_hi" : "headline"));
        v.setTextColor(headline, BaseWidget.qualityColour(c, quality(y.optString("verdict"))));
        v.setTextViewText(brief, y.optString(hi ? "brief_hi" : "brief"));
        v.setTextViewText(kBest, WidgetCore.L("Your Best Hour"));
        JSONObject b = y.optJSONObject("best");
        v.setTextViewText(best, b == null ? WidgetCore.L("None today") : WidgetCore.Now.span(b.optString("start"), b.optString("end")));
    }
}
