"""Smoke test (about 10 s): opens the app on an iPad and a desktop, switches modes, opens every panel and pop-up,
and fails on any JavaScript error. Also checks that every file in css/, js/ and icons/ is listed in sw.js.
Run it after every change: `python3 tests/smoke.py`"""
import asyncio, os, re, sys
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
URL = "file://" + os.path.join(ROOT, "index.html")
FAILS = []

# fake Supabase so the sign-in UI and sync code run without the network
SB_STUB = """window.supabase={createClient(){return{auth:{onAuthStateChange(){return{data:{}}},getSession(){return Promise.resolve({data:{}})},
signInWithPassword(){return Promise.resolve({})},signOut(){return Promise.resolve({})}},from(){return{select(){return{eq(){return{maybeSingle(){return Promise.resolve({data:null})}}}}},upsert(){return Promise.resolve({})}}}}}};"""

def check_sw():
    sw = open(os.path.join(ROOT, "sw.js")).read()
    for d in ["css", "js", "icons"]:
        for f in os.listdir(os.path.join(ROOT, d)):
            if f.endswith((".css", ".js", ".png")) and f"'{d}/{f}'" not in sw:
                FAILS.append(f"sw.js SHELL is missing {d}/{f}")
    html = open(os.path.join(ROOT, "index.html")).read()
    for src in re.findall(r'src="(js/[^"]+)"', html):
        if not os.path.exists(os.path.join(ROOT, src)):
            FAILS.append(f"index.html loads {src}, which doesn't exist")

async def run(b, tag, opts):
    ctx = await b.new_context(**opts)
    pg = await ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and m.location.get("url", "").startswith("file") and "integrity" not in m.text and errs.append("console: " + m.text))
    await pg.route("**/supabase.js", lambda r: r.fulfill(body=SB_STUB, content_type="application/javascript"))
    await pg.goto(URL)
    await pg.wait_for_timeout(400)
    if errs: FAILS.append(f"[{tag}] while starting: {errs[:2]}")
    await pg.evaluate(SB_STUB + "initSync()")

    async def step(name, js, wait=350):
        n = len(errs)
        try:
            await pg.evaluate(js)
            await pg.wait_for_timeout(wait)
        except Exception as e:
            errs.append(str(e).split("\n")[0])
        ok = len(errs) == n
        if not ok: FAILS.append(f"[{tag}] {name}: {errs[n:][:2]}")
        print(f"{'ok  ' if ok else 'FAIL'} [{tag}] {name}", flush=True)

    click = lambda i: f"document.getElementById('{i}').click()"
    await step("clock mode", click("tabClock"))
    await step("pomodoro mode", click("tabPomo"))
    await step("start timer", click("btnPlay"), 1300)
    await step("pause timer", click("btnPlay"))
    await step("skip", click("btnSkip"))
    await step("reset", click("btnReset"))
    await step("settings panel", click("btnSettings"))
    await step("every theme", "document.querySelectorAll('#themes button').forEach(b=>b.click())")
    await step("every toggle twice", "document.querySelectorAll('.tog').forEach(t=>{t.click();t.click()})")
    await step("close settings", click("btnClose"))
    await step("stats panel", click("btnStats"))
    await step("add subject", "document.getElementById('addSubjInput').value='CCNA';document.getElementById('addSubjBtn').click()")
    await step("exam date pop-up", "document.querySelector('#mySubj .nm').click()")
    await step("save exam date", "document.getElementById('examDate').value='2030-01-15';document.getElementById('examSave').click()")
    await step("sign-in pop-up", click("btnSync"))
    await step("close sign-in", click("aCancel"))
    await step("subject picker", click("btnClose") + ";" + click("btnSubj"))
    await step("pick subject", "document.querySelector('#subjChips button').click()")
    if not await pg.evaluate("document.getElementById('clock').children.length"):
        FAILS.append(f"[{tag}] the flip cards are missing")
    await ctx.close()

async def main():
    check_sw()
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await run(b, "IPAD", dict(viewport={"width": 820, "height": 1180}, is_mobile=True, has_touch=True))
        await run(b, "DESKTOP", dict(viewport={"width": 1440, "height": 900}))
        await b.close()
    if FAILS:
        print("\nFAILED:\n- " + "\n- ".join(FAILS)); sys.exit(1)
    print("\nAll smoke checks passed.")

asyncio.run(main())
