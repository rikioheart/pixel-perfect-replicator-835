"""Essai du 17/12 (écran + API) : menus, communication reliée, textes modifiables, tâche en lien direct, remboursement → grand livre. Session : compte fictif Bureau ; ne touche que les fiches fictives aux identifiants bbbbbbbb-… créées puis supprimées par la recette."""
import asyncio, json, requests
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context
SHOTS = Path(__file__).parent / "screenshots"; SHOTS.mkdir(exist_ok=True)
expect.set_options(timeout=15_000)
B='http://localhost:8080'
MEMBER='d95c96da-d933-49c9-ac16-91fd8e6b04b0'; R='bbbbbbbb-0000-4000-8000-000000000001'; T='bbbbbbbb-0000-4000-8000-000000000701'
def find(o,k):
    if isinstance(o,dict):
        if isinstance(o.get(k),str): return o[k]
        o=list(o.values())
    if isinstance(o,str):
        try: return find(json.loads(o),k)
        except Exception: return None
    if isinstance(o,list):
        for v in o:
            r=find(v,k)
            if r: return r
tok=find(json.load(open('/root/.cache/lovable-auth/session.json')),'access_token')
U='https://kmwkrtioymorrrbyyvkz.supabase.co/rest/v1/'
H={'apikey':'sb_publishable_uJR69sEH-cH_gB5htRTI8Q_fF02ZGQG','Authorization':'Bearer '+tok,'Content-Type':'application/json','Prefer':'return=representation'}
def ok(label,cond,detail=''):
    print(('OK ' if cond else 'ECHEC ')+label, '' if cond else detail)
    if not cond: raise SystemExit(1)
def ledger(rid): return requests.get(U+f'finance_entries?reimbursement_id=eq.{rid}&select=status,amount,category,direction,person_id,entry_date',headers=H).json()
async def overflow(page): return await page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")
async def x_of(loc): return (await loc.bounding_box())['x']

