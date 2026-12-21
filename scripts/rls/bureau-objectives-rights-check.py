"""Essai du 21/12 (API + écran) : droits par fonction et validation à deux des objectifs du Bureau.
Sessions : trois comptes fictifs temporaires (A trésorier, B représentant, C fondateur), fichiers /tmp/sess_{A,B,C}.json.
Ne touche que l'objectif fictif bbbbbbbb-2112-… et les objectifs qu'il crée lui-même."""
import asyncio, json, shutil, requests
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context
SHOTS = Path('/tmp/browser/obj-rights/screenshots'); SHOTS.mkdir(parents=True, exist_ok=True)
expect.set_options(timeout=15_000)
B_URL = 'http://localhost:8080'
O = 'bbbbbbbb-2112-4000-8000-000000000001'
OT = 'Essai fictif objectif trésorerie 2112'
U = 'https://kmwkrtioymorrrbyyvkz.supabase.co/rest/v1/'
KEY = 'sb_publishable_uJR69sEH-cH_gB5htRTI8Q_fF02ZGQG'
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
def session(name):
    d = json.load(open(f'/tmp/sess_{name}.json'))
    return {'apikey': KEY, 'Authorization': 'Bearer ' + find(d, 'access_token'), 'Content-Type': 'application/json', 'Prefer': 'return=representation'}
A, B, C = session('A'), session('B'), session('C')
ANON = {'apikey': KEY, 'Content-Type': 'application/json'}
IDS = {n: requests.get('https://kmwkrtioymorrrbyyvkz.supabase.co/auth/v1/user', headers=h).json()['id'] for n, h in (('A', A), ('B', B), ('C', C))}
N = 0
def ok(label, cond, detail=''):
    global N
    print(('OK ' if cond else 'ECHEC ') + label, '' if cond else detail)
    if not cond: raise SystemExit(1)
    N += 1
def get(h): return requests.get(U + f'bureau_objectives?id=eq.{O}&select=*', headers=h).json()[0]
def patch(h, body, oid=O): return requests.patch(U + f'bureau_objectives?id=eq.{oid}', headers=h, json=body)
def rpc(h, fn, body=None): return requests.post(U + 'rpc/' + fn, headers=h, json=body or {})

