package com.grihalok.app.widget;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** The Moon widget's buttons (1.3.2): 0 today, 1 tomorrow, 2 the next Purnima or Amavasya. Back to today after 20 minutes. */
public class MoonPageReceiver extends BroadcastReceiver {
    static final String ACTION = "com.grihalok.app.MOON_PAGE";
    private static final String PREFS = "navgraha-moon";
    static final long HOLD = 20 * 60_000L;

    static int page(Context c) {
        android.content.SharedPreferences sp = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        return System.currentTimeMillis() - sp.getLong("at", 0) < HOLD ? sp.getInt("page", 0) : 0;
    }

    @Override
    public void onReceive(Context c, Intent in) {
        if (!ACTION.equals(in.getAction())) return;
        int p = Math.max(0, Math.min(2, in.getIntExtra("page", 0)));
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putInt("page", p).putLong("at", System.currentTimeMillis()).apply();
        try { WidgetCore.refreshAll(c); } catch (Exception ignored) {}
    }
}
