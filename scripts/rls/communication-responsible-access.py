"""Recette API responsable hors équipe. Uniquement compte agent-test et fiches fictives indiquées."""
import base64, json, os, requests
from pathlib import Path
s=json.loads(Path('/root/.cache/lovable-auth/session.json').read_text())
def find(o,k):
    if isinstance(o,dict):
        if isinstance(o.get(k),str): return o[k]
        o=list(o.values())
    if isinstance(o,str):
        try: return find(json.loads(o),k)
        except ValueError: return None
    if isinstance(o,list):
        for v in o:
            r=find(v,k)
            if r: return r
    return None
token=find(s,'access_token')
claims=json.loads(base64.urlsafe_b64decode(token.split('.')[1]+'=='))
assert claims.get('email','').startswith('agent-test+'), 'Compte fictif obligatoire'
me=claims['sub']
c,other,p=(os.environ[k] for k in ('COMM_TEST_ID','COMM_OTHER_ID','COMM_PROJECT_ID'))
assert all(x.startswith('bbbbbbbb-1618-') for x in (c,other,p))
url='https://kmwkrtioymorrrbyyvkz.supabase.co/rest/v1/'
h={'apikey':'sb_publishable_uJR69sEH-cH_gB5htRTI8Q_fF02ZGQG','Authorization':'Bearer '+token,'Prefer':'return=representation'}
def check(label,condition):
    assert condition,label
    print('OK',label)
r=requests.get(url+'bureau_communications',headers=h,params={'id':'eq.'+c,'select':'id,owner_id,status'})
check('responsable actif lit sa communication',r.status_code==200 and len(r.json())==1 and r.json()[0]['owner_id']==me)
r=requests.get(url+'bureau_communications',headers=h,params={'id':'eq.'+other,'select':'id'})
check('ne lit pas une autre communication',r.status_code==200 and r.json()==[])
r=requests.get(url+'projects',headers=h,params={'id':'eq.'+p,'select':'id'})
check('ne lit pas le projet privé lié',r.status_code==200 and r.json()==[])
r=requests.patch(url+'bureau_communications?id=eq.'+c,headers=h,json={'body':'Texte fictif relu par le responsable'})
check('modifie son brouillon',r.status_code==200 and r.json()[0]['body']=='Texte fictif relu par le responsable')
r=requests.patch(url+'bureau_communications?id=eq.'+other,headers=h,json={'body':'Interdit'})
check('ne modifie pas une autre communication',r.status_code==200 and r.json()==[])
r=requests.patch(url+'bureau_communications?id=eq.'+c,headers=h,json={'owner_id':None})
check('ne change pas le responsable',r.status_code>=400)
r=requests.patch(url+'bureau_communications?id=eq.'+c,headers=h,json={'project_id':None})
check('ne change pas le projet lié',r.status_code>=400)
r=requests.patch(url+'bureau_communications?id=eq.'+c,headers=h,json={'status':'READY'})
check('ne valide pas lui-même',r.status_code>=400)
r=requests.post(url+'rpc/publish_communication',headers=h,json={'_id':c})
check('ne publie pas lui-même',r.status_code>=400)
r=requests.patch(url+'bureau_communications?id=eq.'+c,headers=h,json={'status':'IN_REVIEW'})
check('soumet au Bureau',r.status_code==200 and r.json()[0]['status']=='IN_REVIEW')
print('10/10 contrôles réussis')
