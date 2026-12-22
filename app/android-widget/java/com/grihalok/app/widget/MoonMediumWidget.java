package com.grihalok.app.widget;

import com.grihalok.app.R;

/** Moon, Tithi and Nakshatra, medium. */
public class MoonMediumWidget extends MoonWidget {
    @Override protected int layout() { return R.layout.w_moon_medium; }
    @Override protected int size() { return 1; }
    @Override protected int compactLayout() { return R.layout.w_moon_medium_compact; }   // short: tighter, the Nakshatra name always shows
    @Override protected int compactBelowDp() { return 160; }
}