def api():
    patch(C, {'status': 'TODO', 'progress_percent': 0})
    ok("trésorier : agit sur la Trésorerie seulement", rpc(A, 'my_bureau_objective_functions').json() == ['TRESORERIE'])
    ok("représentant : agit sur les Représentants seulement", rpc(B, 'my_bureau_objective_functions').json() == ['REPRESENTANTS'])
    ok("fondateur : agit sur les quatre fonctions", sorted(rpc(C, 'my_bureau_objective_functions').json()) == ['PRESIDENCE', 'REPRESENTANTS', 'SECRETARIAT', 'TRESORERIE'])
    r = rpc(ANON, 'my_bureau_objective_functions'); ok("sans connexion : aucune fonction", r.status_code in (401, 403, 404) or r.json() == [], r.text)
    ok("représentant : voit l'objectif du trésorier", get(B)['title'] == OT)
    r = patch(B, {'title': 'Essai fictif modifié par un représentant'}); ok("représentant : ne modifie pas l'objectif du trésorier", r.json() == [] and get(A)['title'] == OT, r.text)
    r = requests.delete(U + f'bureau_objectives?id=eq.{O}', headers=B); ok("représentant : ne supprime pas l'objectif du trésorier", r.json() == [] and get(A)['id'] == O, r.text)
    r = requests.post(U + 'bureau_objectives', headers=B, json={'bureau_function': 'TRESORERIE', 'title': 'Essai fictif refusé 2112'}); ok("représentant : ne crée pas d'objectif pour le trésorier", r.status_code in (401, 403), r.text)
    r = requests.post(U + 'bureau_objective_links', headers=B, json={'objective_id': O, 'entity_type': 'task', 'entity_id': O}); ok("représentant : ne relie rien à l'objectif du trésorier", r.status_code in (401, 403), r.text)
    r = requests.post(U + 'bureau_objectives', headers=B, json={'bureau_function': 'REPRESENTANTS', 'title': 'Essai fictif objectif représentants 2112'}); ok("représentant : crée un objectif pour sa fonction", r.status_code == 201, r.text)
    rid = r.json()[0]['id']
    try:
        r = patch(B, {'bureau_function': 'TRESORERIE'}, rid); ok("représentant : ne déplace pas son objectif vers la Trésorerie", r.status_code in (401, 403), r.text)
        r = requests.post(U + 'bureau_objectives', headers=B, json={'bureau_function': 'REPRESENTANTS', 'title': 'Essai fictif refusé 2112', 'status': 'DONE'}); ok("création directement « atteint » refusée", r.status_code >= 400, r.text)
    finally:
        r = requests.delete(U + f'bureau_objectives?id=eq.{rid}', headers=B); ok("représentant : supprime son propre objectif", len(r.json()) == 1, r.text)
    r = patch(A, {'status': 'DONE'}); ok("trésorier : « atteint » direct refusé", r.status_code >= 400 and get(A)['status'] == 'TODO', r.text)
    r = patch(A, {'status': 'TO_CONFIRM', 'progress_percent': 10}); row = get(A)
    ok("trésorier : déclare l'objectif réalisé", r.status_code == 200 and row['status'] == 'TO_CONFIRM' and row['declared_by'] == IDS['A'] and row['progress_percent'] == 100 and row['validated_by'] is None, str(row))
    r = rpc(A, 'confirm_bureau_objective', {'_id': O}); ok("trésorier : ne confirme pas sa propre déclaration", r.status_code >= 400 and get(A)['status'] == 'TO_CONFIRM', r.text)
    r = patch(A, {'status': 'DONE', 'declared_by': IDS['B'], 'validated_by': IDS['B']}); ok("trésorier : ne se valide pas en maquillant le déclarant", r.status_code >= 400 and get(A)['status'] == 'TO_CONFIRM', r.text)
    patch(A, {'declared_by': IDS['B']}); ok("le déclarant enregistré ne se réécrit pas", get(A)['declared_by'] == IDS['A'])
    r = rpc(ANON, 'confirm_bureau_objective', {'_id': O}); ok("sans connexion : confirmation refusée", r.status_code >= 400 and get(A)['status'] == 'TO_CONFIRM', r.text)
    n = requests.get(U + f'in_app_notifications?entity_id=eq.{O}&kind=eq.OBJECTIVE_TO_CONFIRM&select=recipient_id', headers=B).json()
    ok("représentant : prévenu qu'un objectif attend sa confirmation", len(n) >= 1 and {x['recipient_id'] for x in n} == {IDS['B']}, str(n))
    r = rpc(B, 'confirm_bureau_objective', {'_id': O}); row = get(A)
    ok("représentant : confirme l'objectif du trésorier", r.status_code < 300 and row['status'] == 'DONE' and row['validated_by'] == IDS['B'] and row['declared_by'] == IDS['A'], r.text + str(row))
    n = requests.get(U + f'in_app_notifications?entity_id=eq.{O}&kind=eq.OBJECTIVE_CONFIRMED&select=recipient_id', headers=A).json()
    ok("trésorier : prévenu de la confirmation", len(n) >= 1 and {x['recipient_id'] for x in n} == {IDS['A']}, str(n))
    r = patch(C, {'status': 'IN_PROGRESS', 'progress_percent': 40}); row = get(C)
    ok("fondateur : rouvre l'objectif du trésorier, la validation est effacée", r.status_code == 200 and row['status'] == 'IN_PROGRESS' and row['validated_by'] is None and row['declared_by'] is None, r.text + str(row))
    patch(C, {'status': 'TO_CONFIRM'})
    r = rpc(C, 'confirm_bureau_objective', {'_id': O}); ok("fondateur : ne confirme pas non plus sa propre déclaration", r.status_code >= 400 and get(C)['status'] == 'TO_CONFIRM', r.text)
    r = rpc(A, 'confirm_bureau_objective', {'_id': O}); ok("trésorier : confirme la déclaration du fondateur", r.status_code < 300 and get(A)['validated_by'] == IDS['A'], r.text)

async def overflow(page): return await page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
async def open_as(p, who, width, height):
    shutil.copy(f'/tmp/sess_{who}.json', '/root/.cache/lovable-auth/session.json')
    browser = await p.chromium.launch(headless=True)
    ctx = await signed_in_context(browser, viewport={"width": width, "height": height})
    page = await ctx.new_page()
    page.on("pageerror", lambda e: print("PAGEERROR:", e))
    await page.goto(f"{B_URL}/member", wait_until="domcontentloaded")
    return browser, page

