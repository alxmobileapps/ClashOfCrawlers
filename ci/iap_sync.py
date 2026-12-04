"""Create / update every in-app product of the game in Google Play and App Store Connect.

Products come from ci/iap_catalog.json (id, type CONSUMABLE / NON_CONSUMABLE, USD price, name, desc).
Safe to run again: existing products are updated, missing ones are created.
  python3 ci/iap_sync.py play     (needs PLAY_SERVICE_ACCOUNT_JSON)
  python3 ci/iap_sync.py apple    (needs ASC_KEY_ID, ASC_ISSUER_ID, ASC_KEY_P8)
"""
import hashlib, json, os, sys, time
import requests

PKG = 'com.alxmobileapps.clashofcrawlers'
HERE = os.path.dirname(os.path.abspath(__file__))
CAT = json.load(open(os.path.join(HERE, 'iap_catalog.json')))
SHOT = os.path.join(HERE, 'iap_review.png')
which = sys.argv[1] if len(sys.argv) > 1 else 'both'
problems = []


# ---------------------------------------------------------------- Google Play
# Uses the new monetization API (onetimeproducts); the old inappproducts API is shut off for this app.
def play():
    from google.oauth2 import service_account
    from google.auth.transport.requests import Request
    cred = service_account.Credentials.from_service_account_info(
        json.loads(os.environ['PLAY_SERVICE_ACCOUNT_JSON']), scopes=['https://www.googleapis.com/auth/androidpublisher'])
    cred.refresh(Request())
    H = {'Authorization': 'Bearer ' + cred.token, 'Content-Type': 'application/json'}
    app = f'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/{PKG}'
    conv = {}
    ver = {'v': '2022/02'}

    def money(cur, val):
        units = int(val); nanos = int(round((float(val) - units) * 1e9))
        return {'currencyCode': cur, 'units': str(units), 'nanos': nanos}

    def regions(price):
        if price not in conv:
            u = float(price)
            r = requests.post(f'{app}/pricing:convertRegionPrices', headers=H, json={'price': money('USD', u)}, timeout=60)
            if not r.ok:
                raise RuntimeError(f'convertRegionPrices {price}: {r.status_code} {r.text[:300]}')
            j = r.json()
            cfg = [{'regionCode': rc, 'price': v['price'], 'availability': 'AVAILABLE'}
                   for rc, v in j.get('convertedRegionPrices', {}).items()]
            other = j.get('convertedOtherRegionsPrice', {})
            conv[price] = (cfg, other)
            ver['v'] = (j.get('regionVersion') or {}).get('version') or ver['v']
            print(f'Play price {price} USD -> {len(cfg)} regions (regions version {ver["v"]})')
        return conv[price]

    ok = 0
    for p in CAT:
        cfg, other = regions(p['price'])
        opt = {'purchaseOptionId': 'buy', 'buyOption': {'legacyCompatible': True},
               'regionalPricingAndAvailabilityConfigs': cfg}
        if other.get('usdPrice') and other.get('eurPrice'):
            opt['newRegionsConfig'] = {'usdPrice': other['usdPrice'], 'eurPrice': other['eurPrice'], 'availability': 'AVAILABLE'}
        body = {'packageName': PKG, 'productId': p['id'],
                'listings': [{'languageCode': 'en-US', 'title': p['name'][:55], 'description': p['desc'][:200]}],
                'purchaseOptions': [opt]}
        r = requests.patch(f"{app}/onetimeproducts/{p['id']}", headers=H, json=body, timeout=90,
                           params={'allowMissing': 'true', 'updateMask': 'listings,purchaseOptions',
                                   'regionsVersion.version': ver['v'],
                                   'latencyTolerance': 'PRODUCT_UPDATE_LATENCY_TOLERANCE_LATENCY_TOLERANT'})
        if r.ok:
            st = [o.get('state') for o in r.json().get('purchaseOptions', [])]
            if 'ACTIVE' not in st:
                a = requests.post(f"{app}/oneTimeProducts/{p["id"]}/purchaseOptions:batchUpdateStates", headers=H, timeout=60,
                                  json={'requests': [{'activatePurchaseOptionRequest': {
                                      'packageName': PKG, 'productId': p['id'], 'purchaseOptionId': 'buy',
                                      'latencyTolerance': 'PRODUCT_UPDATE_LATENCY_TOLERANCE_LATENCY_TOLERANT'}}]})
                if not a.ok:
                    problems.append(f"Play activate {p['id']}: {a.status_code} {a.text[:200]}")
                    print('!!', problems[-1]); continue
            ok += 1
        else:
            problems.append(f"Play {p['id']}: {r.status_code} {r.text[:400]}")
            print('!!', problems[-1])
            if r.status_code in (401, 403) or len(problems) > 5:
                break
    print(f'Play: {ok}/{len(CAT)} products created or updated (active)')


