"""Mobile regression suite. Run after build.py with Python Playwright installed."""
import argparse
import os
import shutil
from contextlib import contextmanager
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(os.environ.get("GD_ROOT", Path(__file__).resolve().parents[1])).resolve()


@contextmanager
def table(browser, width, height, *, win=False, offline=False, reduced=True):
    """Fresh storage per game. Route requests locally, even when testing the web build."""
    page = browser.new_page(
        viewport={"width": width, "height": height},
        is_mobile=True, has_touch=True,
        reduced_motion="reduce" if reduced else "no-preference",
    )
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))

    def serve(route):
        url = urlsplit(route.request.url)
        if url.hostname == "gd.test" and (not offline or url.path == "/GD-Battle-Royale.html"):
            if url.path == "/api/ranking":
                return route.fulfill(status=503, body="unavailable")
            file = (ROOT / url.path.lstrip("/")).resolve()
            if file.is_relative_to(ROOT) and file.is_file():
                return route.fulfill(path=file)
        errors.append("Unexpected request: " + route.request.url)
        route.abort()

    page.route("**/*", serve)
    # Only the input draws are fixed. The game rolls, scores and persists as in play.
    # Tables 3036 and 6024 have four and six HR questions respectively.
    page.add_init_script(f"""
        localStorage.setItem('gd5-mixOn','false');
        Math.random = () => {0.602401 if win else 0.303601};
    """)
    page.set_default_timeout(10_000)
    try:
        build = "GD-Battle-Royale.html" if offline else "index.html"
        page.goto(f"https://gd.test/{build}")
        page.evaluate("document.fonts.ready")
        page.evaluate("""twoVotes => {
            votes16 = () => twoVotes ? [2, 15].map(turn => ({
                turn, heart: byTurn16[turn - 1][0]
            })) : [];
        }""", win)
        tap(page, "[data-act=start]")
        page.wait_for_function("screenName === 'battle' && (game.busy || game.log.length)")
        assert page.evaluate("game.code") == ("6024" if win else "3036")
        yield page
        assert not errors, errors
    finally:
        page.context.close()


def tap(page, selector):
    button = page.locator(selector)
    expect(button).to_be_in_viewport(ratio=0.99)
    button.tap()


def settled(page, turn):
    page.wait_for_function("""n => screenName === 'battle' &&
        game.log.length === n && !game.busy && !game.paying""", arg=turn)
    assert not page.evaluate("!!game.queue")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")


AUTO_STOP = """() => { clearInterval(window.__stopper);
    window.__stopper = setInterval(() => { if (game?.stopWait) { const go = game.stopWait; game.stopWait = null; go() } }, 30) }"""


