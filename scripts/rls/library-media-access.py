"""Real Storage/RLS regression checks. Only explicitly minted temporary users and own fixtures.

Run --setup, then --check (PENDING / ACTIVE), then --cleanup. Keep the manifest in /tmp.
Session files are secrets and are never printed. No service key is used.
"""
import argparse
import json
import re
import uuid
from pathlib import Path
from urllib.parse import quote
import requests

parser = argparse.ArgumentParser()
parser.add_argument("action", choices=["setup", "check", "cleanup"])
parser.add_argument("--bureau", required=True)
parser.add_argument("--member")
parser.add_argument("--manifest", required=True)
parser.add_argument("--active", action="store_true")
args = parser.parse_args()
config = (Path(__file__).resolve().parents[2] / ".env").read_text()
url_match = re.search(r'VITE_SUPABASE_URL=["\']?([^"\'\n]+)', config)
key_match = re.search(r'VITE_SUPABASE_PUBLISHABLE_KEY=["\']?([^"\'\n]+)', config)
assert url_match and key_match
BASE, KEY = url_match.group(1), key_match.group(1)

def identity(path):
    value = json.loads(Path(path).read_text())
    session = value.get("session", value)
    assert session["user"]["email"].startswith("agent-test+"), "Temporary test users only"
    return session["user"]["id"], {"apikey": KEY, "Authorization": "Bearer " + session["access_token"], "Prefer": "return=representation"}

owner, bureau = identity(args.bureau)
manifest_path = Path(args.manifest)
assert str(manifest_path).startswith("/tmp/"), "Fixture manifests must remain outside the project"
state = {"owner": owner, "rows": {}, "files": []}

def req(method, path, headers=bureau, **kwargs):
    return requests.request(method, BASE + path, headers=headers, timeout=30, **kwargs)

def save():
    manifest_path.write_text(json.dumps(state))

def create(table, payload, label):
    response = req("POST", "/rest/v1/" + table, json=payload)
    assert response.status_code < 300, "Fixture creation failed: " + table
    row = response.json()[0]
    state["rows"][label] = {"table": table, "id": row["id"]}
    save()
    return row["id"]

def patch(table, row_id, payload):
    return req("PATCH", f"/rest/v1/{table}?id=eq.{row_id}", json=payload)

def document(label, **overrides):
    doc_id = create("documents", {"title": "RECETTE fichier temporaire " + label, "url": "", "uploaded_by": owner, "visibility": "ASSOCIATION", "sensitivity": "INTERNE", **overrides}, label)
    path = f"documents/{owner}/{doc_id}/{uuid.uuid4()}.pdf"
    state["files"].append(path)
    save()
    response = req("POST", "/storage/v1/object/blog-media/" + path, headers={**bureau, "Content-Type": "application/pdf", "Cache-Control": "max-age=0"}, data=b"%PDF-1.4\n% Temporary access fixture\n%%EOF")
    assert response.status_code < 300, "Fixture upload failed"
    response = patch("documents", doc_id, {"storage_path": path, "file_name": "recette.pdf", "mime_type": "application/pdf"})
    assert response.status_code < 300, "Fixture link failed"
    state["rows"][label]["path"] = path
    save()

def download(path, headers):
    return req("GET", "/storage/v1/object/blog-media/" + quote(path, safe="/") + "?cacheNonce=" + str(uuid.uuid4()), headers=headers)

if args.action == "setup":
    assert not manifest_path.exists(), "Do not overwrite a fixture manifest"
    save()
    guide = create("help_guides", {"title": "RECETTE guide temporaire", "author_id": owner, "status": "PUBLISHED", "visibility": "PRO_BUREAU"}, "guide")
    project = create("projects", {"title": "RECETTE projet temporaire", "owner_id": owner, "created_by": owner, "visibility": "BUREAU"}, "project")
    sheet = create("job_sheets", {"role_title": "RECETTE fiche temporaire", "member_id": owner, "visibility": "PRO_BUREAU"}, "sheet")
    meeting = create("governance_records", {"title": "RECETTE réunion temporaire", "created_by": owner}, "meeting")
    document("internal")
    document("bureau", visibility="BUREAU", sensitivity="SENSIBLE")
    document("guide-file", context_type="HELP_GUIDE", context_id=guide)
    document("project-file", context_type="PROJECT", context_id=project)
    document("sheet-file", context_type="JOB_SHEET", context_id=sheet)
    document("meeting-file", context_type="MEETING", context_id=meeting)
    create("documents", {"title": "RECETTE lien guide temporaire", "url": "https://lavoixduchien.fr/", "uploaded_by": owner, "visibility": "ASSOCIATION", "sensitivity": "INTERNE", "context_type": "HELP_GUIDE", "context_id": guide}, "guide-link")
    media = f"pdf/{uuid.uuid4()}.pdf"
    state["files"].append(media); save()
    assert req("POST", "/storage/v1/object/blog-media/" + media, headers={**bureau, "Content-Type": "application/pdf"}, data=b"%PDF-1.4\n%%EOF").status_code < 300
    post = create("blog_posts", {"title": "RECETTE article temporaire", "slug": str(uuid.uuid4()), "status": "DRAFT", "author_id": owner, "attachment_path": media}, "post")
    state["rows"]["post"]["path"] = media; save()
    print("Fixtures créées ; aucun contenu de membre modifié.")
