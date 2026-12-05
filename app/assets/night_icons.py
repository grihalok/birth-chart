"""Night (dark mode) launcher icons for Android, made from assets/icon-dark.png.

Run from app/ after `npx cap add android` and `npm run assets`. Writes mipmap-night-<density> folders next to
the light icons, with the same file names, so the adaptive icon XML picks them up when the phone is in dark mode.
"""
import os
from PIL import Image, ImageDraw

RES = "android/app/src/main/res"
BG = (21, 23, 28)                      # near black, the dark icon's own background
SIZES = {"ldpi": 36, "mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}

dark = Image.open("assets/icon-dark.png").convert("RGB")
for dpi, s in SIZES.items():
    out = os.path.join(RES, f"mipmap-night-{dpi}")
    os.makedirs(out, exist_ok=True)
    img = dark.resize((s, s), Image.LANCZOS)
    img.save(os.path.join(out, "ic_launcher_foreground.png"))
    Image.new("RGB", (s, s), BG).save(os.path.join(out, "ic_launcher_background.png"))
    for name, shape in (("ic_launcher.png", "square"), ("ic_launcher_round.png", "round")):   # Android 7 and older
        mask = Image.new("L", (s, s), 0)
        d = ImageDraw.Draw(mask)
        if shape == "round":
            d.ellipse((0, 0, s - 1, s - 1), fill=255)
        else:
            d.rounded_rectangle((0, 0, s - 1, s - 1), radius=round(s * 0.18), fill=255)
        icon = Image.new("RGBA", (s, s), (0, 0, 0, 0))
        icon.paste(img, (0, 0), mask)
        icon.save(os.path.join(out, name))
    print("wrote", out)