# ---------------------------------------------------------------- App Store Connect
def apple():
    import jwt
    API = 'https://api.appstoreconnect.apple.com'

    def H(json_ct=True):
        t = jwt.encode({'iss': os.environ['ASC_ISSUER_ID'], 'iat': int(time.time()), 'exp': int(time.time()) + 1100,
                        'aud': 'appstoreconnect-v1'}, os.environ['ASC_KEY_P8'], algorithm='ES256',
                       headers={'kid': os.environ['ASC_KEY_ID'], 'typ': 'JWT'})
        h = {'Authorization': 'Bearer ' + t}
        if json_ct:
            h['Content-Type'] = 'application/json'
        return h

    def call(m, path, what, **kw):
        r = requests.request(m, API + path, headers=H(), timeout=90, **kw)
        if r.status_code >= 400:
            problems.append(f'Apple {what}: {m} {path} {r.status_code} {r.text[:400]}')
            print('!!', problems[-1])
            return None
        return r.json() if r.text else {}

    app = call('GET', f'/v1/apps?filter[bundleId]={PKG}', 'app')['data'][0]['id']
    existing = {}
    nxt = f'/v1/apps/{app}/inAppPurchasesV2?limit=200'
    while nxt:
        j = call('GET', nxt, 'list') or {}
        for x in j.get('data', []):
            existing[x['attributes']['productId']] = x
        nxt = (j.get('links') or {}).get('next', '').replace(API, '') or None
    print('Apple: existing products', len(existing))
    terr = [t['id'] for t in (call('GET', '/v1/territories?limit=200', 'territories') or {'data': []})['data']]
    shot = open(SHOT, 'rb').read()
    done = 0
    for p in CAT:
        x = existing.get(p['id'])
        if not x:
            r = call('POST', '/v2/inAppPurchases', p['id'] + ' create', json={'data': {'type': 'inAppPurchases',
                     'attributes': {'name': p['name'][:30], 'productId': p['id'], 'inAppPurchaseType': p['type'],
                                    'reviewNote': 'Open the Store (or Upgrades for Full Upgrade) from the home screen.', 'familySharable': False},
                     'relationships': {'app': {'data': {'type': 'apps', 'id': app}}}}})
            if not r:
                continue
            x = r['data']
        iid = x['id']
        # English name + description
        locs = (call('GET', f'/v2/inAppPurchases/{iid}/inAppPurchaseLocalizations', p['id'] + ' locs') or {'data': []})['data']
        if not any(l['attributes']['locale'] == 'en-US' for l in locs):
            call('POST', '/v1/inAppPurchaseLocalizations', p['id'] + ' loc', json={'data': {'type': 'inAppPurchaseLocalizations',
                 'attributes': {'locale': 'en-US', 'name': p['name'][:30], 'description': p['desc'][:45]},
                 'relationships': {'inAppPurchaseV2': {'data': {'type': 'inAppPurchases', 'id': iid}}}}})
        # price (USA base, Apple fills the other countries)
        sched = call('GET', f'/v2/inAppPurchases/{iid}/iapPriceSchedule?include=manualPrices', p['id'] + ' price?')
        if not (sched and (sched.get('included') or [])):
            pts, url, pp = [], f'/v2/inAppPurchases/{iid}/pricePoints?filter[territory]=USA&limit=8000', None
            j = call('GET', url, p['id'] + ' pricepoints') or {'data': []}
            pp = next((q['id'] for q in j['data'] if q['attributes'].get('customerPrice') == p['price']), None)
            if not pp:
                problems.append(f"Apple {p['id']}: no USA price point {p['price']}")
            else:
                call('POST', '/v1/inAppPurchasePriceSchedules', p['id'] + ' set price', json={
                    'data': {'type': 'inAppPurchasePriceSchedules', 'relationships': {
                        'inAppPurchase': {'data': {'type': 'inAppPurchases', 'id': iid}},
                        'baseTerritory': {'data': {'type': 'territories', 'id': 'USA'}},
                        'manualPrices': {'data': [{'type': 'inAppPurchasePrices', 'id': '${p0}'}]}}},
                    'included': [{'type': 'inAppPurchasePrices', 'id': '${p0}', 'attributes': {'startDate': None},
                                  'relationships': {'inAppPurchasePricePoint': {'data': {'type': 'inAppPurchasePricePoints', 'id': pp}}}}]})
        # sold everywhere
        av = call('GET', f'/v2/inAppPurchases/{iid}/inAppPurchaseAvailability', p['id'] + ' availability?')
        if not (av and av.get('data')):
            call('POST', '/v1/inAppPurchaseAvailabilities', p['id'] + ' availability', json={'data': {'type': 'inAppPurchaseAvailabilities',
                 'attributes': {'availableInNewTerritories': True},
                 'relationships': {'inAppPurchase': {'data': {'type': 'inAppPurchases', 'id': iid}},
                                   'availableTerritories': {'data': [{'type': 'territories', 'id': t} for t in terr]}}}})
        # review screenshot
        rs = call('GET', f'/v2/inAppPurchases/{iid}/appStoreReviewScreenshot', p['id'] + ' screenshot?')
        if not (rs and rs.get('data')):
            r = call('POST', '/v1/inAppPurchaseAppStoreReviewScreenshots', p['id'] + ' reserve shot', json={'data': {
                'type': 'inAppPurchaseAppStoreReviewScreenshots', 'attributes': {'fileName': 'store.png', 'fileSize': len(shot)},
                'relationships': {'inAppPurchaseV2': {'data': {'type': 'inAppPurchases', 'id': iid}}}}})
            if r:
                sid = r['data']['id']
                for op in r['data']['attributes']['uploadOperations']:
                    hd = {h['name']: h['value'] for h in op.get('requestHeaders', [])}
                    requests.request(op['method'], op['url'], headers=hd, data=shot[op['offset']:op['offset'] + op['length']], timeout=120)
                call('PATCH', f'/v1/inAppPurchaseAppStoreReviewScreenshots/{sid}', p['id'] + ' commit shot', json={'data': {
                    'type': 'inAppPurchaseAppStoreReviewScreenshots', 'id': sid,
                    'attributes': {'uploaded': True, 'sourceFileChecksum': hashlib.md5(shot).hexdigest()}}})
        done += 1
    print(f'Apple: {done}/{len(CAT)} products set up')
    states = {}
    for x in (call('GET', f'/v1/apps/{app}/inAppPurchasesV2?limit=200', 'states') or {'data': []})['data']:
        states[x['attributes']['state']] = states.get(x['attributes']['state'], 0) + 1
    print('Apple product states:', states)


if which in ('play', 'both'):
    try:
        play()
    except Exception as e:
        problems.append(f'Play: {e!r}'); print('!!', problems[-1])
if which in ('apple', 'both'):
    try:
        apple()
    except Exception as e:
        problems.append(f'Apple: {e!r}'); print('!!', problems[-1])
print(f'\n{len(problems)} problem(s)')
for x in problems[:40]:
    print(' -', x)