else:
    state = json.loads(manifest_path.read_text())
    assert state["owner"] == owner, "Only the fixture owner can check or clean this manifest"
    if args.action == "cleanup":
        assert req("DELETE", "/storage/v1/object/blog-media", json={"prefixes": state["files"]}).status_code < 300
        for label, row in reversed(list(state["rows"].items())):
            assert req("DELETE", f'/rest/v1/{row["table"]}?id=eq.{row["id"]}').status_code < 300, "Fixture cleanup failed"
        for row in state["rows"].values():
            response = req("GET", f'/rest/v1/{row["table"]}?id=eq.{row["id"]}&select=id')
            assert response.status_code < 300 and response.json() == [], "Fixture still exists"
        print("Toutes les lignes et pièces jointes du manifeste ont été supprimées et vérifiées.")
    else:
        assert args.member
        member_id, member = identity(args.member)
        assert member_id != owner
        checks = 0

        def check(result, label):
            global checks
            assert result, label
            checks += 1
            print("OK : " + label)

        for label in ["internal", "bureau", "guide-file", "project-file", "sheet-file", "meeting-file"]:
            path = state["rows"][label]["path"]
            check(download(path, bureau).status_code == 200, "Bureau lit " + label)
            check(download(path, {"apikey": KEY}).status_code >= 400, "Visiteur bloqué : " + label)
            permitted = args.active and label == "internal"
            check((download(path, member).status_code == 200) == permitted, "Droits membre : " + label)
            metadata = req("GET", f'/rest/v1/documents?id=eq.{state["rows"][label]["id"]}&select=id,file_name', headers=member)
            check(metadata.status_code == 200 and bool(metadata.json()) == permitted, "Métadonnées respectent les mêmes droits : " + label)
            sign = req("POST", "/storage/v1/object/sign/blog-media/" + path, headers=member, json={"expiresIn": 60})
            check((sign.status_code < 300) == permitted, "Signature respecte les droits : " + label)
        guide_id = state["rows"]["guide"]["id"]
        guide_path = state["rows"]["guide-file"]["path"]
        guide_link = state["rows"]["guide-link"]["id"]
        links = req("GET", f"/rest/v1/documents?id=eq.{guide_link}&select=id,url", headers=member)
        check(links.status_code == 200 and links.json() == [], "Lien externe du guide privé invisible")
        for label in ["internal", "bureau", "guide-link"]:
            shared = req("POST", "/rest/v1/rpc/can_share_entity", json={"_user_id": owner, "_entity_type": "document", "_entity_id": state["rows"][label]["id"]})
            check(shared.status_code == 200 and shared.json() is False, "Aucun partage public de la pièce : " + label)
        if args.active:
            check(patch("help_guides", guide_id, {"visibility": "ALL"}).status_code < 300, "Guide partagé explicitement")
            check(download(guide_path, member).status_code == 200, "Pièce du guide visible avec le guide")
            links = req("GET", f"/rest/v1/documents?id=eq.{guide_link}&select=id,url", headers=member)
            check(links.status_code == 200 and len(links.json()) == 1, "Lien du guide explicitement partagé visible")
            check(patch("help_guides", guide_id, {"visibility": "PRO_BUREAU"}).status_code < 300, "Guide restreint à nouveau")
            check(download(guide_path, member).status_code >= 400, "Retrait de visibilité pris en compte immédiatement")
        upload = req("POST", "/storage/v1/object/blog-media/documents/" + member_id + "/" + str(uuid.uuid4()) + "/unauthorized.pdf", headers={**member, "Content-Type": "application/pdf"}, data=b"%PDF-1.4\n%%EOF")
        check(upload.status_code >= 400, "Un membre sans droits ne peut pas envoyer un fichier")
        post = state["rows"]["post"]
        check(download(post["path"], member).status_code >= 400, "Pièce du brouillon privée")
        check(patch("blog_posts", post["id"], {"status": "PUBLISHED"}).status_code < 300, "Publication par le Bureau")
        check(download(post["path"], member).status_code == 200, "Pièce publiée accessible aux lecteurs de l’article")
        check(patch("blog_posts", post["id"], {"status": "DRAFT"}).status_code < 300, "Retour en brouillon")
        check(download(post["path"], member).status_code >= 400, "Pièce non publiée redevenue privée")
        forbidden = patch("blog_posts", post["id"], {"attachment_path": state["rows"]["bureau"]["path"]})
        check(forbidden.status_code >= 400, "Impossible de publier une pièce interne comme média du Journal")
        foreign = patch("documents", state["rows"]["internal"]["id"], {"storage_path": state["rows"]["bureau"]["path"]})
        check(foreign.status_code >= 400, "Impossible de rattacher le fichier d’un autre document")
        print(f"{checks} contrôles réussis ({'ACTIVE' if args.active else 'PENDING'}).")