"""Upload a file to one Google Drive folder, full quality (stdlib only).  python3 tools/drive_upload.py FILE NAME
Env: DRIVE_CLIENT_ID, DRIVE_CLIENT_SECRET, DRIVE_REFRESH_TOKEN, DRIVE_FOLDER_ID. A file with the same name is replaced.
Run logs are public: never print tokens, ids or links."""
import hashlib, json, os, sys, urllib.error, urllib.parse, urllib.request

API = 'https://www.googleapis.com/drive/v3/files'
UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files'

def http(method, url, body=None, headers=None):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, body, headers or {}, method=method), timeout=600) as r:
            return json.loads(r.read() or b'{}'), r.headers
    except urllib.error.HTTPError as e:
        sys.exit(f'Google refused ({method}): HTTP {e.code} {e.reason}')

def upload(path, name, env, web=http):
    miss = [k for k in ('DRIVE_CLIENT_ID', 'DRIVE_CLIENT_SECRET', 'DRIVE_REFRESH_TOKEN', 'DRIVE_FOLDER_ID') if not env.get(k)]
    if miss: sys.exit('missing secrets: ' + ', '.join(miss) + ' (see docs/DRIVE_UPLOAD.md)')
    form = urllib.parse.urlencode(dict(client_id=env['DRIVE_CLIENT_ID'], client_secret=env['DRIVE_CLIENT_SECRET'],
                                       refresh_token=env['DRIVE_REFRESH_TOKEN'], grant_type='refresh_token')).encode()
    auth = {'Authorization': 'Bearer ' + web('POST', 'https://oauth2.googleapis.com/token', form)[0]['access_token']}
    folder, quoted = env['DRIVE_FOLDER_ID'], name.replace('\\', '\\\\').replace("'", "\\'")
    q = urllib.parse.urlencode({'q': f"'{folder}' in parents and name = '{quoted}' and trashed = false", 'fields': 'files(id)',
                                'supportsAllDrives': 'true', 'includeItemsFromAllDrives': 'true'})
    old = web('GET', f'{API}?{q}', headers=auth)[0].get('files', [])
    with open(path, 'rb') as f: data = f.read()
    meta = {'name': name} if old else {'name': name, 'parents': [folder]}
    method, url = ('PATCH', f"{UPLOAD}/{old[0]['id']}") if old else ('POST', UPLOAD)
    where = web(method, url + '?uploadType=resumable&supportsAllDrives=true&fields=md5Checksum', json.dumps(meta).encode(),
                auth | {'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': 'video/mp4'})[1]['Location']
    got = web('PUT', where, data, {'Content-Type': 'video/mp4'})[0]
    if got.get('md5Checksum') != hashlib.md5(data).hexdigest(): sys.exit('upload arrived damaged')
    return f"{'replaced' if old else 'uploaded'} {name}: {len(data) / 1e6:.1f} MB, checksum matches"

if __name__ == '__main__':
    print(upload(sys.argv[1], sys.argv[2], os.environ))
