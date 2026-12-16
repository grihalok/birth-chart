package com.grihalok.app.widget;

import android.Manifest;
import android.app.AlarmManager;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;

import com.grihalok.app.MainActivity;
import com.grihalok.app.R;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;

/**
 * Hora alerts from the Horas Ahead widget (1.3.2). TOGGLE: a card was tapped; set an alarm for the moment that hora
 * begins, or cancel the one already set. FIRE: the alarm went off; show the notification. The start times with an
 * alert pending are kept in the "navgraha-hora-alerts" preferences so the widget can mark them with a bell.
 */
public class HoraAlertReceiver extends BroadcastReceiver {
    static final String TOGGLE = "com.grihalok.app.HORA_ALERT_TOGGLE";
    static final String FIRE = "com.grihalok.app.HORA_ALERT_FIRE";
    private static final String PREFS = "navgraha-hora-alerts", KEY = "on", CHANNEL = "hora";

    static boolean canNotify(Context c) {
        if (Build.VERSION.SDK_INT >= 33 && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        return nm == null || nm.areNotificationsEnabled();
    }

    private static Set<String> all(Context c) {
        return new HashSet<>(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getStringSet(KEY, new HashSet<>()));
    }
    private static void save(Context c, Set<String> s) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putStringSet(KEY, s).apply();
    }
    /** Start times ("yyyy-MM-ddTHH:mm|timezone" keys trimmed to the time) of alerts still to come. */
    static Set<String> pending(Context c) {
        SharedPreferences sp = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        Set<String> out = new HashSet<>();
        long now = System.currentTimeMillis();
        for (String k : all(c)) {
            long at = sp.getLong("at." + k, 0);
            if (at > now) out.add(k);
        }
        return out;
    }

    private static Date parse(String s, String tz) {
        try {
            SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm", Locale.UK);
            f.setTimeZone(TimeZone.getTimeZone(tz));
            return f.parse(s.substring(0, 16));
        } catch (Exception e) { return null; }
    }

    private static PendingIntent fireIntent(Context c, Intent src, int flags) {
        Intent i = new Intent(c, HoraAlertReceiver.class).setAction(FIRE).setData(src.getData());
        if (src.getExtras() != null) i.putExtras(src.getExtras());
        return PendingIntent.getBroadcast(c, 0, i, flags | PendingIntent.FLAG_IMMUTABLE);
    }

    @Override
    public void onReceive(Context c, Intent in) {
        String act = in.getAction(), start = in.getStringExtra("start");
        if (start == null || start.length() < 16) return;
        String key = start.substring(0, 16);
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        Set<String> on = all(c);
        SharedPreferences.Editor ed = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit();
        if (TOGGLE.equals(act)) {
            if (on.contains(key)) {
                PendingIntent pi = fireIntent(c, in, PendingIntent.FLAG_NO_CREATE);
                if (pi != null && am != null) am.cancel(pi);
                on.remove(key);
                ed.remove("at." + key);
            } else {
                Date when = parse(start, in.getStringExtra("timezone"));
                if (when == null || when.getTime() <= System.currentTimeMillis() + 5000 || am == null) return;
                PendingIntent pi = fireIntent(c, in, PendingIntent.FLAG_UPDATE_CURRENT);
                // on time where the phone allows exact alarms, else within a few minutes
                if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when.getTime(), pi);
                else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when.getTime(), pi);
                on.add(key);
                ed.putLong("at." + key, when.getTime());
            }
        } else if (FIRE.equals(act)) {
            notify(c, in);
            on.remove(key);
            ed.remove("at." + key);
        } else return;
        ed.putStringSet(KEY, on).apply();
        try { WidgetCore.refreshAll(c); } catch (Exception ignored) {}
    }

    private static void notify(Context c, Intent in) {
        if (!canNotify(c)) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        boolean hi = "hi".equals(WidgetCore.lang(c));
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, hi ? "होरा अलर्ट" : "Hora alerts", NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription(hi ? "विजेट से चुनी गई होरा आरंभ होने पर" : "When a hora you chose on the Horas Ahead widget begins");
            nm.createNotificationChannel(ch);
        }
        String lord = in.getStringExtra("lord"), start = in.getStringExtra("start"), end = in.getStringExtra("end");
        String[] p = HoraTilesWidget.planet(lord == null ? "" : lord);
        String name = hi ? p[1] : p[0];
        WidgetCore.lang = hi ? "hi" : "en";
        String span = WidgetCore.Now.span(start, end), place = in.getStringExtra("place");
        String title = HoraTilesWidget.glyph(lord) + " " + (hi ? name + " होरा आरंभ" : name + " Hora begins");
        String body = (hi ? span : name + " hora, " + span) + (place == null || place.isEmpty() ? "" : " · " + place);
        Intent open = new Intent(c, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent tap = PendingIntent.getActivity(c, 4243, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        android.app.Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new android.app.Notification.Builder(c, CHANNEL) : new android.app.Notification.Builder(c);
        b.setSmallIcon(R.drawable.w_stat_hora).setContentTitle(title).setContentText(body).setColor(HoraTilesWidget.colour(lord == null ? "" : lord))
                .setAutoCancel(true).setContentIntent(tap).setWhen(System.currentTimeMillis()).setShowWhen(true);
        nm.notify(("hora" + start).hashCode(), b.build());
    }
}
