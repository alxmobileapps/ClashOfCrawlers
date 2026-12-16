"""Read-only Google Play report: every track's releases, then a dry-run check (validate, never commit) of putting the newest bundle on closed testing."""
import json, os, requests
from google.oauth2 import service_account
from google.auth.transport.requests import Request
PKG = 'com.alxmobileapps.clashofcrawlers'
cred = service_account.Credentials.from_service_account_info(json.loads(os.environ['PLAY_SERVICE_ACCOUNT_JSON']), scopes=['https://www.googleapis.com/auth/androidpublisher'])
cred.refresh(Request()); H = {'Authorization': 'Bearer ' + cred.token}
B = f'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PKG}'
e = requests.post(f'{B}/edits', headers=H, json={}).json(); eid = e['id']
try:
    tr = requests.get(f'{B}/edits/{eid}/tracks', headers=H).json()
    for t in tr.get('tracks', []):
        for r in t.get('releases', []):
            print(f"TRACK {t['track']:<12} status={r.get('status'):<11} codes={r.get('versionCodes')} name={r.get('name')}")
    bs = requests.get(f'{B}/edits/{eid}/bundles', headers=H).json().get('bundles', [])
    codes = sorted(int(b['versionCode']) for b in bs); print('BUNDLES newest:', codes[-6:])
    top = str(codes[-1])
    for status in ('completed', 'draft'):
        body = {'track': 'alpha', 'releases': [{'versionCodes': [top], 'status': status, 'releaseNotes': [{'language': 'en-US', 'text': 'Bug fixes and improvements'}]}]}
        r = requests.put(f'{B}/edits/{eid}/tracks/alpha', headers=H, json=body)
        print(f'PUT alpha {top} {status}:', r.status_code, r.text[:600].replace('\n', ' '))
        v = requests.post(f'{B}/edits/{eid}:validate', headers=H)
        print(f'VALIDATE ({status}):', v.status_code, v.text[:900].replace('\n', ' '))
finally:
    requests.delete(f'{B}/edits/{eid}', headers=H); print('edit deleted (nothing committed)')
