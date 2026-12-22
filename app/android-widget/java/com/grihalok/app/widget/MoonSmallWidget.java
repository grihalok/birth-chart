package com.grihalok.app.widget;

import com.grihalok.app.R;

/** Moon, Tithi and Nakshatra, small. */
public class MoonSmallWidget extends MoonWidget {
    @Override protected int layout() { return R.layout.w_moon_small; }
    @Override protected int size() { return 0; }
    @Override protected int compactLayout() { return R.layout.w_moon_small_compact; }
    @Override protected int compactBelowDp() { return 160; }   // phone-drawn (Android 11 and earlier): short widgets
}
