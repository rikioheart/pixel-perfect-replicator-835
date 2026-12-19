"""Essai du 19/12 (écran + API) : rattachement facultatif d'une écriture réglée du grand livre à un projet ou une tâche.
Session : compte fictif Bureau temporaire ; ne touche que les fiches fictives bbbbbbbb-1950-… créées puis supprimées par la recette."""
import asyncio, json, requests
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context
SHOTS = Path(__file__).parent / "screenshots"; SHOTS.mkdir(exist_ok=True)
expect.set_options(timeout=15_000)
B = 'http://localhost:8080'
P = 'bbbbbbbb-1950-4000-8000-000000000001'; T1 = 'bbbbbbbb-1950-4000-8000-000000000002'; T2 = 'bbbbbbbb-1950-4000-8000-000000000003'
E1 = 'bbbbbbbb-1950-4000-8000-000000000011'; E2 = 'bbbbbbbb-1950-4000-8000-000000000012'
def find(o, k):
    if isinstance(o, dict):
        if isinstance(o.get(k), str): return o[k]
        o = list(o.values())
    if isinstance(o, str):
        try: return find(json.loads(o), k)
        except Exception: return None
    if isinstance(o, list):
        for v in o:
            r = find(v, k)
            if r: return r
tok = find(json.load(open('/root/.cache/lovable-auth/session.json')), 'access_token')
U = 'https://kmwkrtioymorrrbyyvkz.supabase.co/rest/v1/'
KEY = 'sb_publishable_uJR69sEH-cH_gB5htRTI8Q_fF02ZGQG'
H = {'apikey': KEY, 'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json', 'Prefer': 'return=representation'}
def ok(label, cond, detail=''):
    print(('OK ' if cond else 'ECHEC ') + label, '' if cond else detail)
    if not cond: raise SystemExit(1)
def entry(i):
    r = requests.get(U + f'finance_entries?id=eq.{i}&select=task_id,project_id,status', headers=H).json()
    return r[0] if r else None
def patch(i, body): return requests.patch(U + f'finance_entries?id=eq.{i}', headers=H, json=body)
async def overflow(page): return await page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")

async def run(p, width, height):
    browser = await p.chromium.launch(headless=True)
    ctx = await signed_in_context(browser, viewport={"width": width, "height": height}, timezone_id="Europe/Paris")
    page = await ctx.new_page()
    page.on("pageerror", lambda e: print("PAGEERROR:", e))
    try:
        await page.goto(f"{B}/admin/suivi-financier", wait_until="domcontentloaded")
        paid = page.get_by_role("row").filter(has_text="41.37 €")
        due = page.get_by_role("row").filter(has_text="12.34 €")
        await expect(paid).to_be_visible()
        await expect(due).to_be_visible()
        await expect(due.get_by_role("button", name="Rattacher à un projet ou une tâche")).to_have_count(0)
        print(f"OK [{width}] écriture « à payer » : pas de rattachement proposé")
        await paid.get_by_role("button", name="Rattacher à un projet ou une tâche", exact=True).click()
        dlg = page.get_by_role("dialog")
        await expect(dlg.get_by_text("ce lien est facultatif")).to_be_visible()
        await dlg.get_by_label("Tâche (facultatif)").select_option(label="Essai fictif tâche de projet 1950")
        await expect(dlg.get_by_label("Projet (facultatif)")).to_have_value(P)
        box = await dlg.bounding_box()
        ok(f"[{width}] la fenêtre tient dans l'écran", box['x'] >= 0 and box['x'] + box['width'] <= width + 1, str(box))
        await dlg.screenshot(path=str(SHOTS / f"dialog_{width}.png"))
        await dlg.get_by_role("button", name="Enregistrer", exact=True).click()
        await expect(page.get_by_text("Écriture rattachée.")).to_be_visible()
        await expect(paid.get_by_text("Tâche : Essai fictif tâche de projet 1950")).to_be_visible()
        ok(f"[{width}] tâche de projet enregistrée avec son projet", entry(E1) == {'task_id': T1, 'project_id': P, 'status': 'PAYE'}, str(entry(E1)))
        await paid.screenshot(path=str(SHOTS / f"row_linked_{width}.png"))

        await paid.get_by_role("button", name="Modifier le rattachement", exact=True).click()
        await dlg.get_by_label("Projet (facultatif)").select_option(label="Aucun")
        await expect(dlg.get_by_label("Tâche (facultatif)")).to_have_value("")
        await dlg.get_by_role("button", name="Enregistrer", exact=True).click()
        await expect(page.get_by_text("Rattachement retiré.")).to_be_visible()
        await expect(paid.get_by_role("button", name="Rattacher à un projet ou une tâche", exact=True)).to_be_visible()
        ok(f"[{width}] rattachement retiré : l'écriture reste, sans lien", entry(E1) == {'task_id': None, 'project_id': None, 'status': 'PAYE'}, str(entry(E1)))

        await paid.get_by_role("button", name="Rattacher à un projet ou une tâche", exact=True).click()
        await dlg.get_by_label("Tâche (facultatif)").select_option(label="Essai fictif tâche hors projet 1950")
        await expect(dlg.get_by_label("Projet (facultatif)")).to_have_value("")
        await dlg.get_by_role("button", name="Enregistrer", exact=True).click()
        await expect(paid.get_by_text("Tâche : Essai fictif tâche hors projet 1950")).to_be_visible()
        ok(f"[{width}] tâche hors projet : aucun projet imposé", entry(E1) == {'task_id': T2, 'project_id': None, 'status': 'PAYE'}, str(entry(E1)))
        ok(f"[{width}] pas de débordement horizontal de la page", not await overflow(page))
        await page.screenshot(path=str(SHOTS / f"page_{width}.png"))
        r = patch(E1, {'task_id': None, 'project_id': None}); ok(f"[{width}] remise à zéro", r.status_code == 200, r.text)
    except Exception:
        print("FAILED at", page.url)
        print(await page.locator("body").aria_snapshot())
        await page.screenshot(path=str(SHOTS / "failure.png"))
        raise
    await browser.close()

async def main():
    ok("départ : écriture payée sans lien", entry(E1) == {'task_id': None, 'project_id': None, 'status': 'PAYE'}, str(entry(E1)))
    # Règle en base : une tâche de projet entraîne son projet, même si l'appel ne le dit pas ou dit autre chose.
    r = patch(E2, {'task_id': T1}); ok("API : tâche seule envoyée", r.status_code == 200, r.text)
    ok("base : le projet de la tâche est repris", entry(E2)['project_id'] == P, str(entry(E2)))
    r = patch(E2, {'task_id': None, 'project_id': None}); ok("API : lien retiré", r.status_code == 200 and entry(E2)['task_id'] is None, r.text)
    anon = requests.get(U + f'finance_entries?id=eq.{E1}&select=id', headers={'apikey': KEY})
    ok("sans connexion : écriture invisible", anon.status_code in (200, 401) and (anon.status_code == 401 or anon.json() == []), anon.text)
    anon_w = requests.patch(U + f'finance_entries?id=eq.{E1}', headers={'apikey': KEY, 'Content-Type': 'application/json', 'Prefer': 'return=representation'}, json={'task_id': T1})
    ok("sans connexion : rattachement refusé", entry(E1)['task_id'] is None, anon_w.text)
    async with async_playwright() as p:
        await run(p, 1280, 1800)
        await run(p, 390, 844)
    print("TOUT OK")

asyncio.run(main())