def reservations(page):
    # Cuts (書記, rivals, guests, barrages) are random. Keep them out of the queue timing checks.
    page.evaluate("pre11 = async () => {}; rare11 = () => false")
    # One turn takes three taps: the first starts the reels and stops the left column,
    # the next two stop the middle and right columns (user, 2026-12-17).
    page.locator(".arcade").evaluate("b => b.click()")
    page.wait_for_function("!!game.stopWait")
    assert page.evaluate("game.log.length") == 0
    expect(page.locator(".window.locked")).to_have_count(2)
    page.locator(".arcade").evaluate("b => b.click()")
    page.wait_for_function("!!game.stopWait && document.querySelectorAll('.window.locked').length === 4")
    assert page.evaluate("game.log.length") == 0
    page.locator(".arcade").evaluate("b => b.click()")
    settled(page, 1)
    expect(page.locator(".self-line p")).not_to_be_empty()
    # The rest of these checks are about the turn queue, so a helper takes the column stops.
    page.evaluate(AUTO_STOP)

    def reserve():
        # A steady thumb doesn't wait for the animated reels to settle between taps.
        rect = page.locator(".drive").bounding_box()
        x, y = rect["x"] + rect["width"] / 2, rect["y"] + rect["height"] / 2
        page.touchscreen.tap(x, y)
        page.wait_for_function("document.querySelector('.drive').textContent.trim() === '次を予約'", polling="raf")
        page.touchscreen.tap(x, y)
        assert page.evaluate("!!game.queue")

    reserve()
    tap(page, "[data-act=cancelQueue]")
    settled(page, 2)

    reserve()
    tap(page, "[data-act=details11]")
    expect(page.locator("dialog")).to_be_visible()
    assert not page.evaluate("!!game.queue")
    page.locator("dialog button[data-act=close]").first.tap()
    settled(page, 3)

    # Same right-thumb position for start, queue, and repeated taps. The Cancel
    # control must never replace a portion of the main touch target.
    rect = page.locator(".drive").bounding_box()
    x, y = rect["x"] + rect["width"] * .86, rect["y"] + rect["height"] / 2
    page.touchscreen.tap(x, y)
    page.wait_for_function("document.querySelector('.drive').textContent.trim() === '次を予約'", polling="raf")
    for _ in range(2):
        page.touchscreen.tap(x, y)
    assert page.evaluate("!!game.queue")
    page.locator(".arcade").evaluate("b => { for(let i=0;i<10;i++) b.click() }")
    settled(page, 5)  # Ten taps cannot start a sixth turn.

    # Leaving the page clears even an active reservation.
    reserve()
    page.evaluate("window.dispatchEvent(new Event('pagehide'))")
    settled(page, 6)
    # A dedicated skip button cannot count as an input for the next spin.
    page.evaluate("() => {Math.random = () => 0.01}")
    tap(page, ".drive")
    # Tap the actual hit target as soon as it appears. Locator.tap's stability
    # wait can outlive a short cut on a software renderer.
    x, y = page.wait_for_function("""() => {
        const el = document.querySelector('.skipScene:not([hidden])');
        if (!el) return false;
        const r = el.getBoundingClientRect();
        const x = r.x + r.width / 2, y = r.y + r.height / 2;
        return document.elementFromPoint(x, y) === el && [x, y];
    }""").json_value()
    page.touchscreen.tap(x, y)
    settled(page, 7)
    assert page.evaluate("game.log.at(-1).jackpot && game.boost === 2")
    expect(page.locator(".self-line p")).not_to_be_empty()


def vote(page, maximum):
    page.wait_for_function("screenName === 'mash' && game.mash")
    before = page.evaluate("game.score")
    assert page.evaluate("!game.mash.deadline && !game.mash.count && !game.queue")
    assert page.evaluate("game.voteCancelled") is maximum
    tap(page, ".smash")
    assert page.evaluate("game.mash.count") == 1
    if maximum:
        # Over-tap to check that the game caps and credits only once.
        page.evaluate("() => { for(let i=0;i<32;i++) game.mash.tap() }")
        assert page.evaluate("game.mash.count") == 28
        points = 40
    else:
        # Run these calls in one task so no frame can race the exact time boundary.
        page.evaluate("""() => {
            const m = game.mash;
            try {
                performance.now = () => m.deadline - 1;
                m.tap();
                performance.now = () => m.deadline;
                m.tap();
                m.tap();
            } finally { delete performance.now }
        }""")
        assert page.evaluate("game.mash.count") == 2
        points = 2
    assert page.evaluate("game.score") == before + points


