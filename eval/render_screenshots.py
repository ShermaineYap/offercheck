"""Render each real test message as a phone chat screenshot (light and dark mode).

Placeholders such as [phone] are filled with realistic but invented values, the way a
victim's screenshot would look. Output: eval/out/screens/<id>_<style>.png and
eval/out/filled.json (id -> filled text). Added during LaunchPad Hacks.

    python3 eval/render_screenshots.py
"""
import html, json, random, pathlib
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "eval" / "out"
(OUT / "screens").mkdir(parents=True, exist_ok=True)

rng = random.Random(7)


def fake_phone():
    return f"01{rng.choice('0234679')}-{rng.randint(200, 999)} {rng.randint(1000, 9999)}"


FILL = {
    "[phone]": fake_phone,
    "[name]": lambda: rng.choice(["Siti", "Amanda", "Jason", "Nurul"]),
    "[surname]": lambda: rng.choice(["Tan", "Lim", "Wong"]),
    "[company]": lambda: "Global Digital Sdn Bhd",
    "[email]": lambda: "hr.recruit2024@gmail.com",
    "[link]": lambda: "https://bit.ly/3xYz9Qa",
    "[account]": lambda: "Maybank 1640 2233 4455",
    "[channel]": lambda: "t.me/kerjaonline88",
}


def fill(text):
    for ph, f in FILL.items():
        while ph in text:
            text = text.replace(ph, f(), 1)
    return text


def load():
    rows = []
    for name in ["test_scam_real.jsonl", "test_genuine_lowyat.jsonl", "test_genuine_maukerja.jsonl"]:
        for line in open(ROOT / "data" / name):
            if line.strip():
                rows.append(json.loads(line))
    return rows


STYLES = {
    "light": dict(bg="#efe7de", bubble="#ffffff", ink="#111b21", meta="#667781", bar="#008069", bartext="#fff"),
    "dark": dict(bg="#0b141a", bubble="#202c33", ink="#e9edef", meta="#8696a0", bar="#202c33", bartext="#e9edef"),
}


def page_html(text, s, sender):
    body = html.escape(text).replace("\n", "<br>")
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
    body{{margin:0;background:{s['bg']};font-family:'Roboto','Noto Sans','DejaVu Sans',sans-serif;}}
    .status{{background:{s['bar']};color:{s['bartext']};font-size:13px;padding:4px 14px;display:flex;justify-content:space-between}}
    .head{{background:{s['bar']};color:{s['bartext']};padding:10px 14px;font-size:17px;font-weight:600}}
    .day{{text-align:center;margin:12px auto;font-size:12px;color:{s['meta']}}}
    .b{{background:{s['bubble']};color:{s['ink']};margin:6px 54px 12px 10px;padding:7px 9px 6px;border-radius:0 8px 8px 8px;
        font-size:15px;line-height:20px;word-wrap:break-word;box-shadow:0 1px .5px rgba(0,0,0,.13)}}
    .t{{float:right;margin:6px 0 -4px 10px;font-size:11px;color:{s['meta']}}}
    </style></head><body>
    <div class="status"><span>10:41</span><span>4G 87%</span></div>
    <div class="head">{sender}</div>
    <div class="day">Today</div>
    <div class="b">{body}<span class="t">10:42 pm</span></div>
    </body></html>"""


def main():
    rows = load()
    filled = {}
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2)
        page = ctx.new_page()
        for r in rows:
            t = fill(r["text"])
            sender = "+60 " + fake_phone()[1:]  # unknown sender, as WhatsApp shows it
            filled[r["id"]] = t
            for style, s in STYLES.items():
                page.set_content(page_html(t, s, sender))
                page.screenshot(path=str(OUT / "screens" / f"{r['id']}_{style}.png"), full_page=True)
        browser.close()
    json.dump(filled, open(OUT / "filled.json", "w"), ensure_ascii=False, indent=1)
    print(f"rendered {len(rows) * len(STYLES)} screenshots for {len(rows)} messages")


if __name__ == "__main__":
    main()
