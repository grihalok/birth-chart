package com.grihalok.app.widget;

import android.content.Context;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Rect;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.widget.AnalogClock;
import android.widget.Chronometer;
import android.widget.FrameLayout;
import android.widget.RemoteViews;
import android.widget.TextView;

import androidx.core.content.res.ResourcesCompat;

import com.grihalok.app.R;

import java.util.Calendar;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

/**
 * EB Garamond in every widget, on every Android phone (Arcchit, 22 Dec 2026).
 *
 * Launchers draw widgets themselves and no longer accept an app's own fonts, and some phones (Oppo, Vivo and others)
 * swap even the system serif for their own face. So each widget is drawn here, inside the app, from its own layout and
 * data, with EB Garamond, at the size the phone gives it, and the home screen shows that picture. The real layout stays
 * on top of the picture, invisible, so every tap still lands where it should.
 *
 * Pictures do not tick by themselves: countdowns read in whole minutes and the widgets redraw each minute; the Day
 * Clock's hands are drawn at the minute too. Text is drawn at 100% size whatever the phone's text-size setting, so a
 * phone with large text cannot push a widget out of shape.
 */
final class WidgetArt {
    private static Typeface regular, semibold;

    private WidgetArt() {}

    private static void fonts(Context c) {
        if (regular != null) return;
        try {
            regular = ResourcesCompat.getFont(c, R.font.w_ebg_regular);
            semibold = ResourcesCompat.getFont(c, R.font.w_ebg_semibold);
        } catch (Exception e) {
            regular = null; semibold = null;
        }
    }

    /** The widget as a picture, wDp x hDp; null when it cannot be drawn (the plain widget is shown instead). */
    /** True when the last picture had text that did not fit (cut off or overflowing): the caller tries a tighter version. */
    static volatile boolean clipped = false;

    static Bitmap render(Context c, RemoteViews v, int wDp, int hDp, int[] ids, android.graphics.RectF[] at) {
        return render(c, v, wDp, hDp, ids, at, 1f);
    }

    /** As above, with the text at textScale (1 = normal; below 1 shrinks the text to fit a short widget). */
    static Bitmap render(Context c, RemoteViews v, int wDp, int hDp, int[] ids, android.graphics.RectF[] at, float textScale) {
        if (wDp <= 0 || hDp <= 0) return null;
        fonts(c);
        if (regular == null || semibold == null) return null;
        final Bitmap[] out = { null };
        final CountDownLatch done = new CountDownLatch(1);
        Runnable job = () -> {
            try { out[0] = draw(c, v, wDp, hDp, ids, at, textScale); } catch (Throwable ignored) { out[0] = null; } finally { done.countDown(); }
        };
        if (Looper.myLooper() == Looper.getMainLooper()) job.run();
        else {
            new Handler(Looper.getMainLooper()).post(job);
            try { done.await(4, TimeUnit.SECONDS); } catch (InterruptedException ignored) {}
        }
        return out[0];
    }

