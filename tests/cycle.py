"""Fresh-cycle test: after a long gap, the next session starts again at Focus 1 (Ijaz's bug from Dec 1, 2026:
3 sessions yesterday + 1 today gave a 15-min long break). Run: `python3 tests/cycle.py`"""
import asyncio, json, os, sys, time
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "file://" + os.path.join(ROOT, "index.html")
FAILS = []
H = 3600_000

async def case(b, name, pomo, log, expect_phase, expect_done, settings=None):
    pg = await (await b.new_context()).new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(URL)
    st = {"mode": "pomo", "askNotes": False, **(settings or {})}
    await pg.evaluate(f"""localStorage.setItem('flip.settings', JSON.stringify({json.dumps(st)}));
        localStorage.setItem('flip.pomo', JSON.stringify({json.dumps(pomo)}));
        localStorage.setItem('flip.log', JSON.stringify({json.dumps(log)}));""")
    await pg.reload()
    await pg.wait_for_timeout(500)
    p = await pg.evaluate("JSON.parse(localStorage.getItem('flip.pomo'))")
    label = await pg.inner_text("#labelText")
    ok = p["phase"] == expect_phase and p["done"] == expect_done and not errs
    if not ok: FAILS.append(f"{name}: got phase={p['phase']} done={p['done']} label='{label}' errs={errs[:1]}")
    print(f"{'ok  ' if ok else 'FAIL'} {name} → {label}")
    return pg, p

async def main():
    now = int(time.time() * 1000)
    yesterday = [{"id": f"y{i}", "t": now - 20 * H + i * 1800_000, "s": 1500, "subj": "", "m": now - 20 * H} for i in range(3)]
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # 1. Ijaz's case: 3 focus sessions yesterday, focus waiting (old saved state has no lastActive)
        pg, _ = await case(b, "next day, old save without lastActive", {"phase": "focus", "running": False, "remain": 1500_000, "endAt": 0, "done": 3, "sessDur": 1500_000}, yesterday, "focus", 0)
        # finishing today's first session must give a SHORT break
        await pg.evaluate("""(()=>{const s=JSON.parse(localStorage.getItem('flip.pomo'));s.remain=2000;s.sessDur=1500000;localStorage.setItem('flip.pomo',JSON.stringify(s))})()""")
        await pg.reload(); await pg.wait_for_timeout(300)
        await pg.click("#btnPlay"); await pg.wait_for_timeout(3000)
        ph = await pg.evaluate("JSON.parse(localStorage.getItem('flip.pomo')).phase")
        if ph != "short": FAILS.append(f"first session of the day should give a short break, got {ph}")
        print(f"{'ok  ' if ph == 'short' else 'FAIL'} first session today → {ph} break")
        # 2. a break left waiting for 3 hours → back to Focus 1
        await case(b, "break waiting 3h", {"phase": "short", "running": False, "remain": 300_000, "done": 2, "lastActive": now - 3 * H}, yesterday, "focus", 0)
        # 3. short pause (20 min) keeps the cycle
        await case(b, "20-min gap keeps cycle", {"phase": "focus", "running": False, "remain": 1500_000, "done": 2, "lastActive": now - 20 * 60_000}, [], "focus", 2)
        # 4. timer that ended long ago while the app was closed: logged quietly, fresh cycle
        pg, _ = await case(b, "running timer ended 5h ago", {"phase": "focus", "running": True, "endAt": now - 5 * H, "remain": 0, "done": 1, "sessDur": 1500_000, "lastActive": now - 5.5 * H}, [], "focus", 0)
        n = await pg.evaluate("JSON.parse(localStorage.getItem('flip.log')).length")
        if n != 1: FAILS.append(f"the session that finished while closed should be logged once, got {n}")
        print(f"{'ok  ' if n == 1 else 'FAIL'} that finished session was logged ({n})")
        # 5. the setting: 4h threshold keeps a 3h-old cycle
        await case(b, "setting 4h keeps 3h gap", {"phase": "focus", "running": False, "remain": 1500_000, "done": 2, "lastActive": now - 3 * H}, [], "focus", 2, {"cycleReset": 240})
        await b.close()
    if FAILS:
        print("\nFAILED:\n- " + "\n- ".join(FAILS)); sys.exit(1)
    print("\nAll cycle checks passed.")

asyncio.run(main())
