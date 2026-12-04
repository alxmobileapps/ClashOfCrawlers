"""TestFlight status report through the App Store Connect API (read-only).

Prints the latest builds with their processing, export-compliance and internal-testing state,
and the beta groups with their testers. Changes nothing."""
import os, sys, time
import jwt, requests

BUNDLE = 'com.alxmobileapps.clashofcrawlers'
API = 'https://api.appstoreconnect.apple.com/v1'


def headers():
    t = jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': int(time.time()), 'exp': int(time.time()) + 1100,
                    'aud': 'appstoreconnect-v1'}, os.environ['ASC_KEY_P8'], algorithm='ES256',
                   headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})
    return {'Authorization': 'Bearer ' + t}


def get(path):
    r = requests.get(API + path, headers=headers(), timeout=60)
    if r.status_code >= 400:
        print(f'!! GET {path}: {r.status_code} {r.text[:600]}')
        return {'data': []}
    return r.json()


apps = get(f'/apps?filter[bundleId]={BUNDLE}')['data']
if not apps:
    sys.exit('app not found in App Store Connect for ' + BUNDLE)
app = apps[0]['id']
print('app', app, apps[0]['attributes']['name'])

b = get(f'/builds?filter[app]={app}&sort=-uploadedDate&limit=10&include=buildBetaDetail')
det = {i['id']: i['attributes'] for i in (b.get('included') or [])}
for x in b['data']:
    a = x['attributes']
    bd = x['relationships']['buildBetaDetail']['data']
    d = det.get(bd['id'], {}) if bd else {}
    print(f"build {a['version']}: processing={a['processingState']} expired={a['expired']} uploaded={a['uploadedDate']} "
          f"encryption={a.get('usesNonExemptEncryption')} internal={d.get('internalBuildState')} external={d.get('externalBuildState')}")

for g in get(f'/apps/{app}/betaGroups')['data']:
    t = get(f"/betaGroups/{g['id']}/betaTesters?limit=200")['data']
    print('group', g['attributes']['name'], 'internal=', g['attributes'].get('isInternalGroup'),
          'allBuilds=', g['attributes'].get('hasAccessToAllBuilds'), 'testers=', [y['attributes'].get('email') for y in t])


# --- optional: python3 ci/asc_testflight.py --add-tester EMAIL
# Creates the internal TestFlight group "Team" (gets every build automatically) if the app has none,
# and adds that App Store Connect user to it so builds show up in the TestFlight app.
if '--add-tester' in sys.argv:
    email = sys.argv[sys.argv.index('--add-tester') + 1].lower()
    H = dict(headers(), **{'Content-Type': 'application/json'})
    groups = [g for g in get(f'/apps/{app}/betaGroups')['data'] if g['attributes'].get('isInternalGroup')]
    if groups:
        grp = groups[0]
    else:
        r = requests.post(API + '/betaGroups', headers=H, timeout=60, json={'data': {'type': 'betaGroups',
            'attributes': {'name': 'Team', 'isInternalGroup': True, 'hasAccessToAllBuilds': True},
            'relationships': {'app': {'data': {'type': 'apps', 'id': app}}}}})
        print('create group:', r.status_code, r.text[:300])
        grp = r.json()['data']
    r = requests.post(API + '/betaTesters', headers=H, timeout=60, json={'data': {'type': 'betaTesters',
        'attributes': {'email': email},
        'relationships': {'betaGroups': {'data': [{'type': 'betaGroups', 'id': grp['id']}]}}}})
    print('add tester:', email, r.status_code, r.text[:300])
