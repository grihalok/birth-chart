package com.grihalok.app.widget;

import com.grihalok.app.R;

/** Horas Ahead, large: the hora now and the next 6. */
public class HoraLargeWidget extends HoraTilesWidget {
    @Override protected int layout() { return R.layout.w_hora_large; }
    @Override protected int cards() { return 6; }
    @Override protected boolean showHindi() { return true; }
    @Override protected boolean bigHero() { return true; }
}