async def main():
    people=requests.post(U+'rpc/picker_people',headers=H,json={}).json()
    name=[p['name'] for p in people if p['id']==MEMBER][0]
    ok("le compte fictif a un nom unique dans l'annuaire", sum(1 for p in people if p['name']==name)==1, name)
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        ctx = await signed_in_context(browser, viewport={"width":1280,"height":1800}, timezone_id="Europe/Paris")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: print("PAGEERROR:", e))
        try:
            await page.goto(f"{B}/admin", wait_until="domcontentloaded")
            tabs = page.get_by_role("navigation", name="Console du Bureau")
            await expect(tabs.get_by_role("link", name="Validations")).to_be_visible()
            await expect(tabs.get_by_role("link", name="Communication")).to_have_count(0)
            await expect(page.get_by_text("Prochains rendez-vous")).to_be_visible()
            await expect(page.get_by_text("Raccourcis", exact=True)).to_have_count(0)
            print("OK console : plus d'encadré Raccourcis ni d'onglet Communication")

            await page.goto(f"{B}/tasks", wait_until="domcontentloaded")
            main_ = page.locator("main, #main, body").first
            com = page.get_by_role("link", name="Communication", exact=True).filter(visible=True).first
            await expect(com).to_be_visible()
            tk = page.get_by_role("link", name="Tâches", exact=True).filter(visible=True).first
            idees = page.get_by_role("link", name="Idées", exact=True).filter(visible=True).first
            ok("Communication placée juste après Tâches", await x_of(tk) < await x_of(com) < await x_of(idees))

            await page.goto(f"{B}/forms", wait_until="domcontentloaded")
            act = page.get_by_role("link", name="Actualités", exact=True).filter(visible=True).first
            await expect(act).to_be_visible()
            frm = page.get_by_role("link", name="Formulaires", exact=True).filter(visible=True).first
            ok("Ressources : Actualités avant Formulaires", await x_of(act) < await x_of(frm))
            await page.get_by_role("button", name="Modifier le titre de la page").click()
            await page.get_by_role("dialog").get_by_label("Titre", exact=True).fill("Formulaires (essai fictif)")
            await page.get_by_role("button", name="Enregistrer le titre").click()
            await expect(page.get_by_role("heading", level=1, name="Formulaires (essai fictif)")).to_be_visible()
            print("OK titre d'une page de Ressources modifié par le Bureau")

            await page.goto(f"{B}/admin/communication", wait_until="domcontentloaded")
            await page.get_by_role("button", name="Préparer une communication").click()
            dlg = page.get_by_role("dialog")
            await dlg.get_by_label("Titre").fill("Communication fictive (à supprimer)")
            await dlg.locator("button[aria-pressed]").filter(has_text=name).click()
            await dlg.get_by_label("Activité").select_option(label="Activité fictive (à supprimer)")
            await dlg.get_by_label("Événement").select_option(label="Événement fictif (à supprimer)")
            await dlg.screenshot(path=str(SHOTS/"1_comm_editor.png"))
            await dlg.get_by_role("button", name="Enregistrer", exact=True).click()
            await expect(page.get_by_text("Communication enregistrée.")).to_be_visible()
            await page.get_by_role("tab", name="Brouillon").click()
            card = page.get_by_role("listitem").filter(has_text="Communication fictive (à supprimer)")
            await expect(card).to_contain_text("Activité : Activité fictive (à supprimer)")
            await expect(card).to_contain_text("Événement : Événement fictif (à supprimer)")
            await expect(card).to_contain_text(f"Responsable : {name}")
            print("OK communication reliée à une activité et un événement, responsable choisi dans l'annuaire")
            await card.get_by_role("button", name="Modifier").click()
            await expect(page.get_by_role("dialog").locator("button[aria-pressed='true']").filter(has_text=name)).to_be_visible()
            print("OK responsable modifiable sur la fiche créée")
            await page.keyboard.press("Escape")

            await page.goto(f"{B}/charter", wait_until="domcontentloaded")
            await page.get_by_role("button", name="Modifier les textes").click()
            await page.get_by_label("Introduction").fill("Introduction d'essai fictive.")
            await page.get_by_label("Titre").first.fill("Principe d'essai fictif")
            await page.get_by_role("button", name="Enregistrer les textes").click()
            await expect(page.get_by_text("Introduction d'essai fictive.")).to_be_visible()
            await expect(page.get_by_text("Principe d'essai fictif")).to_be_visible()
            await expect(page.get_by_text("Nous avançons progressivement")).to_be_visible()
            print("OK textes de « Notre façon de travailler » modifiés par le Bureau")

            await page.goto(f"{B}/avancees", wait_until="domcontentloaded")
            await page.get_by_role("button", name="Modifier l'actualité Actualité fictive (à supprimer)").click()
            await page.get_by_role("dialog").get_by_label("Titre").fill("Actualité fictive modifiée (à supprimer)")
            await page.get_by_role("dialog").get_by_role("button", name="Enregistrer", exact=True).click()
            await expect(page.get_by_text("Actualité modifiée.")).to_be_visible()
            await expect(page.get_by_text("Actualité fictive modifiée (à supprimer)", exact=True)).to_be_visible()
            print("OK actualité publiée modifiée par le Bureau")

            await page.goto(f"{B}/tasks?tache={T}", wait_until="domcontentloaded")
            await expect(page.get_by_role("dialog").get_by_role("textbox").first).to_have_value("Tâche fictive (à supprimer)")
            print("OK un lien vers une tâche ouvre sa fiche en modification")
            await page.get_by_role("dialog").screenshot(path=str(SHOTS/"2_task.png"))

            await page.goto(f"{B}/finance", wait_until="domcontentloaded")
            row = page.locator("div.border-b").filter(has_text="Note de frais fictive (à supprimer)")
            await row.get_by_role("button", name="Approuver").click()
            await expect(row.get_by_role("button", name="Marquer payé")).to_be_visible()
            l=ledger(R); ok("demande approuvée : ligne « à payer » créée dans le grand livre", len(l)==1 and l[0]['status']=='A_PAYER' and float(l[0]['amount'])==42.5 and l[0]['category']=='REMBOURSEMENT' and l[0]['direction']=='DEPENSE' and l[0]['person_id'], l)
            await row.get_by_role("button", name="Marquer payé").click()
            await expect(row.get_by_role("button", name="Marquer payé")).to_have_count(0)
            l=ledger(R); ok("demande payée : la même ligne passe à « payé »", len(l)==1 and l[0]['status']=='PAYE', l)
            await page.goto(f"{B}/admin/suivi-financier", wait_until="domcontentloaded")
            await expect(page.get_by_text("Note de frais fictive (à supprimer)").first).to_be_visible()
            print("OK la ligne apparaît dans « Comptabilité & Grand livre »")
            await page.screenshot(path=str(SHOTS/"3_ledger.png"))

            r=requests.post(U+'reimbursements',headers=H,json={'person_id':MEMBER,'label':'Seconde note fictive (à supprimer)','amount':10}); rid=r.json()[0]['id']; print("REIMB2", rid)
            requests.patch(U+f'reimbursements?id=eq.{rid}',headers=H,json={'status':'APPROVED'})
            ok("seconde demande approuvée : ligne à payer", [x['status'] for x in ledger(rid)]==['A_PAYER'], ledger(rid))
            requests.patch(U+f'reimbursements?id=eq.{rid}',headers=H,json={'status':'REJECTED'})
            ok("demande approuvée puis refusée : ligne annulée", [x['status'] for x in ledger(rid)]==['ANNULE'], ledger(rid))
            print("1280 débordement:", await overflow(page))
            await ctx.close()

            ctx = await signed_in_context(browser, viewport={"width":390,"height":844}, timezone_id="Europe/Paris")
            page = await ctx.new_page()
            await page.goto(f"{B}/charter", wait_until="domcontentloaded")
            await page.get_by_role("button", name="Modifier les textes").click()
            await expect(page.get_by_label("Introduction")).to_be_visible()
            print("390 charte débordement:", await overflow(page))
            await page.goto(f"{B}/admin/communication", wait_until="domcontentloaded")
            await page.get_by_role("button", name="Préparer une communication").click()
            await expect(page.get_by_role("dialog").get_by_label("Animation")).to_be_visible()
            print("390 communication débordement:", await overflow(page))
        except Exception:
            print("FAILED at", page.url); print((await page.locator("body").aria_snapshot())[:3500])
            await page.screenshot(path=str(SHOTS/"failure.png")); raise
        await browser.close()
asyncio.run(main())
