"""Five selected security regressions, against disposable Lovable test accounts only.

Run with SECURITY_MEMBER_SESSION and SECURITY_BUREAU_SESSION pointing to private
session files, and SECURITY_EVIDENCE pointing outside the repository. Modes:
active creates scoped fixtures and verifies positive/negative access; revoked
verifies access after a privileged operator suspends/excludes the test member.
Cleanup is privileged and must use only the identifiers in the evidence manifest.
"""
import json
import os
import re
import sys
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parents[2]
config = (ROOT / '.env').read_text()
url_match = re.search(r'VITE_SUPABASE_URL=["\']?([^"\'\n]+)', config)
key_match = re.search(r'VITE_SUPABASE_PUBLISHABLE_KEY=["\']?([^"\'\n]+)', config)
assert url_match and key_match
BASE, KEY = url_match.group(1), key_match.group(1)
EVIDENCE = Path(os.environ['SECURITY_EVIDENCE'])
assert str(EVIDENCE).startswith('/tmp/browser/'), 'Private evidence only'

def identity(variable):
    session = json.loads(Path(os.environ[variable]).read_text())['session']
    assert session['user']['email'].startswith('agent-test+'), 'Disposable accounts only'
    return session['user']['id'], {'apikey': KEY, 'Authorization': 'Bearer ' + session['access_token'], 'Prefer': 'return=representation'}

M, MH = identity('SECURITY_MEMBER_SESSION')
B, BH = identity('SECURITY_BUREAU_SESSION')
assert M != B
state = json.loads(EVIDENCE.read_text()) if EVIDENCE.exists() else {'users': [M, B], 'rows': [], 'checks': []}
assert state['users'] == [M, B]

def save():
    EVIDENCE.write_text(json.dumps(state, indent=2))

def call(method, path, headers=MH, **kwargs):
    return requests.request(method, BASE + '/rest/v1/' + path, headers=headers, timeout=30, **kwargs)

def check(label, success):
    state['checks'].append({'label': label, 'ok': bool(success)})
    save()
    print(('PASS ' if success else 'FAIL ') + label)
    assert success, label

def rpc(name, data, headers=MH):
    return call('POST', 'rpc/' + name, headers, json=data)

def create(table, data, headers=BH):
    response = call('POST', table + '?select=id', headers, json=data)
    assert response.status_code == 201, (table, response.status_code)
    row = response.json()[0]
    state['rows'].append({'table': table, 'id': row['id']})
    save()
    return row['id']

def empty(table, identifier, headers=MH):
    response = call('GET', table + '?select=id&id=eq.' + identifier, headers)
    return response.status_code == 200 and response.json() == []

if sys.argv[1] == 'active':
    assert not state['rows'], 'Never duplicate fixtures'
    p = create('projects', {'title': 'RECETTE Sécurité Projet', 'owner_id': M, 'created_by': B, 'visibility': 'BUREAU', 'status': 'COMPLETED'})
    pm = create('project_members', {'project_id': p, 'user_id': M, 'project_role': 'COORDINATOR', 'participation_status': 'ACTIVE'})
    t = create('tasks', {'title': 'RECETTE Sécurité Tâche', 'project_id': p, 'created_by': M, 'assigned_user_id': M})
    c = create('comments', {'entity_type': 'task', 'entity_id': t, 'author_id': M, 'body': 'Message fictif pour vérifier le retrait des accès.'}, MH)
    c_other = create('comments', {'entity_type': 'task', 'entity_id': t, 'author_id': B, 'body': 'Message fictif du Bureau.'})
    a = create('activities', {'title': 'RECETTE Sécurité Activité', 'created_by': B, 'referent_id': M, 'is_public': False, 'date': '2026-12-20T10:00:00Z'})
    e = create('events', {'title': 'RECETTE Sécurité Événement', 'created_by': B, 'referent_id': M, 'visibility': 'ASSOCIATION', 'start_date': '2026-12-20T10:00:00Z'})
    i = create('inventory', {'name': 'RECETTE Sécurité Matériel', 'type': 'MATERIEL', 'quantity': 2, 'visibility': 'MEMBERS', 'unit_price': 123.45})
    state.update(project=p, membership=pm, task=t, comment=c, other_comment=c_other, activity=a, event=e, inventory=i)
    save()
    own = rpc('is_project_coordinator', {'_user_id': M, '_project_id': p})
    check('Coordinator can check own responsibility', own.status_code == 200 and own.json() is True)
    other = rpc('is_project_coordinator', {'_user_id': M, '_project_id': p}, BH)
    check('Cannot probe another coordinator', other.status_code == 200 and other.json() is False)
    for activity, event in [(a, None), (None, e)]:
        params = {'_user_id': M, '_activity_id': activity, '_event_id': event}
        response = rpc('can_validate_registration', params)
        check('Referent can check own validation rights', response.status_code == 200 and response.json() is True)
        response = rpc('can_validate_registration', params, BH)
        check('Cannot probe another validator', response.status_code == 200 and response.json() is False)
    response = rpc('can_validate_registration', {'_user_id': B, '_activity_id': a, '_event_id': None}, BH)
    check('Bureau retains own validation rights', response.status_code == 200 and response.json() is True)
    for name, params in [('is_project_coordinator', {'_user_id': M, '_project_id': p}), ('can_validate_registration', {'_user_id': M, '_activity_id': a, '_event_id': None})]:
        response = rpc(name, params, {'apikey': KEY})
        check('Anonymous helper execution denied', response.status_code in (401, 403))
    check('Active owner can read completed project', not empty('projects', p))
    check('Active assignee can read task discussion', not empty('comments', c_other))
    response = call('GET', 'inventory?select=id,name,quantity&id=eq.' + i)
    check('Member retains safe material information', response.status_code == 200 and len(response.json()) == 1)
    for projection in ['unit_price', '*']:
        response = call('GET', 'inventory?select=' + projection + '&id=eq.' + i)
        check('Direct material price read denied: ' + projection, response.status_code in (401, 403))
    response = rpc('inventory_purchase_prices', {})
    check('Member price projection is empty', response.status_code == 200 and response.json() == [])
    response = rpc('inventory_purchase_prices', {}, BH)
    check('Bureau retains exact material price', response.status_code == 200 and any(r['inventory_id'] == i and float(r['unit_price']) == 123.45 for r in response.json()))
    response = call('PATCH', 'tasks?id=eq.' + t, json={'description': 'Mise à jour fictive par le coordinateur.'})
    check('Coordinator retains task editing', response.status_code == 200 and len(response.json()) == 1)
else:
    assert sys.argv[1] == 'revoked'
    p, t = state['project'], state['task']
    check('Excluded or suspended owner cannot read old project', empty('projects', p))
    response = rpc('can_view_project', {'_user_id': M, '_project_id': p})
    check('Project helper denies inactive owner', response.status_code == 200 and response.json() is False)
    check('Inactive assignee cannot read task', empty('tasks', t))
    for c in [state['comment'], state['other_comment']]:
        check('Inactive author or assignee cannot read comments', empty('comments', c))
    response = rpc('can_view_comment_target', {'_user_id': M, '_type': 'task', '_id': t})
    check('Comment visibility helper denies inactive assignee', response.status_code == 200 and response.json() is False)
    check('Bureau retains access to project', not empty('projects', p, BH))
    check('Bureau retains access to moderated discussion', not empty('comments', state['comment'], BH))
print(str(len(state['checks'])) + ' targeted API checks recorded')
