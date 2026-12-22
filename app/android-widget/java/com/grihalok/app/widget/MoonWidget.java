package com.grihalok.app.widget;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.text.SpannableStringBuilder;
import android.text.style.ForegroundColorSpan;
import android.text.style.RelativeSizeSpan;
import android.text.style.StyleSpan;
import android.view.View;
import android.widget.RemoteViews;

import com.grihalok.app.R;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.Date;

/**
 * Moon, Tithi and Nakshatra (1.3.2; mock of 16 Dec 2026, Arcchit: "course group wording", third button Purnima /
 * Amavasya). The Moon drawn as it is lit, the tithi with its group and time left, and the nakshatra with its lord,
 * deity and the course group's lines (sent by /api/widget). The buttons step between today, tomorrow and the next
 * Purnima or Amavasya (MoonPageReceiver); after 20 minutes the widget is back on today.
 */
public abstract class MoonWidget extends BaseWidget {
    protected abstract int size();          // 0 small, 1 medium, 2 large
    @Override protected int refreshMinutes() { return 10; }

    static final String[] HI_T = { "प्रतिपदा", "द्वितीया", "तृतीया", "चतुर्थी", "पंचमी", "षष्ठी", "सप्तमी", "अष्टमी", "नवमी", "दशमी", "एकादशी", "द्वादशी", "त्रयोदशी", "चतुर्दशी" };
    static final String[] EN_T = { "Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami", "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi" };

    /** 0 = Shukla Pratipada … 14 = Purnima, 15 = Krishna Pratipada … 29 = Amavasya. */
    static int index(String name) {
        if (name.contains("Purnima") || name.contains("पूर्णिमा")) return 14;
        if (name.contains("Amavasya") || name.contains("अमावस्या")) return 29;
        boolean k = name.startsWith("Krishna") || name.startsWith("कृष्ण");
        int n = 0;
        for (int i = 0; i < 14; i++) if (name.endsWith(EN_T[i]) || name.endsWith(HI_T[i])) n = i;
        return (k ? 15 : 0) + n;
    }
    /** The next festival or vrat, today's first (merged from the Festivals widget, Arcchit 22 Dec 2026). */
    static void festival(RemoteViews v, WidgetCore.Now n, boolean hi) {
        JSONArray up = n.upcoming();
        JSONObject u = up.length() > 0 ? up.optJSONObject(0) : null;
        JSONArray fs = u == null ? null : u.optJSONArray("festivals");
        if (fs == null || fs.length() == 0) { v.setViewVisibility(R.id.w_f_box, View.GONE); return; }
        v.setViewVisibility(R.id.w_f_box, View.VISIBLE);
        JSONObject first = fs.optJSONObject(0);
        for (int i = 0; i < fs.length(); i++) if (fs.optJSONObject(i).optBoolean("major")) { first = fs.optJSONObject(i); break; }
        String name = first.optString("name");
        if (fs.length() > 1) name += hi ? " +" + (fs.length() - 1) + " और" : " +" + (fs.length() - 1) + " more";
        v.setTextViewText(R.id.w_f_when, n.when(u.optString("date")).toUpperCase());
        v.setTextViewText(R.id.w_f_name, name);
    }
    static String last(String s) { int i = s.lastIndexOf(' '); return i >= 0 ? s.substring(i + 1) : s; }

    /** What one page shows. */
    static final class Facts {
        String label; JSONObject tithi, nak; String paksha; int index; double elong; double progress = -1;
        int lit() { return (int) Math.round((1 - Math.cos(Math.toRadians(elong))) / 2 * 100); }
    }

    static Facts facts(WidgetCore.Now n, int page, boolean hi) {
        Facts f = new Facts();
        JSONArray lunar = n.data.optJSONArray("lunar");
        if (page == 2 && lunar != null && lunar.length() > 0) {
            JSONObject l = lunar.optJSONObject(0);
            JSONArray ts = l.optJSONArray("tithi"), ns = l.optJSONArray("nakshatra");
            if (ts != null && ts.length() > 0) {
                boolean full = "Purnima".equals(l.optString("kind"));
                f.tithi = ts.optJSONObject(Math.min(l.optInt("focus", 0), ts.length() - 1));
                f.nak = ns == null ? null : ns.optJSONObject(0);
                f.index = full ? 14 : 29; f.elong = full ? 180 : 0;
                f.paksha = hi ? (full ? "शुक्ल" : "कृष्ण") : (full ? "Shukla" : "Krishna");
                f.label = (hi ? (full ? "पूर्णिमा" : "अमावस्या") : l.optString("kind")) + " · " + n.when(l.optString("date"));
                return f;
            }
        }
        WidgetCore.Now m = n;
        if (page == 1 && n.nextDay() != null) {
            Date s = n.d(n.nextDay().optString("sunrise"));
            if (s != null) m = new WidgetCore.Now(n.data, new Date(s.getTime() + 60_000L));
        }
        f.tithi = m.running("tithi"); f.nak = m.running("nakshatra");
        if (f.tithi == null) return null;
        f.index = index(f.tithi.optString("name"));
        double frac = 0.5;
        Date a = m.d(f.tithi.optString("start")), b = m.d(f.tithi.optString("end"));
        if (a != null && b != null && b.after(a)) frac = Math.max(0, Math.min(1, (m.at.getTime() - a.getTime()) / (double) (b.getTime() - a.getTime())));
        f.elong = (f.index + frac) * 12;
        if (page == 0) f.progress = frac;
        boolean k = f.index >= 15;
        f.paksha = hi ? (k ? "कृष्ण" : "शुक्ल") : (k ? "Krishna" : "Shukla");
        f.label = WidgetCore.L(page == 1 ? "Tomorrow" : "Today");
        return f;
    }

