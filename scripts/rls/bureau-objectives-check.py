"""Essai du 20/12 (API + écran) : objectifs SMART du Bureau sur l'accueil.
Session : compte fictif temporaire. Ne touche que les fiches fictives bbbbbbbb-2012-… et celles qu'il crée lui-même.
Usage : check.py membre (avant le rôle Bureau) puis check.py bureau (après)."""
import asyncio, json, sys, requests
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context
SHOTS = Path(__file__).parent / "screenshots"; SHOTS.mkdir(exist_ok=True)
expect.set_options(timeout=15_000)
B = 'http://localhost:8080'
O = 'bbbbbbbb-2012-4000-8000-000000000001'; T = 'bbbbbbbb-2012-4000-8000-000000000002'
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
ANON = {'apikey': KEY, 'Content-Type': 'application/json', 'Prefer': 'return=representation'}
def ok(label, cond, detail=''):
    print(('OK ' if cond else 'ECHEC ') + label, '' if cond else detail)
    if not cond: raise SystemExit(1)

def refused(headers, who):
    r = requests.get(U + 'bureau_objectives?select=id', headers=headers)
    ok(f"{who} : aucun objectif lisible", r.status_code in (401, 403) or r.json() == [], r.text)
    r = requests.get(U + 'bureau_objective_links?select=id', headers=headers)
    ok(f"{who} : aucun lien lisible", r.status_code in (401, 403) or r.json() == [], r.text)
    r = requests.post(U + 'bureau_objectives', headers=headers, json={'bureau_function': 'SECRETARIAT', 'title': 'Essai fictif refusé 2012'})
    ok(f"{who} : création refusée", r.status_code in (401, 403), f"{r.status_code} {r.text}")
    r = requests.patch(U + f'bureau_objectives?id=eq.{O}', headers=headers, json={'status': 'DONE'})
    ok(f"{who} : modification sans effet", r.status_code in (401, 403) or r.json() == [], r.text)
    r = requests.delete(U + f'bureau_objectives?id=eq.{O}', headers=headers)
    ok(f"{who} : suppression sans effet", r.status_code in (401, 403) or r.json() == [], r.text)

async def overflow(page): return await page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")

async def member_screen(p):
    browser = await p.chromium.launch(headless=True)
    ctx = await signed_in_context(browser, viewport={"width": 1280, "height": 1800})
    page = await ctx.new_page()
    try:
        await page.goto(f"{B}/member", wait_until="domcontentloaded")
        await expect(page.get_by_role("button", name="Se déconnecter")).to_be_visible()
        await expect(page.get_by_role("heading", name="Objectifs du Bureau")).to_have_count(0)
        print("OK membre : pas de rubrique « Objectifs du Bureau » sur l'accueil")
    except Exception:
        print(await page.locator("body").aria_snapshot()); raise
    finally:
        await browser.close()

