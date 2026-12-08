package com.grihalok.app.widget;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Calendar;
import java.util.Date;

/**
 * Day Clock (1.2, 8 Dec 2026): the face behind the widget's live AnalogClock hands, drawn as a picture.
 * Around a 12-hour face, the next 12 hours from now: outer ring = Choghadiyas (good, neutral, bad), inner ring = Horas
 * by planet, outer edge = Abhijit, Rahu Kaal, Yamaganda, Gulika; a soft gold glow inside = daylight still to come.
 * Redrawn every few minutes, so the rings always start at "now".
 */
final class DayClockArt {
    private DayClockArt() {}

    static int qualityColour(String q) {
        if ("best".equals(q)) return 0xFF4FB37A;
        if ("good".equals(q)) return 0xFF86C99A;
        if ("bad".equals(q)) return 0xFFE07C69;
        return 0xFFB9AE8E;
    }
    static int planetColour(String l) {
        switch (l == null ? "" : l) {
            case "Sun": case "सूर्य": return 0xFFD9A441;
            case "Moon": case "चंद्र": return 0xFFAEB8CC;
            case "Mars": case "मंगल": return 0xFFC4685A;
            case "Mercury": case "बुध": return 0xFF6FA97E;
            case "Jupiter": case "गुरु": return 0xFFE3BC68;
            case "Venus": case "शुक्र": return 0xFFE6CFE0;
            case "Saturn": case "शनि": return 0xFF7D8AAE;
            default: return 0xFF9AA0B0;
        }
    }
    static String meaning(String q) {
        if ("best".equals(q)) return WidgetCore.L("Good for everything");
        if ("good".equals(q)) return WidgetCore.L("Auspicious");
        if ("neutral".equals(q)) return WidgetCore.L("Good for travel");
        return WidgetCore.L("Better to wait");
    }

    static Bitmap render(WidgetCore.Now n, int px, boolean horaRing) {
        Bitmap bmp = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(bmp);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        final float R = px / 2f, cx = R, cy = R;

        p.setShader(new RadialGradient(cx, cy * 0.76f, R * 1.4f, 0xFF3D4D74, 0xFF18203A, Shader.TileMode.CLAMP));
        cv.drawCircle(cx, cy, R, p);
        p.setShader(null);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(Math.max(1f, px / 170f));
        p.setColor(0x8CE3BC68);
        cv.drawCircle(cx, cy, R - px / 340f, p);
        p.setStyle(Paint.Style.FILL);

        Calendar cal = Calendar.getInstance(n.tz);
        cal.setTime(n.at);
        final double h12 = cal.get(Calendar.HOUR) + cal.get(Calendar.MINUTE) / 60.0 + cal.get(Calendar.SECOND) / 3600.0;
        final long start = n.at.getTime(), end = start + 12 * 3600_000L;

        JSONArray days = n.data.optJSONArray("days");
        // daylight still to come today
        JSONObject today = n.day();
        Date ss = today == null ? null : n.d(today.optString("sunset"));
        if (ss != null && ss.getTime() > start) band(cv, p, cx, cy, 0, R * 0.62f, start, ss.getTime(), start, end, h12, 0x1AE3BC68);

        for (int i = 0; days != null && i < days.length(); i++) {
            JSONObject d = days.optJSONObject(i);
            if (d == null) continue;
            for (String half : new String[] { "day", "night" }) {
                JSONObject cg = d.optJSONObject("choghadiya");
                JSONArray ca = cg == null ? null : cg.optJSONArray(half);
                for (int k = 0; ca != null && k < ca.length(); k++) {
                    JSONObject x = ca.optJSONObject(k);
                    Date a = n.d(x.optString("start")), b = n.d(x.optString("end"));
                    if (a == null || b == null) continue;
                    boolean on = a.getTime() <= start && start < b.getTime();
                    int col = qualityColour(x.optString("quality"));
                    band(cv, p, cx, cy, R * (on ? 0.76f : 0.77f), R * (on ? 0.88f : 0.87f), a.getTime() + 60_000, b.getTime() - 60_000, start, end, h12,
                            on ? col : (col & 0x00FFFFFF) | 0x9E000000);
                }
                if (horaRing) {
                    JSONObject hg = d.optJSONObject("horas");
                    JSONArray ha = hg == null ? null : hg.optJSONArray(half);
                    for (int k = 0; ha != null && k < ha.length(); k++) {
                        JSONObject x = ha.optJSONObject(k);
                        Date a = n.d(x.optString("start")), b = n.d(x.optString("end"));
                        if (a == null || b == null) continue;
                        boolean on = a.getTime() <= start && start < b.getTime();
                        int col = planetColour(x.optString("lord"));
                        band(cv, p, cx, cy, R * 0.63f, R * 0.73f, a.getTime() + 40_000, b.getTime() - 40_000, start, end, h12,
                                on ? col : (col & 0x00FFFFFF) | 0x80000000);
                    }
                }
            }
            String[] keys = { "abhijit", "rahu_kaal", "yamaganda", "gulika" };
            int[] cols = { 0xFFE3BC68, 0xFFE07C69, 0xFFD9A070, 0xFFA99A8A };
            for (int k = 0; k < keys.length; k++) {
                JSONObject w = d.optJSONObject(keys[k]);
                if (w == null) continue;
                Date a = n.d(w.optString("start")), b = n.d(w.optString("end"));
                if (a != null && b != null) band(cv, p, cx, cy, R * 0.91f, R * 0.95f, a.getTime(), b.getTime(), start, end, h12, cols[k]);
            }
        }
        // twelve hour ticks, the quarters longer
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        for (int i = 0; i < 12; i++) {
            double t = Math.toRadians(i * 30);
            float r1 = R * 0.97f, r2 = R * (i % 3 == 0 ? 0.90f : 0.93f);
            p.setColor(i % 3 == 0 ? 0xE6F4EEE2 : 0x80F4EEE2);
            p.setStrokeWidth(Math.max(1f, px / (i % 3 == 0 ? 100f : 180f)));
            cv.drawLine(cx + r1 * (float) Math.sin(t), cy - r1 * (float) Math.cos(t), cx + r2 * (float) Math.sin(t), cy - r2 * (float) Math.cos(t), p);
        }
        return bmp;
    }

    /** A ring segment from a to b (ms), clipped to [start, end], at the clock angle of each moment. */
    private static void band(Canvas cv, Paint p, float cx, float cy, float r1, float r2, long a, long b, long start, long end, double h12, int colour) {
        long from = Math.max(a, start), to = Math.min(b, end);
        if (to - from < 60_000) return;
        float s = (float) ((h12 + (from - start) / 3_600_000.0) / 12 * 360) - 90f;     // Android arcs start at 3 o'clock
        float sweep = (float) ((to - from) / 3_600_000.0 / 12 * 360);
        Path path = new Path();
        path.arcTo(new RectF(cx - r2, cy - r2, cx + r2, cy + r2), s, sweep, true);
        if (r1 > 0) path.arcTo(new RectF(cx - r1, cy - r1, cx + r1, cy + r1), s + sweep, -sweep);
        else path.lineTo(cx, cy);
        path.close();
        p.setStyle(Paint.Style.FILL);
        p.setColor(colour);
        cv.drawPath(path, p);
    }
}
