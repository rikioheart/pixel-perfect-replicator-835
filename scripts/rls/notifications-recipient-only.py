"""Alertes personnelles : lecture et suppression par le seul destinataire, même pour le Bureau.
Session attendue : compte fictif de recette ayant temporairement le rôle Bureau ; ne touche que l'alerte qu'il crée."""
import json, requests, uuid
s=json.load(open('/root/.cache/lovable-auth/session.json'))
def find(o,k):
    if isinstance(o,dict):
        if k in o and isinstance(o[k],str): return o[k]
        for v in o.values():
            r=find(v,k)
            if r: return r
    if isinstance(o,str):
        try: return find(json.loads(o),k)
        except Exception: return None
    if isinstance(o,list):
        for v in o:
            r=find(v,k)
            if r: return r
tok=find(s,'access_token'); assert tok
import base64
ME=json.loads(base64.urlsafe_b64decode(tok.split('.')[1]+'=='))['sub']  # compte fictif de recette
U='https://kmwkrtioymorrrbyyvkz.supabase.co/rest/v1/in_app_notifications'
H={'apikey':'sb_publishable_uJR69sEH-cH_gB5htRTI8Q_fF02ZGQG','Authorization':'Bearer '+tok,'Content-Type':'application/json'}
ok=0;n=0
def check(label,cond,info=''):
    global ok,n; n+=1; ok+=bool(cond); print(('OK ' if cond else 'ECHEC ')+label,info if not cond else '')
r=requests.get(U+f'?select=id&recipient_id=neq.{ME}&limit=5',headers=H); others=r.json()
check('Bureau : aucune alerte des autres membres lisible',r.status_code==200 and others==[],r.text[:200])
nid=str(uuid.uuid4())
r=requests.post(U,headers={**H,'Prefer':'return=minimal'},json={'id':nid,'recipient_id':ME,'kind':'RECETTE','title':'Alerte fictive de recette'})
check('Bureau : envoi d\'une alerte toujours possible',r.status_code in(201,204),r.text[:200])
r=requests.get(U+f'?select=id&id=eq.{nid}',headers=H)
check('Destinataire : lit sa propre alerte',len(r.json())==1,r.text[:200])
if others==[]:
    r=requests.delete(U+f'?recipient_id=neq.{ME}',headers={**H,'Prefer':'return=representation'})
    check('Bureau : suppression des alertes des autres sans effet',r.status_code==200 and r.json()==[],r.text[:200])
r=requests.delete(U+f'?id=eq.{nid}',headers={**H,'Prefer':'return=representation'})
check('Destinataire : supprime sa propre alerte',len(r.json())==1,r.text[:200])
print('BILAN',ok,'/',n)
raise SystemExit(0 if ok==n else 1)