    private static PendingIntent go(Context c, int page) {
        Intent i = new Intent(c, MoonPageReceiver.class).setAction(MoonPageReceiver.ACTION).putExtra("page", page)
                .setData(Uri.parse("navgraha-moon:" + page));
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    @Override
    protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        boolean hi = "hi".equals(WidgetCore.lang), dk = HoraTilesWidget.dark(c);
        int page = size() == 0 ? 0 : MoonPageReceiver.page(c);
        Facts f = facts(n, page, hi);
        if (f == null) { v.setViewVisibility(R.id.w_body, View.GONE); v.setViewVisibility(R.id.w_wait, View.VISIBLE); return; }
        float dp = c.getResources().getDisplayMetrics().density;
        v.setImageViewBitmap(R.id.w_m_moon, MoonArt.render((int) ((size() == 0 ? 66 : size() == 1 ? 140 : 104) * dp), f.elong, dk));
        String tname = f.tithi.optString("name"), shortName = last(tname), lit = f.lit() + "% " + (hi ? "प्रकाशित" : "lit");
        String nakName = f.nak == null ? "" : f.nak.optString("name");
        v.setTextViewText(R.id.w_m_tithi, shortName);
        v.setTextViewText(R.id.w_m_ncap, size() == 2 ? (hi ? "दिन का नक्षत्र" : "NAKSHATRA OF THE DAY") : (hi ? "नक्षत्र" : "NAKSHATRA"));
        v.setTextViewText(R.id.w_m_nak, nakName);
        if (size() == 0) {
            v.setTextViewText(R.id.w_m_cap, hi ? "तिथि" : "TITHI");
            v.setTextViewText(R.id.w_m_sub, f.paksha + " · " + lit);
            // when the Tithi and Nakshatra end (spacing fix, 22 Dec 2026)
            v.setTextViewText(R.id.w_m_tend, n.until(f.tithi));
            String lord0 = f.nak == null ? "" : f.nak.optString("lord", "");
            v.setTextViewText(R.id.w_m_nend, (lord0.isEmpty() ? "" : (hi ? "स्वामी " : "Lord ") + lord0 + " · ") + n.until(f.nak));
            festival(v, n, hi);
            return;
        }
        v.setTextViewText(R.id.w_m_cap, hi ? "तिथि · " + f.paksha + " पक्ष" : "TITHI · " + f.paksha.toUpperCase() + " PAKSHA");
        String g = f.tithi.optString("group", "");
        v.setTextViewText(R.id.w_m_group, g.toUpperCase());
        v.setViewVisibility(R.id.w_m_group, g.isEmpty() ? View.GONE : View.VISIBLE);
        v.setTextViewText(R.id.w_m_until, n.until(f.tithi));
        String lord = f.nak == null ? "" : f.nak.optString("lord", "");
        if (size() == 1) {
            v.setTextViewText(R.id.w_m_lit, lit);
            if (f.progress >= 0) {
                v.setViewVisibility(R.id.w_m_bar, View.VISIBLE); v.setViewVisibility(R.id.w_m_label, View.GONE);
                v.setProgressBar(R.id.w_m_bar, 1000, (int) (f.progress * 1000), false);
            } else {
                v.setViewVisibility(R.id.w_m_bar, View.GONE); v.setViewVisibility(R.id.w_m_label, View.VISIBLE);
                v.setTextViewText(R.id.w_m_label, f.label);
            }
            v.setTextViewText(R.id.w_m_nsub, (lord.isEmpty() ? "" : (hi ? "स्वामी " : "Lord ") + lord + " · ") + n.until(f.nak));
            note(v, f, hi, dk);
            v.setOnClickPendingIntent(R.id.w_m_prev, go(c, (page + 2) % 3));
            v.setOnClickPendingIntent(R.id.w_m_next, go(c, (page + 1) % 3));
            return;
        }
        // large
        v.setTextViewText(R.id.w_m_lit, lit + (f.progress < 0 ? " · " + f.label : ""));
        int pos = f.index % 15, gold = dk ? 0xFFEDC26C : 0xFF9A6F1E, now = dk ? 0xFFFFF8EC : 0xFF2E3A56, rest = dk ? 0x40FFFFFF : 0x2E2F2B26;
        SpannableStringBuilder dots = new SpannableStringBuilder();
        for (int i = 0; i < 15; i++) {
            int s0 = dots.length();
            dots.append("●");
            dots.setSpan(new ForegroundColorSpan(i < pos ? gold : i == pos ? now : rest), s0, dots.length(), 0);
            if (i == pos) dots.setSpan(new RelativeSizeSpan(1.45f), s0, dots.length(), 0);
        }
        v.setTextViewText(R.id.w_m_dots, dots);
        v.setTextViewText(R.id.w_m_dfrom, hi ? "प्रतिपदा" : "Pratipada");
        v.setTextViewText(R.id.w_m_dto, pakshaEnd(n, f.index >= 15, hi));
        String deity = f.nak == null ? "" : f.nak.optString("deity", "");
        StringBuilder sub = new StringBuilder();
        if (!lord.isEmpty()) sub.append(hi ? "स्वामी " : "Lord ").append(lord).append(" · ");
        if (!deity.isEmpty()) sub.append(hi ? "देवता " : "Deity ").append(deity).append(" · ");
        sub.append(n.until(f.nak));
        v.setTextViewText(R.id.w_m_nsub, sub.toString());
        note(v, f, hi, dk);
        JSONArray lunar = n.data.optJSONArray("lunar");
        String third = lunar != null && lunar.length() > 0 ? lunar.optJSONObject(0).optString("kind") : "Purnima";
        if (hi) third = "Purnima".equals(third) ? "पूर्णिमा" : "अमावस्या";
        String[] labels = { WidgetCore.L("Today"), WidgetCore.L("Tomorrow"), third };
        int[] ids = { R.id.w_m_b0, R.id.w_m_b1, R.id.w_m_b2 };
        for (int i = 0; i < 3; i++) {
            v.setTextViewText(ids[i], labels[i]);
            boolean on = i == page;
            v.setInt(ids[i], "setBackgroundResource", on ? R.drawable.w_btn_on : R.drawable.w_gbtn);
            v.setTextColor(ids[i], on ? (dk ? 0xFF1F2944 : 0xFFFFFFFF) : (dk ? 0xFFF7F2E9 : 0xFF2F2B26));
            v.setOnClickPendingIntent(ids[i], go(c, i));
        }
    }

