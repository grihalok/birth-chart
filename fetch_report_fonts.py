"""Fetch the fonts for the branded PDF report at build time.

The fonts are the Fontsource 5.3.0 packages (SIL Open Font Licence) of Cinzel,
Cormorant Garamond and Noto Serif Devanagari, downloaded from the npm registry
and checked against fixed SHA-256 hashes. The gold logo is unpacked from
report_logo.py. Everything lands in report_fonts/, where report.py reads it.
"""
import base64, hashlib, io, os, tarfile, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "report_fonts")
VERSION = "5.3.0"
PACKAGES = {"cinzel": "Cinzel", "cormorant-garamond": "Cormorant-Garamond", "noto-serif-devanagari": "Noto-Serif-Devanagari"}
FONTS = {
    "cinzel-latin-400-normal.woff2": "b873cdd90d6bd9ca4793c805b4175abfae00b3611ee8afccf63067133dcf1217",
    "cinzel-latin-600-normal.woff2": "61efc27ceb7d08bb841652fa8979c0b6833b92548b7f9544c07968a6c02f28e4",
    "cinzel-latin-700-normal.woff2": "8efa224fe70fef188a39c095e218b81fd31061809f2752537e33a9ec7b9c2263",
    "cormorant-garamond-latin-400-italic.woff2": "e48e58027030df56869b795ca6f19b7012158275f7ad7cde1900b4a0b68d02e2",
    "cormorant-garamond-latin-400-normal.woff2": "8048ac209bec741e1c29cd0cfac5aac1c0c2ba8c3ddbd4a58fa9bd92ef5c63c2",
    "cormorant-garamond-latin-500-italic.woff2": "4fb55a7a6d564d428061fe12c82c896264bcc8b7f0b52840bf88e0db5b91256f",
    "cormorant-garamond-latin-500-normal.woff2": "8197bf53615ddc8c423f444c7f0eec63b7fa0ba093fcfbec60dfdd28429b0fc8",
    "cormorant-garamond-latin-600-italic.woff2": "0b6719b25266b8f7f0b48e84eb8094db8d243c5b089a5fa48d350bc93f57127b",
    "cormorant-garamond-latin-600-normal.woff2": "ae062b6d5ae308e7edf61b28b07b9984bbb6e961b1f34d9b2c2f4389c33f21ea",
    "cormorant-garamond-latin-ext-400-italic.woff2": "96ec6109d044a8f2b279937499923fc0435db3e6bd91ce4cb1fd806d566378b9",
    "cormorant-garamond-latin-ext-400-normal.woff2": "375a088756d1cb10eb91a9a7de18ad5e9858689abe76496dd78e560fef0bbebb",
    "cormorant-garamond-latin-ext-500-italic.woff2": "e4078de1cff9d0f515515d83cc4ecb8a1ddbaaa86b580bfbcee403d17980b1ed",
    "cormorant-garamond-latin-ext-500-normal.woff2": "3de1b0f23516d8ff77cc1a5af88b6c19037a375ec52729a8a5633998f58aa609",
    "cormorant-garamond-latin-ext-600-italic.woff2": "b367d9fced0c6964c5e7deeeb323e0d12ddc7ddc1b406e3c190724c0c71eacb4",
    "cormorant-garamond-latin-ext-600-normal.woff2": "4993f7f4feb5e31d94f54e3b11428337a06f0c8c8d9ffef331aabd7e6a81b4c8",
    "noto-serif-devanagari-devanagari-400-normal.woff2": "e64b3b73131abb4074d4b22453bffe54fe8973fa0ea98a32504570df647b2a0a",
    "noto-serif-devanagari-devanagari-600-normal.woff2": "dca1efd8f011a40f54da5b6e6bf8afdbac8281bd7bbeff9ce7da14f157e37c17"
}


def main():
    os.makedirs(OUT, exist_ok=True)
    for pkg, lic in PACKAGES.items():
        url = f"https://registry.npmjs.org/@fontsource/{pkg}/-/{pkg}-{VERSION}.tgz"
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
