package com.grihalok.app.widget;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Shader;

/** The Moon as it is lit (1.3.2): a disc, the lit part between the bright limb and the terminator, a few maria. */
final class MoonArt {
    private MoonArt() {}

    /** elongation in degrees: 0 new, 180 full; waxing is lit on the right. */
    static Bitmap render(int px, double elongation, boolean dark) {
        Bitmap b = Bitmap.createBitmap(px, px, Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(b);
        float r = px / 2f * 0.86f, cx = px / 2f, cy = px / 2f;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        // a soft glow of moonlight around the disc (glass look, 17 Dec 2026)
        p.setShader(new android.graphics.RadialGradient(cx, cy, px / 2f, new int[] { dark ? 0x59FFECBE : 0x33E8C987, dark ? 0x26FFECBE : 0x14E8C987, 0x00FFECBE },
                new float[] { 0.78f, 0.88f, 1f }, Shader.TileMode.CLAMP));
        c.drawCircle(cx, cy, px / 2f, p);
        p.setShader(null);
        p.setColor(dark ? 0xFF2A3557 : 0xFFD9D2C3);
        c.drawCircle(cx, cy, r, p);
        Path lit = lit(cx, cy, r, elongation);
        p.setShader(new LinearGradient(cx - r, cy - r, cx + r, cy + r, 0xFFFFF6DC, 0xFFE8C987, Shader.TileMode.CLAMP));
        c.drawPath(lit, p);
        p.setShader(null);
        c.save();
        c.clipPath(lit);
        float[][] maria = { { .28f, -.22f, .17f, .35f }, { .42f, .25f, .11f, .28f }, { -.30f, .32f, .09f, .25f }, { -.36f, -.30f, .13f, .22f } };
        for (float[] m : maria) {
            p.setColor(((int) (m[3] * 255) << 24) | 0xC9A964);
            c.drawCircle(cx + m[0] * r, cy + m[1] * r, m[2] * r, p);
        }
        c.restore();
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(Math.max(1, px / 120f));
        p.setColor(dark ? 0x24FFFFFF : 0x80B9A983);
        c.drawCircle(cx, cy, r, p);
        return b;
    }

    static Path lit(float cx, float cy, float r, double elongation) {
        double e = elongation % 360; if (e < 0) e += 360;
        boolean waxing = e <= 180;
        float k = (float) Math.cos(Math.toRadians(e)), side = waxing ? 1 : -1;
        Path p = new Path();
        int n = 48;
        for (int i = 0; i <= n; i++) {                       // the bright limb, top to bottom
            double t = -Math.PI / 2 + Math.PI * i / n;
            float x = cx + side * r * (float) Math.cos(t), y = cy + r * (float) Math.sin(t);
            if (i == 0) p.moveTo(x, y); else p.lineTo(x, y);
        }
        for (int i = n; i >= 0; i--) {                       // the terminator, bottom to top
            double t = -Math.PI / 2 + Math.PI * i / n;
            p.lineTo(cx + side * r * k * (float) Math.cos(t), cy + r * (float) Math.sin(t));
        }
        p.close();
        return p;
    }
}
