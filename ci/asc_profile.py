"""Make sure the App ID has Sign in with Apple, then create a fresh App Store provisioning profile.

Uses the App Store Connect API key that already uploads to TestFlight. Writes the profile to
argv[1] and prints OK; on any problem prints the reason and exits 1 (the workflow then falls back
to the stored profile, without the Sign in with Apple entitlement)."""
import base64, os, subprocess, sys, time
import jwt, requests

BUNDLE = 'com.alxmobileapps.clashofcrawlers'
API = 'https://api.appstoreconnect.apple.com/v1'
out = sys.argv[1]
tok = jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': int(time.time()), 'exp': int(time.time()) + 1100,
                  'aud': 'appstoreconnect-v1'}, os.environ['ASC_KEY_P8'], algorithm='ES256',
                 headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})
H = {'Authorization': 'Bearer ' + tok, 'Content-Type': 'application/json'}

def call(method, path, **kw):
    r = requests.request(method, API + path, headers=H, timeout=60, **kw)
    if r.status_code >= 400:
        sys.exit(f'{method} {path}: {r.status_code} {r.text[:400]}')
    return r.json() if r.text else {}

bid = next(b['id'] for b in call('GET', f'/bundleIds?filter[identifier]={BUNDLE}&limit=50')['data']
           if b['attributes']['identifier'] == BUNDLE)
caps = [c['attributes']['capabilityType'] for c in call('GET', f'/bundleIds/{bid}/bundleIdCapabilities')['data']]
if 'APPLE_ID_AUTH' not in caps:
    call('POST', '/bundleIdCapabilities', json={'data': {'type': 'bundleIdCapabilities',
         'attributes': {'capabilityType': 'APPLE_ID_AUTH', 'settings': [{'key': 'APPLE_ID_AUTH_APP_CONSENT', 'options': [{'key': 'PRIMARY_APP_CONSENT'}]}]},
         'relationships': {'bundleId': {'data': {'type': 'bundleIds', 'id': bid}}}}})
    print('Sign in with Apple turned on for the App ID')

# the distribution certificate that is in the .p12 used for signing
pem = subprocess.run(['openssl', 'pkcs12', '-in', os.environ['P12_PATH'], '-nokeys', '-passin', 'pass:' + os.environ['IOS_P12_PASSWORD'], '-legacy'],
                     capture_output=True, text=True)
if pem.returncode:
    pem = subprocess.run(['openssl', 'pkcs12', '-in', os.environ['P12_PATH'], '-nokeys', '-passin', 'pass:' + os.environ['IOS_P12_PASSWORD']], capture_output=True, text=True)
serial = subprocess.run(['openssl', 'x509', '-noout', '-serial'], input=pem.stdout, capture_output=True, text=True).stdout.strip().split('=')[-1].lstrip('0').upper()
certs = call('GET', '/certificates?limit=200')['data']
cid = next((c['id'] for c in certs if c['attributes'].get('serialNumber', '').lstrip('0').upper() == serial), None)
if not cid:
    sys.exit('distribution certificate not found for serial ' + serial)

for p in call('GET', f'/bundleIds/{bid}/profiles?limit=50')['data']:
    if p['attributes']['name'].startswith('CoC CI AppStore'):
        call('DELETE', f"/profiles/{p['id']}")
prof = call('POST', '/profiles', json={'data': {'type': 'profiles',
       'attributes': {'name': f"CoC CI AppStore {os.environ.get('GITHUB_RUN_NUMBER', int(time.time()))}", 'profileType': 'IOS_APP_STORE'},
       'relationships': {'bundleId': {'data': {'type': 'bundleIds', 'id': bid}},
                         'certificates': {'data': [{'type': 'certificates', 'id': cid}]}}}})
open(out, 'wb').write(base64.b64decode(prof['data']['attributes']['profileContent']))
print('OK', prof['data']['attributes']['name'])
