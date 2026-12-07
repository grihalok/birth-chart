"""Android launch screen. Run from app/ after `npx cap add android` and `npm run assets`.

Android 12 and later always show the system splash, which can hold only the app icon. We make it a plain
screen in the launch image's own colour (cream, or navy in dark mode) with no icon; the app page then shows the
NavGraha launch image (static/launch.jpg, added by build-www.mjs) and fades into the app, as on the iPhone.
"""
import os, re

RES = "android/app/src/main/res"
COLOURS = {"values": "#FFFEF9", "values-night": "#2E3B5B"}

for folder, colour in COLOURS.items():
    os.makedirs(os.path.join(RES, folder), exist_ok=True)
    with open(os.path.join(RES, folder, "gl_launch.xml"), "w") as f:
        f.write(f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="gl_launch_bg">{colour}</color>\n</resources>\n')

os.makedirs(os.path.join(RES, "drawable"), exist_ok=True)
with open(os.path.join(RES, "drawable", "gl_launch_blank.xml"), "w") as f:
    f.write('<?xml version="1.0" encoding="utf-8"?>\n<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">\n'
            '    <solid android:color="@android:color/transparent"/>\n    <size android:width="1dp" android:height="1dp"/>\n</shape>\n')

path = os.path.join(RES, "values", "styles.xml")
xml = open(path).read()
items = ('        <item name="windowSplashScreenBackground">@color/gl_launch_bg</item>\n'
         '        <item name="windowSplashScreenAnimatedIcon">@drawable/gl_launch_blank</item>\n'
         '        <item name="android:windowBackground">@color/gl_launch_bg</item>\n')
xml, n = re.subn(r'(<style name="AppTheme\.NoActionBarLaunch"[^>]*>\n)', r'\1' + items.replace('\\', '\\\\'), xml)
if n != 1:
    raise SystemExit("styles.xml layout changed: AppTheme.NoActionBarLaunch not found")
xml = xml.replace('<item name="android:background">@drawable/splash</item>', '<item name="android:background">@color/gl_launch_bg</item>')
open(path, "w").write(xml)
print("Android launch screen: plain system splash, image shown by the app page")