    /** The nakshatra's course line: "FIERCE  Good for confronting opponents and demolition; keep … for another day." */
    static void note(RemoteViews v, Facts f, boolean hi, boolean dk) {
        String grp = f.nak == null ? "" : f.nak.optString("group", ""), good = f.nak == null ? "" : f.nak.optString("good", ""), avoid = f.nak == null ? "" : f.nak.optString("avoid", "");
        if (grp.isEmpty() || good.isEmpty()) { v.setViewVisibility(R.id.w_m_note, View.GONE); return; }
        boolean harsh = grp.equals("Fierce") || grp.equals("Sharp") || grp.equals("उग्र") || grp.equals("तीक्ष्ण");
        SpannableStringBuilder note = new SpannableStringBuilder(grp.toUpperCase());
        note.setSpan(new ForegroundColorSpan(harsh ? (dk ? 0xFFFFB09F : 0xFF9A3A2C) : (dk ? 0xFFEDC26C : 0xFF9A6F1E)), 0, note.length(), 0);
        note.setSpan(new RelativeSizeSpan(0.78f), 0, note.length(), 0);
        note.setSpan(new StyleSpan(android.graphics.Typeface.BOLD), 0, note.length(), 0);
        note.append("  ").append(hi ? good + " के लिए शुभ; " + avoid + " किसी और दिन के लिए रखें।" : "Good for " + good + "; keep " + avoid + " for another day.");
        v.setTextViewText(R.id.w_m_note, note);
        v.setViewVisibility(R.id.w_m_note, View.VISIBLE);
    }

    /** "Purnima, Wed 23 Dec" (Shukla) or "Amavasya, Thu 7 Jan" (Krishna). */
    static String pakshaEnd(WidgetCore.Now n, boolean krishna, boolean hi) {
        JSONArray lunar = n.data.optJSONArray("lunar");
        for (int i = 0; lunar != null && i < lunar.length(); i++) {
            JSONObject l = lunar.optJSONObject(i);
            if (!(krishna ? "Amavasya" : "Purnima").equals(l.optString("kind"))) continue;
            Date d = n.d(l.optString("date") + "T12:00");
            String name = hi ? (krishna ? "अमावस्या" : "पूर्णिमा") : l.optString("kind");
            return d == null ? name : name + ", " + n.fmt(d, "EEE d MMM");
        }
        return "";
    }
}