def complete(page, win):
    code = page.evaluate("game.code")
    page.evaluate(AUTO_STOP)
    for turn in range(1, 16):
        if win and turn == 2:
            # Interrupt a live reservation. The vote must start at zero.
            rect = page.locator(".drive").bounding_box()
            page.touchscreen.tap(rect["x"] + rect["width"] / 2, rect["y"] + rect["height"] / 2)
            page.wait_for_function("document.querySelector('.drive').textContent.trim() === '次を予約'", polling="raf")
            page.touchscreen.tap(rect["x"] + rect["width"] / 2, rect["y"] + rect["height"] / 2)
            assert page.evaluate("!!game.queue")
        elif turn != 1:
            tap(page, ".drive")
        if turn == 15:
            assert page.evaluate("!game.reservable && !game.queue")
        if win and turn in (2, 15):
            vote(page, maximum=turn == 2)
        if turn < 15:
            settled(page, turn)
    # Too far below the bar even with half the HR maximum: HR is skipped (user, 2026-12-17).
    questions = 6 if win else 0
    if win:
        page.wait_for_function("screenName === 'exam11'")
        assert page.evaluate("game.agenda.length") == questions
    else:
        page.wait_for_function("screenName === 'lone9'")
        assert page.evaluate("game.cut && !game.exScore && game.score + HRMAX11 / 2 < game.target")
    assert page.evaluate("game.totalBonus") == (42 if win else 0)
    assert page.evaluate("game.log.length") == 15
    assert not page.evaluate("!!game.queue")

    for k in range(questions):
        # The reels answer by themselves once the question is shown.
        page.wait_for_function("k => game.exam.k === k && game.exam.done && game.exam.ready", arg=k)
        assert page.evaluate("game.exam.k") == k
        assert page.evaluate("""game.score === game.totalBonus + game.exScore +
            game.log.reduce((sum, hit) => sum + hit.points, 0)""")
        tap(page, "[data-act=exTap11]")

    if win:
        page.wait_for_function("screenName === 'offers'")
        expect(page.locator("[data-act=pick9]")).to_have_count(6)
        confirm = page.locator("[data-act=accept9]")
        expect(confirm).to_be_disabled()
        for i in (0, 1):
            page.locator(f"[data-act=pick9][data-id='{i}']").tap()
            assert page.evaluate("screenName === 'offers' && !records.length")
        expect(confirm).to_be_enabled()
        confirm.tap()
        tap(page, "[data-act=sheet9]")
    else:
        # One entry-level firm survives out of six; a tap opens the result.
        page.wait_for_function("screenName === 'lone9' && game.lone")
        expect(page.locator(".lone9 .candidates9 button")).to_have_count(6)
        expect(page.locator(".lone9 .keep9")).to_have_count(1)
        tap(page, ".lone9 .next9")

    page.wait_for_function("screenName === 'result'")
    assert page.evaluate("game.result.pass") is win
    # These totals also cover the awakening, FEVER, and HR weighting rules.
    if win:
        assert page.evaluate("game.result.score") == 1367
    else:
        # No HR points: the score is the 15 turns alone.
        assert page.evaluate("game.result.score === game.log.reduce((sum, hit) => sum + hit.points, 0) + game.totalBonus")
    assert page.evaluate("read('plays',0) === 1 && read('records',[]).length === 1")
    if win:
        assert page.evaluate("game.result.firm === game.offers[1].id")
        assert page.evaluate("read('offerBook9',[]).length") == 6
    # Even with the rankings service unavailable, a single tap restarts the same table,
    # opening with the big お題 reveal (user, 2026-12-18), then one tap plays the first turn.
    tap(page, "[data-act=again]")
    page.wait_for_function("screenName === 'topic18'")
    page.wait_for_function("screenName === 'battle' && !game.busy", timeout=15000)
    page.locator(".arcade").evaluate("b => b.click()")
    settled(page, 1)
    assert page.evaluate("game.code") == code
    assert page.evaluate("read('plays',0)") == 1


def main():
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
            reservations(page)
        print("OK 375x667: queue, cancellation, details, repeated input, pagehide, skip")
        with table(browser, 320, 568, offline=True) as page:
            settled(page, 1)
            tap(page, ".drive")
            settled(page, 2)
        print("OK 320x568: standalone, reduced motion")
        for win, width, height in [(False, 375, 667), (True, 390, 844)]:
            with table(browser, width, height, win=win) as page:
                complete(page, win)
            print(f"OK {width}x{height}: {'pass' if win else 'fail'}, replay")
        browser.close()


if __name__ == "__main__":
    main()
