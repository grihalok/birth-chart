package com.grihalok.app.widget;

import com.grihalok.app.R;

/** Horas Ahead, medium: the hora now and the next 4. */
public class HoraMediumWidget extends HoraTilesWidget {
    @Override protected int layout() { return R.layout.w_hora_medium; }
    @Override protected int cards() { return 4; }
}
