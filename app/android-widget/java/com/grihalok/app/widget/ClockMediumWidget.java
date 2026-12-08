package com.grihalok.app.widget;

import android.content.Context;
import android.text.SpannableStringBuilder;
import android.text.style.ForegroundColorSpan;
import android.text.style.StyleSpan;
import android.widget.RemoteViews;
import com.grihalok.app.R;
import org.json.JSONObject;

import java.util.Date;

/** Day Clock, wide: the clock, what is on now and for how long, the Hora, Abhijit and Rahu Kaal. */
public class ClockMediumWidget extends BaseWidget {
    @Override protected int layout() { return R.layout.w_clock_medium; }
    @Override protected int refreshMinutes() { return 5; }
    @Override protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        common(c, v, n, true);
        v.setTextViewText(R.id.w_head, (WidgetCore.L("Now") + " · " + shortPlace(place)).toUpperCase());
        JSONObject d = n.day();
        CharSequence a = win(d, "abhijit", WidgetCore.L("Abhijit"), 0xFFE3BC68, n), r = win(d, "rahu_kaal", WidgetCore.L("Rahu Kaal"), 0xFFE07C69, n);
        JSONObject[] ch = n.period("choghadiya"), h = n.period("horas");
        // after Abhijit and Rahu Kaal have passed, the lines show what comes next (as on the iPhone)
        if (a.length() == 0 && ch[1] != null) a = nextLine(WidgetCore.L("Next"), ch[1].optString("name"), DayClockArt.qualityColour(ch[1].optString("quality")), ch[1]);
        if (r.length() == 0 && h[1] != null) r = nextLine(WidgetCore.L("Next Hora"), h[1].optString("lord"), 0, h[1]);
        v.setTextViewText(R.id.w_ck_abhijit, a);
        v.setTextViewText(R.id.w_ck_rahu, r);
        v.setViewVisibility(R.id.w_ck_abhijit, a.length() == 0 ? android.view.View.GONE : android.view.View.VISIBLE);
        v.setViewVisibility(R.id.w_ck_rahu, r.length() == 0 ? android.view.View.GONE : android.view.View.VISIBLE);
    }

    static void common(Context c, RemoteViews v, WidgetCore.Now n, boolean wide) {
        v.setImageViewBitmap(R.id.w_dial, DayClockArt.render(n, wide ? 360 : 300, true));
        JSONObject[] ch = n.period("choghadiya"), h = n.period("horas");
        String q = ch[0] == null ? "neutral" : ch[0].optString("quality");
        String left = "";
        if (ch[0] != null) {
            Date e = n.d(ch[0].optString("end"));
            if (e != null) {
                long m = Math.max(0, (e.getTime() - n.at.getTime()) / 60_000);
                left = (m >= 60 ? (m / 60) + " h " + (m % 60) : String.valueOf(m)) + " " + WidgetCore.L("min");
            }
        }
        SpannableStringBuilder s = new SpannableStringBuilder();
        String name = ch[0] == null ? "–" : ch[0].optString("name");
        s.append(name, new StyleSpan(android.graphics.Typeface.BOLD), 0);
        s.setSpan(new ForegroundColorSpan(DayClockArt.qualityColour(q)), 0, name.length(), 0);
        if (wide) {
            v.setTextViewText(R.id.w_ck_now, s);
            v.setTextViewText(R.id.w_ck_mean, DayClockArt.meaning(q) + " · " + left + " " + WidgetCore.L("left"));
        } else {
            s.append(" · ").append(left);
            v.setTextViewText(R.id.w_ck_now, s);
        }
        SpannableStringBuilder hs = new SpannableStringBuilder(WidgetCore.L("Hora") + " ");
        String lord = h[0] == null ? "–" : h[0].optString("lord");
        int i = hs.length();
        hs.append(lord);
        hs.setSpan(new StyleSpan(android.graphics.Typeface.BOLD), i, hs.length(), 0);
        if (wide && h[0] != null) hs.append(" · ").append(n.until(h[0]));
        v.setTextViewText(R.id.w_ck_hora, hs);
    }

    /** "Next Amrit 12:13–1:56 am": the label muted, the name bold (in the Choghadiya's colour), then its times. */
    private static CharSequence nextLine(String label, String name, int colour, JSONObject p) {
        SpannableStringBuilder s = new SpannableStringBuilder(label + " ");
        int i = s.length();
        s.append(name);
        s.setSpan(new StyleSpan(android.graphics.Typeface.BOLD), i, s.length(), 0);
        if (colour != 0) s.setSpan(new ForegroundColorSpan(colour), i, s.length(), 0);
        s.append(" ").append(WidgetCore.Now.span(p.optString("start"), p.optString("end")));
        return s;
    }

    private static CharSequence win(JSONObject d, String key, String label, int colour, WidgetCore.Now n) {
        JSONObject w = d == null ? null : d.optJSONObject(key);
        if (w == null) return "";
        Date e = n.d(w.optString("end"));
        if (e == null || !e.after(n.at)) return "";
        SpannableStringBuilder s = new SpannableStringBuilder(label);
        s.setSpan(new StyleSpan(android.graphics.Typeface.BOLD), 0, label.length(), 0);
        s.setSpan(new ForegroundColorSpan(colour), 0, label.length(), 0);
        s.append(" ").append(WidgetCore.Now.span(w.optString("start"), w.optString("end")));
        return s;
    }
}
