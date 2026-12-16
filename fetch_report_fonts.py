"""Fetch the fonts for the branded PDF report at build time.

The fonts are the Fontsource packages (5.3.0; Inter and Libre Caslon Text 5.3.1) (SIL Open Font Licence) of Cinzel,
Noto Serif Devanagari, Inter and Libre Caslon Text, downloaded from the npm registry
and checked against fixed SHA-256 hashes. The gold logo is unpacked from
report_logo.py. Everything lands in report_fonts/, where report.py reads it.
"""
import base64, hashlib, io, os, tarfile, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "report_fonts")
VERSION = "5.3.0"
PACKAGES = {"cinzel": "Cinzel", "noto-serif-devanagari": "Noto-Serif-Devanagari", "inter": "Inter", "libre-caslon-text": "Libre-Caslon-Text"}
VERSIONS = {"inter": "5.3.1", "libre-caslon-text": "5.3.1"}   # the rest are VERSION
FONTS = {
    "inter-latin-400-normal.woff2": "8909904ab6c872eb994093482a88a28eca2cd95912d7b6fecd72103b0dc07edc",
    "inter-latin-500-normal.woff2": "f3779f1efccc4bdcdf9c0a02ab95bf6bd092ed09c48c08cedc725889edd1d19f",
    "inter-latin-600-normal.woff2": "f9a06e79cd3a2a20951c0f0e28f66dd0e6d3fda73911d640a2125c8fcb78f21a",
    "inter-latin-700-normal.woff2": "6f56409fd3d64bb85f7d070bce20749db2d66b6d63cec586cc22d1c761be2491",
    "inter-latin-ext-400-normal.woff2": "6744a7f509ebc6ab220a6cd4ea77e898adf014f03d88dcda5d45d8a9feefb4e9",
    "inter-latin-ext-600-normal.woff2": "e4bdf67b0cd15ca9e184509275be95db942195d3cc2b17f6a0452f2adf75d0bf",
    "libre-caslon-text-latin-400-normal.woff2": "29310efc1007f608549e29ff78fa5ce8dffe0c1aa82c21b082d1de9dfc7334f0",
    "libre-caslon-text-latin-700-normal.woff2": "2819c345e64c715cc4235a5e9c3576351d28b4c0bbbeb934fcbd50ceab0406a0",
    "libre-caslon-text-latin-400-italic.woff2": "20eac03c053229ce982a337fce41f12e42e18d33c4e29d8e89188ef4fa970425",
    "libre-caslon-text-latin-ext-400-normal.woff2": "1b7053f56e3ae7f7527b08be8bf69ebd0a2a9663b98d88f572e07981a37a7aad",
    "libre-caslon-text-latin-ext-700-normal.woff2": "507327bd415523f851809be56821c3797fdb3a5e8300d96c4cc7a444c6efb9fa",
    "cinzel-latin-400-normal.woff2": "b873cdd90d6bd9ca4793c805b4175abfae00b3611ee8afccf63067133dcf1217",
    "cinzel-latin-600-normal.woff2": "61efc27ceb7d08bb841652fa8979c0b6833b92548b7f9544c07968a6c02f28e4",
    "cinzel-latin-700-normal.woff2": "8efa224fe70fef188a39c095e218b81fd31061809f2752537e33a9ec7b9c2263",
    "noto-serif-devanagari-devanagari-400-normal.woff2": "e64b3b73131abb4074d4b22453bffe54fe8973fa0ea98a32504570df647b2a0a",
    "noto-serif-devanagari-devanagari-600-normal.woff2": "dca1efd8f011a40f54da5b6e6bf8afdbac8281bd7bbeff9ce7da14f157e37c17"
}


def main():
    os.makedirs(OUT, exist_ok=True)
    for pkg, lic in PACKAGES.items():
        ver = VERSIONS.get(pkg, VERSION)
        url = f"https://registry.npmjs.org/@fontsource/{pkg}/-/{pkg}-{ver}.tgz"
        with urllib.request.urlopen(url, timeout=60) as r:
            data = r.read()
        with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as tar:
            for m in tar.getmembers():
                name = os.path.basename(m.name)
                if name in FONTS:
                    blob = tar.extractfile(m).read()
                    if hashlib.sha256(blob).hexdigest() != FONTS[name]:
                        raise SystemExit(f"hash mismatch for {name}")
                    with open(os.path.join(OUT, name), "wb") as f:
                        f.write(blob)
                elif name == "LICENSE" and m.name.count("/") == 1:
                    with open(os.path.join(OUT, f"OFL-{lic}.txt"), "wb") as f:
                        f.write(tar.extractfile(m).read())
    missing = [n for n in FONTS if not os.path.exists(os.path.join(OUT, n))]
    if missing:
        raise SystemExit(f"fonts missing: {missing}")
    from report_logo import LOGO_PNG_B64
    with open(os.path.join(OUT, "griha-lok-logo.png"), "wb") as f:
        f.write(base64.b64decode(LOGO_PNG_B64))
    print(f"report fonts ready: {len(FONTS)} fonts and the logo")


if __name__ == "__main__":
    main()
