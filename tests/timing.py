"""Sample click-to-DOM delays with animated reels and no networking."""
import argparse
import os
import shutil
from statistics import median

from mobile import settled, sync_playwright, table, tap

# Capture a click before dispatch. A queued spin is identified when the next
# set of moving reels replaces the answer, since there is no intervening click.
OBSERVER = """() => {
    window.samples = [];
    let start, ticks;
    document.addEventListener('click', e => {
        if (e.target.closest('.start, .drive') && !game?.busy) {
            start = performance.now();
            ticks = [];
        }
    }, true);
    new MutationObserver(() => {
        if (!ticks || screenName !== 'battle') return;
        const ms = Math.round(performance.now() - start);
        if (!ticks.length && document.querySelector('.rollingStrip')) ticks.push(ms);
        if (ticks.length === 1 && document.querySelector('.answered')) ticks.push(ms);
        if (ticks.length !== 2) return;
        const queued = !!document.querySelector('.rollingStrip');
        if (!queued && document.querySelector('.drive').disabled) return;
        const last = game.log.at(-1);
        const n = game.log.length;
        const kind = queued ? 'queued' : n === 1 ? 'start' : n % 5 === 0 ? 'agreement' :
            last.awaken || last.jackpot ? 'special' : 'normal';
        samples.push([kind, ...ticks, ms]);
        ticks = null;
    }).observe(document.getElementById('app'), {childList:true, attributes:true, subtree:true});
}"""


def measure(page):
    settled(page, 1)
    page.evaluate(OBSERVER)
    for _ in range(2):
        page.evaluate("home()")
        tap(page, ".start")
        settled(page, 1)
        for turn in range(2, 15):
            tap(page, ".drive")
            settled(page, turn)
    page.evaluate("home()")
    tap(page, ".start")
    settled(page, 1)
    rect = page.locator(".drive").bounding_box()
    for _ in range(2):
        page.touchscreen.tap(rect["x"] + rect["width"] / 2, rect["y"] + rect["height"] / 2)
    settled(page, 3)
    samples = page.evaluate("samples")
    normal = [row[1:] for row in samples if row[0] == "normal"]
    assert len(samples) == 30 and len(normal) == 20, samples
    print("ms from click: first moving strip, answer, next input or auto-spin")
    for kind in ("start", "agreement", "special", "queued"):
        print(kind, [row[1:] for row in samples if row[0] == kind])
    print("normal, min/median/max", [(min(x), median(x), max(x)) for x in zip(*normal)])
    passed = sum(a <= 100 and 800 <= b <= 1200 and c <= 1500 for a, b, c in normal)
    print(f"normal within target: {passed}/{len(normal)}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=("chromium", "webkit"), default="chromium")
    args = parser.parse_args()
    with sync_playwright() as pw:
        if args.browser == "webkit":
            browser = pw.webkit.launch()
        else:
            chrome = os.getenv("CHROMIUM_BIN") or shutil.which("chromium")
            browser = pw.chromium.launch(executable_path=chrome)
        print(args.browser, browser.version)
        with table(browser, 375, 667, reduced=False) as page:
            measure(page)
        browser.close()