    private static Bitmap draw(Context c, RemoteViews v, int wDp, int hDp, int[] ids, android.graphics.RectF[] at, float textScale) {
        Configuration cf = new Configuration(c.getResources().getConfiguration());
        cf.fontScale = textScale;                                // the picture does not follow the phone's text size
        Context cc = c.createConfigurationContext(cf);
        float d = cc.getResources().getDisplayMetrics().density;
        // keep the picture within what a widget may carry (about 4 MB)
        float scale = Math.min(1f, (float) Math.sqrt(1_000_000.0 / Math.max(1f, wDp * d * hDp * d)));
        int w = Math.max(1, Math.round(wDp * d)), h = Math.max(1, Math.round(hDp * d));
        View root = v.apply(cc, new FrameLayout(cc));
        long now = SystemClock.elapsedRealtime();
        java.util.List<AnalogClock> clocks = new java.util.ArrayList<>();
        restyle(root, now, clocks);
        root.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY));
        root.layout(0, 0, w, h);
        clipped = overflows(root, root, w, h);
        squashed(root);                                          // a line with no room is left out, never drawn as dots
        // where each tappable view sits, in dp, for the picture's tap zones
        for (int i = 0; ids != null && i < ids.length; i++) {
            View t = root.findViewById(ids[i]);
            if (t == null || t.getVisibility() != View.VISIBLE || !(root instanceof ViewGroup)) continue;
            Rect r = new Rect();
            t.getDrawingRect(r);
            ((ViewGroup) root).offsetDescendantRectToMyCoords(t, r);
            at[i] = new android.graphics.RectF(r.left / d, r.top / d, r.right / d, r.bottom / d);
        }
        Bitmap b = Bitmap.createBitmap(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)), Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(b);
        cv.scale(scale, scale);
        root.draw(cv);
        for (AnalogClock k : clocks) hands(cc, cv, root, k);
        return b;
    }

    /** Hides text squeezed below the height of one of its lines (its space stays, so nothing else moves). */
    private static void squashed(View x) {
        if (x.getVisibility() != View.VISIBLE) return;
        if (x instanceof TextView) {
            TextView t = (TextView) x;
            if (t.getText().length() > 0 && t.getHeight() > 0 && t.getHeight() < t.getLineHeight() * 0.8f) t.setVisibility(View.INVISIBLE);
            if (t.getText().length() > 0 && t.getHeight() > 0 && cutByParent(t)) t.setVisibility(View.INVISIBLE);
            if (t.getText().length() > 0 && t.getHeight() == 0) t.setVisibility(View.INVISIBLE);
        }
        if (x instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) x;
            for (int i = 0; i < g.getChildCount(); i++) squashed(g.getChildAt(i));
        }
    }

    /** Any visible text cut off: taller than its box, or its box outside the widget. */
    /** True when less than 80% of the text's height lies inside its parent box (it would show half cut). */
    private static boolean cutByParent(TextView t) {
        if (!(t.getParent() instanceof ViewGroup)) return false;
        ViewGroup g = (ViewGroup) t.getParent();
        int inside = Math.min(t.getBottom(), g.getHeight() - g.getPaddingBottom()) - Math.max(t.getTop(), g.getPaddingTop());
        return inside < t.getHeight() * 0.8f;
    }

    private static boolean overflows(View root, View x, int w, int h) {
        if (x.getVisibility() != View.VISIBLE) return false;
        if (x instanceof TextView && x.getWidth() > 0) {
            TextView t = (TextView) x;
            android.text.Layout l = t.getLayout();
            if (l != null && t.getText().length() > 0) {
                int lines = Math.min(l.getLineCount(), Math.max(1, t.getMaxLines()));
                int need = l.getLineBottom(lines - 1) + t.getCompoundPaddingTop() + t.getCompoundPaddingBottom();
                if (need > t.getHeight() + 2) return true;
            }
            Rect r = new Rect();
            t.getDrawingRect(r);
            if (root instanceof ViewGroup) ((ViewGroup) root).offsetDescendantRectToMyCoords(t, r);
            if (r.bottom > h + 1 || r.right > w + 1 || r.top < -1) return true;
            if (root instanceof ViewGroup) {                       // cut off at the widget's inner edge (its padding), 22 Dec 2026
                int pb = h - root.getPaddingBottom() / 2, pt = root.getPaddingTop() / 2;   // half the padding may hold a descender
                if (r.bottom > pb + 1 || r.top < pt - 1) return true;
            }
        }
        if (x instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) x;
            for (int i = 0; i < g.getChildCount(); i++) if (overflows(root, g.getChildAt(i), w, h)) return true;
        }
        return false;
    }

    /** EB Garamond on every piece of text; countdowns in whole minutes; the clock's hands left for hands(). */
    private static void restyle(View x, long now, java.util.List<AnalogClock> clocks) {
        if (x instanceof AnalogClock) { clocks.add((AnalogClock) x); x.setVisibility(View.INVISIBLE); return; }
        if (x instanceof TextView) {
            TextView t = (TextView) x;
            Typeface old = t.getTypeface();
            boolean bold = old != null && old.isBold();
            t.setTypeface(bold ? semibold : regular, Typeface.NORMAL);
            if (t instanceof Chronometer) {
                Chronometer k = (Chronometer) t;
                k.stop();
                long left = Math.max(0, k.getBase() - now);
                String fmt = k.getFormat();
                String m = minutes(left);
                k.setText(fmt != null && fmt.contains("%s") ? String.format(fmt, m) : m);
            }
        }
        if (x instanceof ViewGroup) {
            ViewGroup g = (ViewGroup) x;
            for (int i = 0; i < g.getChildCount(); i++) restyle(g.getChildAt(i), now, clocks);
        }
    }

    /** "7 min", "1 h 9 min": a countdown at the minute (rounded up, so it never reads 0 while time is left). */
    static String minutes(long ms) {
        long m = (ms + 59_999) / 60_000;
        String min = WidgetCore.L("min");
        return m >= 60 ? (m / 60) + " h " + (m % 60) + " " + min : m + " " + min;
    }

    /** The Day Clock's hour and minute hands at this minute, where the live clock would draw them. */
    private static void hands(Context c, Canvas cv, View root, AnalogClock k) {
        Rect r = new Rect();
        k.getDrawingRect(r);
        if (!(root instanceof ViewGroup)) return;
        ((ViewGroup) root).offsetDescendantRectToMyCoords(k, r);
        int side = Math.min(r.width(), r.height());
        int cx = r.centerX(), cy = r.centerY();
        Calendar now = Calendar.getInstance();
        float min = now.get(Calendar.MINUTE) + now.get(Calendar.SECOND) / 60f;
        float hour = now.get(Calendar.HOUR) + min / 60f;
        draw(c, cv, R.drawable.w_hand_hour, cx, cy, side, hour * 30f);
        draw(c, cv, R.drawable.w_hand_minute, cx, cy, side, min * 6f);
    }

    private static void draw(Context c, Canvas cv, int res, int cx, int cy, int side, float deg) {
        Drawable dr = ResourcesCompat.getDrawable(c.getResources(), res, c.getTheme());
        if (dr == null) return;
        dr.setBounds(cx - side / 2, cy - side / 2, cx + side / 2, cy + side / 2);
        cv.save();
        cv.rotate(deg, cx, cy);
        dr.draw(cv);
        cv.restore();
    }
}
