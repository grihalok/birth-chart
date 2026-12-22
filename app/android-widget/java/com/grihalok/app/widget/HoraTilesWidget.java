package com.grihalok.app.widget;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.view.View;
import android.widget.RemoteViews;

import com.grihalok.app.MainActivity;
import com.grihalok.app.R;

import org.json.JSONArray;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Set;

/**
 * Horas Ahead (1.3.2, design "E2 Tiles", chosen by Arcchit on 16 Dec 2026): the hora running now as a tile in its
 * planet's colour with a countdown ring, and the horas after it as cards. Tapping a card sets a one-off alert for the
 * moment that hora begins (tap again to cancel), see HoraAlertReceiver. Without notification permission the cards open
 * the app (navgraha://alerts), which asks once.
 */
public abstract class HoraTilesWidget extends BaseWidget {
    /** How many upcoming horas the size shows as cards. */
    protected abstract int cards();
    protected boolean showHindi() { return true; }      // the Hindi name under each tile (not on the small size)
    protected boolean bigHero() { return false; }
    protected boolean heroHindi() { return true; }
    @Override protected int refreshMinutes() { return 10; }
    @Override protected boolean ticks() { return true; }   // the hora now and its countdown

    // root, glyph disc, alert edge, glyph, name, Hindi name, time, bell, glow, colour bar (glass look, 17 Dec 2026)
    static final int[][] T = {
        { R.id.w_t0, R.id.w_t0_disc, R.id.w_t0_ring, R.id.w_t0_g, R.id.w_t0_n, R.id.w_t0_h, R.id.w_t0_t, R.id.w_t0_bell, R.id.w_t0_glow, R.id.w_t0_bar },
        { R.id.w_t1, R.id.w_t1_disc, R.id.w_t1_ring, R.id.w_t1_g, R.id.w_t1_n, R.id.w_t1_h, R.id.w_t1_t, R.id.w_t1_bell, R.id.w_t1_glow, R.id.w_t1_bar },
        { R.id.w_t2, R.id.w_t2_disc, R.id.w_t2_ring, R.id.w_t2_g, R.id.w_t2_n, R.id.w_t2_h, R.id.w_t2_t, R.id.w_t2_bell, R.id.w_t2_glow, R.id.w_t2_bar },
        { R.id.w_t3, R.id.w_t3_disc, R.id.w_t3_ring, R.id.w_t3_g, R.id.w_t3_n, R.id.w_t3_h, R.id.w_t3_t, R.id.w_t3_bell, R.id.w_t3_glow, R.id.w_t3_bar },
        { R.id.w_t4, R.id.w_t4_disc, R.id.w_t4_ring, R.id.w_t4_g, R.id.w_t4_n, R.id.w_t4_h, R.id.w_t4_t, R.id.w_t4_bell, R.id.w_t4_glow, R.id.w_t4_bar },
        { R.id.w_t5, R.id.w_t5_disc, R.id.w_t5_ring, R.id.w_t5_g, R.id.w_t5_n, R.id.w_t5_h, R.id.w_t5_t, R.id.w_t5_bell, R.id.w_t5_glow, R.id.w_t5_bar },
    };