async def screen(p, width, height):
    patch(C, {'status': 'IN_PROGRESS'}); patch(A, {'status': 'TO_CONFIRM'})
    # trésorier : a déclaré, ne peut pas confirmer
    browser, page = await open_as(p, 'A', width, height)
    try:
        sec = page.get_by_role("region", name="Objectifs du Bureau")
        card = sec.get_by_role("article").filter(has_text=OT)
        await expect(card.get_by_text("Un autre membre du Bureau doit le confirmer.")).to_be_visible()
        await expect(card.get_by_role("button", name="Confirmer que l'objectif est atteint")).to_have_count(0)
        await card.get_by_role("button", name=f"Modifier l'objectif {OT}", exact=True).click()
        dlg = page.get_by_role("dialog")
        opts = await dlg.get_by_label("État").locator("option").all_inner_texts()
        ok(f"[{width}] trésorier : « Atteint » ne se choisit pas dans le formulaire", opts == ["À lancer", "En cours", "Réalisé — à faire confirmer", "En pause"], str(opts))
        fns = await dlg.get_by_label("Fonction", exact=True).locator("option").all_inner_texts()
        ok(f"[{width}] trésorier : seule sa fonction est proposée", fns == ["Trésorier"], str(fns))
        await expect(dlg.get_by_text("Avec quels moyens, quel temps et quelles personnes ?")).to_be_visible()
    except Exception:
        print(await page.locator("body").aria_snapshot()); raise
    finally:
        await browser.close()
    # représentant : consulte seulement, puis confirme
    browser, page = await open_as(p, 'B', width, height)
    try:
        sec = page.get_by_role("region", name="Objectifs du Bureau")
        card = sec.get_by_role("article").filter(has_text=OT)
        await expect(card.get_by_text("Déclaré réalisé par Essai Trésorier fictif")).to_be_visible()
        await expect(card.get_by_role("button", name=f"Modifier l'objectif {OT}", exact=True)).to_have_count(0)
        await card.get_by_role("button", name=f"Consulter l'objectif {OT}", exact=True).click()
        dlg = page.get_by_role("dialog")
        await expect(dlg.get_by_label("Titre de l'objectif")).to_be_disabled()
        await expect(dlg.get_by_role("button", name="Enregistrer", exact=True)).to_have_count(0)
        await expect(dlg.get_by_role("button", name="Supprimer l'objectif", exact=True)).to_have_count(0)
        ok(f"[{width}] représentant : objectif du trésorier en consultation seule", True)
        await page.keyboard.press("Escape")
        await sec.get_by_role("button", name="Nouvel objectif", exact=True).click()
        fns = await dlg.get_by_label("Fonction", exact=True).locator("option").all_inner_texts()
        ok(f"[{width}] représentant : ne peut créer que pour sa fonction", fns == ["Représentants des pros et des particuliers"], str(fns))
        await page.keyboard.press("Escape")
        await card.get_by_role("button", name="Confirmer que l'objectif est atteint", exact=True).click()
        await expect(page.get_by_text("Objectif confirmé : il est maintenant atteint.")).to_be_visible()
        await expect(card.get_by_text("Confirmé par Essai Représentant fictif")).to_be_visible()
        await expect(card.get_by_text("Atteint", exact=True)).to_be_visible()
        row = get(B)
        ok(f"[{width}] représentant : confirmation enregistrée", row['status'] == 'DONE' and row['validated_by'] == IDS['B'], str(row))
        await sec.get_by_role("tab", name="Kanban").click()
        await expect(sec.get_by_role("heading", name="À confirmer · 0")).to_be_visible()
        await expect(sec.get_by_role("heading", name="Atteint · 1")).to_be_visible()
        ok(f"[{width}] pas de débordement horizontal", not await overflow(page))
        await sec.screenshot(path=str(SHOTS / f"kanban_{width}.png"))
    except Exception:
        print(await page.locator("body").aria_snapshot()); raise
    finally:
        await browser.close()

async def main():
    api()
    async with async_playwright() as p:
        await screen(p, 1280, 1800)
        await screen(p, 390, 844)
    print(f"TOUT OK ({N} contrôles)")
asyncio.run(main())
