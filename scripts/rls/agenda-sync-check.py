"""Essai du lien sortie–agenda (écran + API). Session : compte fictif de recette au rôle Bureau ; fiches fictives aux identifiants E, A, A2 créées puis supprimées par la recette. Ne touche que ces fiches."""
import asyncio, json, requests
from pathlib import Path
from playwright.async_api import async_playwright, expect
from lovable_playwright_defaults import signed_in_context
SHOTS = Path(__file__).parent / "screenshots"; SHOTS.mkdir(exist_ok=True)
expect.set_options(timeout=15_000)
E='aaaaaaaa-0000-4000-8000-000000000e01'; A='aaaaaaaa-0000-4000-8000-000000000a01'; A2='aaaaaaaa-0000-4000-8000-000000000a02'
B='http://localhost:8080'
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
def act(i): return requests.get(U+f'activities?id=eq.{i}&select=date,location,address,event_id',headers=H).json()[0]
def ev(): return requests.get(U+f'events?id=eq.{E}&select=start_date,end_date,location,address',headers=H).json()[0]
def ok(label,cond,detail=''):
    print(('OK ' if cond else 'ECHEC ')+label, '' if cond else detail)
    if not cond: raise SystemExit(1)
async def overflow(page): return await page.evaluate("document.documentElement.scrollWidth > document.documentElement.clientWidth")

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        ctx = await signed_in_context(browser, viewport={"width":1280,"height":1800}, timezone_id="Europe/Paris")
        page = await ctx.new_page()
        page.on("pageerror", lambda e: print("PAGEERROR:", e))
        try:
            await page.goto(f"{B}/activities/{A}", wait_until="domcontentloaded")
            sel = page.get_by_label("Événement relié")
            await expect(sel).to_be_visible()
            await sel.select_option(E)
            await expect(page.get_by_text("Date, heure et lieu partagés avec cet événement")).to_be_visible()
            a=act(A); ok("au lien, la sortie prend la date et le lieu de l'agenda", a['date'].startswith('2027-03-14T08:00') and a['location']=='Forêt fictive' and a['address']=='1 chemin fictif', a)
            await expect(page.get_by_text("Forêt fictive").first).to_be_visible()
            await page.get_by_role("button", name="Modifier la date et le lieu").click()
            await page.get_by_label("Date et heure").fill("2027-03-15T10:00")
            await page.get_by_label("Lieu", exact=True).fill("Clairière fictive")
            await page.get_by_role("button", name="Enregistrer la date et le lieu").click()
            await expect(page.get_by_text("Date et lieu enregistrés.")).to_be_visible()
            e=ev(); ok("changer la sortie met à jour l'agenda (durée conservée)", e['start_date'].startswith('2027-03-15T09:00') and e['end_date'].startswith('2027-03-15T12:00') and e['location']=='Clairière fictive', e)
            await page.screenshot(path=str(SHOTS/"1_activity.png"))

            await page.goto(f"{B}/events/{E}", wait_until="domcontentloaded")
            await expect(page.get_by_role("list", name="Activités reliées").get_by_role("link", name="Sortie fictive (à supprimer)", exact=True)).to_be_visible()
            print("OK la fiche sortie se retrouve depuis l'événement")
            await page.get_by_role("button", name="Modifier la date et le lieu").click()
            await page.get_by_label("Début").fill("2027-03-16T14:00")
            await page.get_by_label("Fin (facultatif)").fill("2027-03-16T13:00")
            await page.get_by_role("button", name="Enregistrer la date et le lieu").click()
            await expect(page.get_by_role("alert").filter(has_text="La fin ne peut pas précéder le début.")).to_be_visible()
            print("OK fin avant début refusée")
            await page.get_by_label("Fin (facultatif)").fill("2027-03-16T17:00")
            await page.get_by_label("Lieu", exact=True).fill("Étang fictif")
            await page.get_by_role("button", name="Enregistrer la date et le lieu").click()
            await expect(page.get_by_text("Date et lieu enregistrés.")).to_be_visible()
            a=act(A); ok("changer l'agenda met à jour la sortie", a['date'].startswith('2027-03-16T13:00') and a['location']=='Étang fictif', a)
            await page.screenshot(path=str(SHOTS/"2_event.png"))
            print("1280 débordement:", await overflow(page))

            await page.goto(f"{B}/calendar", wait_until="domcontentloaded")
            await expect(page.get_by_text("Sortie fictive (à supprimer)", exact=True).first).to_be_visible()
            await expect(page.get_by_text("Agenda fictif (à supprimer)", exact=True)).to_have_count(0)
            print("OK calendrier : une seule entrée pour la sortie et son événement")

            # programme : une seconde activité reliée au même événement, chacune garde sa date
            r=requests.patch(U+f'activities?id=eq.{A2}',headers=H,json={'event_id':E}); a2=act(A2)
            ok("seconde activité reliée : elle garde sa date et son lieu", r.status_code==200 and a2['date'].startswith('2027-03-21T14:00') and a2['location']=='Parc fictif 2', a2)
            requests.patch(U+f'events?id=eq.{E}',headers=H,json={'location':'Lieu du programme fictif'})
            ok("événement à plusieurs activités : aucune n'est modifiée", act(A)['location']=='Étang fictif' and act(A2)['location']=='Parc fictif 2')
            await page.goto(f"{B}/calendar", wait_until="domcontentloaded")
            await expect(page.get_by_text("Agenda fictif (à supprimer)", exact=True).first).to_be_visible()
            print("OK calendrier : l'événement à plusieurs activités reste affiché")
            await ctx.close()

            ctx = await signed_in_context(browser, viewport={"width":390,"height":844}, timezone_id="Europe/Paris")
            page = await ctx.new_page()
            await page.goto(f"{B}/activities/{A}", wait_until="domcontentloaded")
            await page.get_by_role("button", name="Modifier la date et le lieu").click()
            await expect(page.get_by_label("Date et heure")).to_have_value("2027-03-16T14:00")
            await expect(page.get_by_text("Cet événement regroupe plusieurs activités")).to_be_visible()
            await page.get_by_role("form", name="Modifier la date et le lieu").screenshot(path=str(SHOTS/"3_mobile.png"))
            print("390 débordement:", await overflow(page))
        except Exception:
            print("FAILED at", page.url); print((await page.locator("body").aria_snapshot())[:3000])
            await page.screenshot(path=str(SHOTS/"failure.png")); raise
        await browser.close()
asyncio.run(main())