async def bureau_screen(p, width, height):
    browser = await p.chromium.launch(headless=True)
    ctx = await signed_in_context(browser, viewport={"width": width, "height": height})
    page = await ctx.new_page()
    page.on("pageerror", lambda e: print("PAGEERROR:", e))
    title = f"Essai fictif objectif créé {width}"
    try:
        await page.goto(f"{B}/member", wait_until="domcontentloaded")
        sec = page.get_by_role("region", name="Objectifs du Bureau")
        await expect(sec.get_by_text("Essai fictif objectif existant 2012")).to_be_visible()
        print(f"OK [{width}] rubrique visible avec l'objectif d'une autre fonction (Trésorier)")
        await sec.get_by_role("button", name="Nouvel objectif", exact=True).click()
        dlg = page.get_by_role("dialog")
        await expect(dlg.get_by_label("Fonction", exact=True)).to_have_value("PRESIDENCE")
        await dlg.get_by_label("Fonction", exact=True).select_option("SECRETARIAT")
        await dlg.get_by_label("Titre de l'objectif").fill(title)
        await dlg.get_by_label("Spécifique").fill("Publier le compte rendu de chaque réunion")
        await dlg.get_by_label("Mesurable").fill("100 % des comptes rendus sous 8 jours")
        await dlg.get_by_label("Type de fiche").select_option("task")
        await dlg.get_by_label("Fiche à relier").select_option(T)
        await dlg.get_by_role("button", name="Relier", exact=True).click()
        await expect(dlg.get_by_role("button", name="Retirer le lien Essai fictif tâche 2012", exact=True)).to_be_visible()
        box = await dlg.bounding_box()
        ok(f"[{width}] le panneau tient dans l'écran", box['x'] >= 0 and box['x'] + box['width'] <= width + 1, str(box))
        await dlg.get_by_role("button", name="Enregistrer", exact=True).click()
        await expect(page.get_by_text("Objectif enregistré.")).to_be_visible()
        card = sec.get_by_role("article").filter(has_text=title)
        await expect(card).to_be_visible()
        await expect(card.get_by_text("À préciser : Atteignable, Réaliste et utile, Temporel")).to_be_visible()
        await expect(card.get_by_role("link", name="Essai fictif tâche 2012")).to_be_visible()
        rows = requests.get(U + f'bureau_objectives?title=eq.{title}&select=id,bureau_function,status,created_by', headers=H).json()
        ok(f"[{width}] objectif enregistré pour le Secrétaire, à lancer", len(rows) == 1 and rows[0]['bureau_function'] == 'SECRETARIAT' and rows[0]['status'] == 'TODO', str(rows))
        oid = rows[0]['id']
        links = requests.get(U + f'bureau_objective_links?objective_id=eq.{oid}&select=entity_type,entity_id', headers=H).json()
        ok(f"[{width}] lien vers la tâche enregistré", links == [{'entity_type': 'task', 'entity_id': T}], str(links))
        # filtre par fonction
        await sec.get_by_label("Fonction", exact=True).select_option("TRESORERIE")
        await expect(card).to_have_count(0)
        await expect(sec.get_by_text("Essai fictif objectif existant 2012")).to_be_visible()
        await sec.get_by_label("Fonction", exact=True).select_option("ALL")
        print(f"OK [{width}] filtre par fonction")
        # kanban
        await sec.get_by_role("tab", name="Kanban").click()
        await expect(sec.get_by_role("heading", name="À lancer · 1")).to_be_visible()
        await expect(sec.get_by_role("heading", name="En pause · 1")).to_be_visible()
        await sec.screenshot(path=str(SHOTS / f"kanban_{width}.png"))
        # modifier : atteint, complet, lien retiré
        await sec.get_by_role("button", name=f"Modifier l'objectif {title}", exact=True).click()
        await dlg.get_by_label("Atteignable").fill("Avec le secrétaire et un relecteur")
        await dlg.get_by_label("Réaliste et utile").fill("Transparence envers les adhérents")
        await dlg.get_by_label("Temporel").fill("2027-06-30")
        await dlg.get_by_label("État").select_option("DONE")
        await dlg.get_by_role("button", name="Retirer le lien Essai fictif tâche 2012", exact=True).click()
        await dlg.get_by_role("button", name="Enregistrer", exact=True).click()
        await expect(sec.get_by_role("heading", name="Atteint · 1")).to_be_visible()
        await sec.get_by_role("tab", name="Liste").click()
        await expect(card.get_by_text("SMART complet")).to_be_visible()
        await expect(card.get_by_text("100 %", exact=True)).to_be_visible()
        await expect(card.get_by_role("link", name="Essai fictif tâche 2012")).to_have_count(0)
        row = requests.get(U + f'bureau_objectives?id=eq.{oid}&select=status,progress_percent,due_date', headers=H).json()[0]
        ok(f"[{width}] atteint = 100 %, échéance enregistrée", row == {'status': 'DONE', 'progress_percent': 100, 'due_date': '2027-06-30'}, str(row))
        ok(f"[{width}] lien retiré, tâche intacte", requests.get(U + f'bureau_objective_links?objective_id=eq.{oid}&select=id', headers=H).json() == [] and len(requests.get(U + f'tasks?id=eq.{T}&select=id', headers=H).json()) == 1)
        ok(f"[{width}] pas de débordement horizontal", not await overflow(page))
        await sec.screenshot(path=str(SHOTS / f"list_{width}.png"))
        # supprimer
        await card.get_by_role("button", name=f"Modifier l'objectif {title}", exact=True).click()
        await dlg.get_by_role("button", name="Supprimer l'objectif", exact=True).click()
        await dlg.get_by_role("button", name="Supprimer", exact=True).click()
        await expect(page.get_by_text("Objectif supprimé.")).to_be_visible()
        await expect(card).to_have_count(0)
        ok(f"[{width}] objectif supprimé en base", requests.get(U + f'bureau_objectives?id=eq.{oid}&select=id', headers=H).json() == [])
    except Exception:
        print(await page.locator("body").aria_snapshot()); raise
    finally:
        await browser.close()

async def main():
    mode = sys.argv[1]
    if mode == 'membre':
        refused(ANON, "sans connexion")
        refused(H, "membre hors Bureau")
        async with async_playwright() as p: await member_screen(p)
    else:
        r = requests.post(U + 'bureau_objectives', headers=H, json={'bureau_function': 'AUTRE', 'title': 'Essai fictif refusé 2012'})
        ok("Bureau : fonction inconnue refusée", r.status_code >= 400, r.text)
        async with async_playwright() as p:
            await bureau_screen(p, 1280, 1800)
            await bureau_screen(p, 390, 844)
    print("TOUT OK")
asyncio.run(main())
