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
