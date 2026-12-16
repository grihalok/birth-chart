package com.grihalok.app.widget;

import com.grihalok.app.R;

/** Horas Ahead, small: the hora now and the next 2. */
public class HoraSmallWidget extends HoraTilesWidget {
    @Override protected int layout() { return R.layout.w_hora_small; }
    @Override protected int cards() { return 2; }
    @Override protected boolean heroHindi() { return false; }
    @Override protected boolean showHindi() { return false; }
}
