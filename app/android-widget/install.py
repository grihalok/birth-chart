"""Adds the NavGraha home screen widgets to the generated Android project. Run from app/ after `npx cap sync android`."""
import os, re, shutil

HERE = os.path.dirname(os.path.abspath(__file__))
MAIN = os.path.join("android", "app", "src", "main")

shutil.copytree(os.path.join(HERE, "java"), os.path.join(MAIN, "java"), dirs_exist_ok=True)
shutil.copytree(os.path.join(HERE, "res"), os.path.join(MAIN, "res"), dirs_exist_ok=True)

# the app asks the widgets to redraw when it goes to the background (the Panchang place or the background may have changed)
with open(os.path.join(MAIN, "java", "com", "grihalok", "app", "MainActivity.java"), "w") as f:
    f.write("""package com.grihalok.app;

import com.getcapacitor.BridgeActivity;
import com.grihalok.app.widget.WidgetCore;

public class MainActivity extends BridgeActivity {
    @Override
    public void onPause() {
        super.onPause();
        try { WidgetCore.refreshAll(this); } catch (Exception ignored) {}
    }
}
""")

WIDGETS = [("TodaySmallWidget", "Today&#39;s Panchang", "w_info_today_small"),
           ("TodayMediumWidget", "Today&#39;s Panchang, Wide", "w_info_today_medium"),
           ("NowSmallWidget", "Right Now", "w_info_now_small"),
           ("NowMediumWidget", "Right Now, Wide", "w_info_now_medium"),
           ("FestivalsWidget", "Festivals", "w_info_festivals"),
           ("CountdownWidget", "Coming Up", "w_info_countdown"),
           ("PakshiWidget", "Pancha Pakshi", "w_info_pakshi"),
           ("ClockSmallWidget", "Day Clock", "w_info_clock_small"),
           ("ClockMediumWidget", "Day Clock, Wide", "w_info_clock_medium"),
           ("HoraSmallWidget", "Horas Ahead", "w_info_hora_small"),
           ("HoraMediumWidget", "Horas Ahead, Wide", "w_info_hora_medium"),
           ("HoraLargeWidget", "Horas Ahead, Large", "w_info_hora_large"),
           ("MoonSmallWidget", "Moon, Tithi and Nakshatra", "w_info_moon_small"),
           ("MoonMediumWidget", "Moon, Tithi and Nakshatra, Wide", "w_info_moon_medium"),
           ("MoonLargeWidget", "Moon, Tithi and Nakshatra, Large", "w_info_moon_large"),
           ("YourDaySmallWidget", "Your Day", "w_info_yourday_small"),
           ("ForYouMediumWidget", "Right Now and For You", "w_info_foryou_medium")]
recv = "".join(f"""
        <receiver android:name=".widget.{cls}" android:label="{label}" android:exported="false">
            <intent-filter><action android:name="android.appwidget.action.APPWIDGET_UPDATE" /></intent-filter>
            <meta-data android:name="android.appwidget.provider" android:resource="@xml/{info}" />
        </receiver>""" for cls, label, info in WIDGETS)
mf = os.path.join(MAIN, "AndroidManifest.xml")
s = open(mf).read()
assert "TodaySmallWidget" not in s, "widgets already in the manifest"
# hora alerts set from the Horas Ahead widget (1.3.2): the receiver, and the permissions it needs
recv += """
        <receiver android:name=".widget.HoraAlertReceiver" android:exported="false" />
        <receiver android:name=".widget.MoonPageReceiver" android:exported="false" />"""
s = s.replace("    </application>", recv + "\n    </application>", 1)
for perm in ("android.permission.POST_NOTIFICATIONS", "android.permission.SCHEDULE_EXACT_ALARM"):
    if perm not in s:
        s = s.replace("<application", f'<uses-permission android:name="{perm}" />\n    <application', 1)
open(mf, "w").write(s)
print("Widgets added:", ", ".join(w[0] for w in WIDGETS))
