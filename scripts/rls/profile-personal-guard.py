"""Fiche adhérent : le Bureau ne modifie pas les informations personnelles d'un autre, il règle l'adhésion et peut demander une modification.
Sessions attendues : BUREAU_SESSION (compte fictif au rôle Bureau) et TARGET_SESSION (second compte fictif, adhérent actif)."""
import json, os, base64, requests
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
def session(path):
    tok=find(json.load(open(path)),'access_token')
    return json.loads(base64.urlsafe_b64decode(tok.split('.')[1]+'=='))['sub'], {'apikey':'sb_publishable_uJR69sEH-cH_gB5htRTI8Q_fF02ZGQG','Authorization':'Bearer '+tok,'Content-Type':'application/json','Prefer':'return=minimal'}
U='https://kmwkrtioymorrrbyyvkz.supabase.co/rest/v1/'
ME,hb=session(os.environ.get('BUREAU_SESSION','/root/.cache/lovable-auth/session.json')); T,ht=session(os.environ['TARGET_SESSION'])
ok=n=0
def check(label,cond,r):
    global ok,n; n+=1; ok+=bool(cond); print(('OK ' if cond else 'ECHEC ')+label,'' if cond else f'{r.status_code} {r.text[:200]}')
for field,val in (('first_name','Pirate'),('phone','0600000000'),('city','Ailleurs'),('bio','x'),('public_visibility',True),('email','x@example.com')):
    r=requests.patch(U+f'profiles?id=eq.{T}',headers=hb,json={field:val}); check(f"Bureau : ne modifie pas {field} d'un autre",'appartiennent à la personne' in r.text,r)
r=requests.patch(U+f'profiles?id=eq.{T}',headers=hb,json={'involvement_level':'REGULIER','membership_date':'2026-01-15'}); check("Bureau : règle le niveau d'implication et la date d'adhésion",r.status_code==204,r)
r=requests.patch(U+f'profiles?id=eq.{T}',headers=ht,json={'city':'Montargis'}); check('la personne modifie sa propre ville',r.status_code==204,r)
r=requests.get(U+'in_app_notifications?kind=eq.PROFILE_CHANGE_REQUEST&select=title,message,link_url',headers=ht); check('la personne reçoit la demande de modification',r.status_code==200 and len(r.json())>=1 and r.json()[0]['link_url']=='/profile',r)
r=requests.post(U+'rpc/request_profile_change',headers=ht,json={'_profile_id':ME,'_message':'essai refusé'}); check('un adhérent ne peut pas envoyer de demande',r.status_code>=400,r)
r=requests.post(U+'rpc/request_profile_change',headers=hb,json={'_profile_id':ME,'_message':'essai sur soi'}); check('pas de demande à soi-même',r.status_code>=400,r)
print('BILAN',ok,'/',n); raise SystemExit(0 if ok==n else 1)
