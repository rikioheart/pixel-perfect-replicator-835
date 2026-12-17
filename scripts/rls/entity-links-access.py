"""Liens entre fiches, référents et contacts de projet : ce qu'un adhérent ordinaire ne peut pas faire.
Session attendue : compte fictif de recette SANS rôle Bureau, propriétaire des fiches fictives passées en variables d'environnement
(LINK_PROJECT, LINK_ACTIVITY, LINK_FORMATION, LINK_PROPOSAL, LINK_CONTACT). Ne touche que ces fiches fictives."""
import json, os, base64, requests
s=json.load(open('/root/.cache/lovable-auth/session.json'))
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
tok=find(s,'access_token'); ME=json.loads(base64.urlsafe_b64decode(tok.split('.')[1]+'=='))['sub']
U='https://kmwkrtioymorrrbyyvkz.supabase.co/rest/v1/'
H={'apikey':'sb_publishable_uJR69sEH-cH_gB5htRTI8Q_fF02ZGQG','Authorization':'Bearer '+tok,'Content-Type':'application/json','Prefer':'return=representation'}
P,A,F,I,C=(os.environ[k] for k in ('LINK_PROJECT','LINK_ACTIVITY','LINK_FORMATION','LINK_PROPOSAL','LINK_CONTACT'))
ok=n=0
def check(label,cond,r):
    global ok,n; n+=1; ok+=bool(cond); print(('OK ' if cond else 'ECHEC ')+label, '' if cond else f'{r.status_code} {r.text[:200]}')
r=requests.patch(U+f'activities?id=eq.{A}',headers=H,json={'referent_id':ME}); check("adhérent : ne désigne pas le référent d'une activité",r.status_code>=400 or r.json()==[],r)
r=requests.patch(U+f'formations?id=eq.{F}',headers=H,json={'referent_id':ME}); check("auteur d'une formation : ne change pas son référent",r.status_code>=400,r)
r=requests.patch(U+f'formations?id=eq.{F}',headers=H,json={'project_id':None}); check("auteur d'une formation : ne change pas son projet",r.status_code>=400,r)
r=requests.patch(U+f'professional_proposals?id=eq.{I}',headers=H,json={'referent_id':None}); check("auteur d'une idée : ne change pas son référent",r.status_code>=400,r)
r=requests.post(U+'project_contacts',headers=H,json={'project_id':P,'person_id':C}); check("adhérent : n'ajoute pas de contact à un projet",r.status_code>=400,r)
r=requests.delete(U+f'project_contacts?project_id=eq.{P}',headers=H); check("adhérent : ne retire pas de contact",r.status_code>=400 or r.json()==[],r)
r=requests.get(U+f'project_contacts?project_id=eq.{P}',headers=H); check("adhérent : ne lit pas la table des contacts en direct",r.json()==[],r)
r=requests.get(U+f'people?id=eq.{C}',headers=H); check("adhérent : ne lit pas la fiche (coordonnées) du contact",r.json()==[],r)
r=requests.post(U+'rpc/project_contacts_list',headers=H,json={'_project_id':P}); rows=r.json() if r.status_code==200 else []
check("membre du projet : voit le nom, la structure et le rôle du contact, rien d'autre",len(rows)==1 and set(rows[0])=={'link_id','person_id','name','organization','contact_type','role_label'},r)
print('BILAN',ok,'/',n); raise SystemExit(0 if ok==n else 1)