    // ---------------------------------------------------------------- the seven planets
    static final String[][] PLANETS = {   // English, Hindi, glyph, colour, pale card (light mode)
        { "Sun", "सूर्य", "☉", "D86A2C", "FBE3D2" }, { "Moon", "चंद्र", "☽", "5B86C2", "DDE7F5" },
        { "Mars", "मंगल", "♂", "C23B2C", "F7DAD5" }, { "Mercury", "बुध", "☿", "3E8F4E", "DCEEDF" },
        { "Jupiter", "गुरु", "♃", "C98E22", "F7E8C8" }, { "Venus", "शुक्र", "♀", "C2427E", "F6DCE8" },
        { "Saturn", "शनि", "♄", "4C5BB0", "DEE1F4" } };
    static String[] planet(String lord) {
        for (String[] p : PLANETS) if (p[0].equals(lord) || p[1].equals(lord)) return p;
        return PLANETS[4];
    }
    /** The glyph as text, not emoji (♀ and ♂ otherwise turn into coloured emoji on some phones). */
    static String glyph(String lord) { return planet(lord)[2] + "︎"; }
    static int colour(String lord) { return 0xFF000000 | Integer.parseInt(planet(lord)[3], 16); }
    static int soft(String lord, boolean dark) {
        if (!dark) return 0xFF000000 | Integer.parseInt(planet(lord)[4], 16);
        return mix(colour(lord), 0xFF1F2944, 0.26f);
    }
    static int mix(int a, int b, float t) {   // t of a over b
        int r = (int) (((a >> 16) & 255) * t + ((b >> 16) & 255) * (1 - t));
        int g = (int) (((a >> 8) & 255) * t + ((b >> 8) & 255) * (1 - t));
        int bl = (int) ((a & 255) * t + (b & 255) * (1 - t));
        return 0xFF000000 | (r << 16) | (g << 8) | bl;
    }
    static boolean dark(Context c) {
        String s = style(c);
        if (s.equals("clear-light")) return true;
        if (s.equals("clear-dark")) return false;
        return (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    /** The hora running now and the ones after it, on past sunrise into the next day of the feed. */
    static List<JSONObject> ahead(WidgetCore.Now n, int count) {
        List<JSONObject> all = new ArrayList<>();
        JSONArray days = n.data.optJSONArray("days");
        int from = Math.max(0, n.dayIndex());
        for (int i = from; days != null && i < days.length(); i++) {
            JSONObject h = days.optJSONObject(i).optJSONObject("horas");
            if (h == null) continue;
            for (String half : new String[] { "day", "night" }) {
                JSONArray a = h.optJSONArray(half);
                for (int j = 0; a != null && j < a.length(); j++) all.add(a.optJSONObject(j));
            }
        }
        List<JSONObject> out = new ArrayList<>();
        for (JSONObject x : all) {
            Date e = n.d(x.optString("end"));
            if (e != null && e.after(n.at)) out.add(x);
            if (out.size() >= count) break;
        }
        return out;
    }

    @Override
    protected void bind(Context c, RemoteViews v, WidgetCore.Now n, JSONObject place) {
        boolean hi = "hi".equals(WidgetCore.lang), dk = dark(c);
        List<JSONObject> up = ahead(n, cards() + 1);
        if (up.isEmpty()) { v.setViewVisibility(R.id.w_body, View.GONE); v.setViewVisibility(R.id.w_wait, View.VISIBLE); return; }
        JSONObject cur = up.get(0);
        String lord = cur.optString("lord");

        // the hora now
        v.setInt(R.id.w_hero_bg, "setColorFilter", colour(lord));
        v.setTextViewText(R.id.w_hero_cap, bigHero()
                ? (hi ? "अभी की होरा · " : "HORA NOW · ") + n.hm(n.at).toUpperCase()
                : (hi ? "अभी" : "NOW"));
        v.setTextViewText(R.id.w_hero_glyph, glyph(lord));
        v.setTextViewText(R.id.w_hero_name, bigHero() ? lord + (hi ? " होरा" : " Hora") : lord);
        if (!hi && heroHindi()) { v.setTextViewText(R.id.w_hero_hi, planet(lord)[1] + " होरा"); v.setViewVisibility(R.id.w_hero_hi, View.VISIBLE); }
        else v.setViewVisibility(R.id.w_hero_hi, View.GONE);
        v.setTextViewText(R.id.w_hero_until, bigHero() ? WidgetCore.Now.span(cur.optString("start"), cur.optString("end"))
                : WidgetCore.to(WidgetCore.Now.hm(cur.optString("end"))));
        Date a = n.d(cur.optString("start")), b = n.d(cur.optString("end"));
        long now = n.at.getTime();
        int left = (a == null || b == null || !b.after(a)) ? 0 : (int) Math.max(0, Math.min(1000, (b.getTime() - now) * 1000 / (b.getTime() - a.getTime())));
        v.setProgressBar(R.id.w_hero_ring, 1000, left, false);
        if (b != null && android.os.Build.VERSION.SDK_INT >= 24) {
            long base = android.os.SystemClock.elapsedRealtime() + (b.getTime() - System.currentTimeMillis());
            v.setChronometer(R.id.w_hero_left, base, "%s", true);
            v.setChronometerCountDown(R.id.w_hero_left, true);
        }

        // the cards
        boolean can = HoraAlertReceiver.canNotify(c);
        Set<String> on = HoraAlertReceiver.pending(c);
        int text = dk ? 0xFFF7F2E9 : 0xFF2F2B26, muted = dk ? 0xFFC5CBD8 : 0xFF5B544A;
        JSONObject firstOn = null;
        for (int i = 0; i < T.length && i < cards(); i++) {
            int[] t = T[i];
            JSONObject h = i + 1 < up.size() ? up.get(i + 1) : null;
            if (h == null) { v.setViewVisibility(t[0], View.INVISIBLE); continue; }
            v.setViewVisibility(t[0], View.VISIBLE);
            String l = h.optString("lord"), st = h.optString("start");
            String key = st.length() >= 16 ? st.substring(0, 16) : st;
            boolean set = on.contains(key);
            if (set && firstOn == null) firstOn = h;
            int pc = colour(l);
            v.setInt(t[1], "setColorFilter", pc);                    // the glyph sits on a soft disc of its colour
            v.setInt(t[1], "setImageAlpha", set ? 130 : (dk ? 70 : 48));
            v.setInt(t[8], "setColorFilter", pc);                    // and a glow around it
            v.setInt(t[8], "setImageAlpha", set ? 150 : (dk ? 95 : 70));
            v.setInt(t[9], "setColorFilter", pc);                    // the colour bar along the bottom
            v.setViewVisibility(t[2], set ? View.VISIBLE : View.GONE);
            v.setInt(t[2], "setColorFilter", pc);
            v.setViewVisibility(t[7], set ? View.VISIBLE : View.GONE);
            v.setInt(t[7], "setColorFilter", pc);
            v.setTextViewText(t[3], glyph(l));
            v.setTextColor(t[3], dk ? mix(colour(l), 0xFFFFFFFF, 0.75f) : colour(l));
            v.setTextViewText(t[4], l);
            v.setTextColor(t[4], text);
            if (showHindi() && !hi) { v.setTextViewText(t[5], planet(l)[1]); v.setTextColor(t[5], muted); v.setViewVisibility(t[5], View.VISIBLE); }
            else v.setViewVisibility(t[5], View.GONE);
            v.setTextViewText(t[6], dayTag(n, st) + WidgetCore.Now.hm(st));
            v.setTextColor(t[6], muted);
            click(v, t[0], can ? toggle(c, h, n, place) : allow(c));
        }

        // the line above the cards
        v.setTextViewText(R.id.w_hd_cap, WidgetCore.L("COMING UP"));
        v.setTextColor(R.id.w_hd_cap, dk ? 0xFFEDC26C : 0xFF8A651F);
        if (!can) {
            v.setTextViewText(R.id.w_hd_hint, hi ? "अलर्ट चालू करने हेतु टैप करें" : "tap to allow alerts");
            v.setTextColor(R.id.w_hd_hint, muted);
        } else if (firstOn != null) {
            String l = firstOn.optString("lord"), t2 = WidgetCore.Now.hm(firstOn.optString("start"));
            v.setTextViewText(R.id.w_hd_hint, hi ? l + " अलर्ट " + t2 : l + " alert at " + t2);
            v.setTextColor(R.id.w_hd_hint, colour(l));
        } else {
            v.setTextViewText(R.id.w_hd_hint, hi ? "अलर्ट हेतु टैप करें" : "tap to set an alert");
            v.setTextColor(R.id.w_hd_hint, muted);
        }
    }

    /** "Thu " when the hora begins on another calendar day than today. */
    static String dayTag(WidgetCore.Now n, String s) {
        if (s == null || s.length() < 10 || s.substring(0, 10).equals(n.todayCivil())) return "";
        Date x = n.d(s);
        return x == null ? "" : n.fmt(x, "EEE") + " ";
    }

    private static PendingIntent toggle(Context c, JSONObject h, WidgetCore.Now n, JSONObject place) {
        String st = h.optString("start");
        Intent i = new Intent(c, HoraAlertReceiver.class).setAction(HoraAlertReceiver.TOGGLE)
                .setData(Uri.parse("navgraha-hora:" + st))
                .putExtra("lord", h.optString("lord")).putExtra("start", st).putExtra("end", h.optString("end"))
                .putExtra("timezone", n.data.optString("timezone", "Asia/Kolkata")).putExtra("place", shortPlace(place));
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    private static PendingIntent allow(Context c) {
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("navgraha://alerts"), c, MainActivity.class)
                .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, 4242, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
