# Upload otomatis ke Google Drive (sekali setup, dari HP)
Jangan kirim nilai rahasia ke chat atau simpan di file repo. Kalau browser HP menampilkan versi mobile, pilih "Situs desktop".

## 1. Google
1. https://console.cloud.google.com → buat/pilih project (boleh project Micro Build yang sudah ada).
2. APIs & Services → Library → aktifkan **Google Drive API**.
3. OAuth consent screen: audience **External**, lalu **Publish app** (status "Testing" mati setelah 7 hari).
4. Clients → Create client → **Web application** → redirect URI: `https://developers.google.com/oauthplayground`. Simpan client ID + secret.

## 2. Token
1. https://developers.google.com/oauthplayground → ikon gear → **Use your own OAuth credentials** → isi ID + secret. Access type **Offline**.
2. Scope: `https://www.googleapis.com/auth/drive` → Authorize → pilih akun yang bisa **menulis** ke folder tujuan.
3. **Exchange authorization code for tokens** → salin **Refresh token**.

Scope ini memberi akses ke seluruh Drive akun itu. Cabut kapan saja: https://myaccount.google.com/permissions

## 3. GitHub
Repo → Settings → Secrets and variables → Actions → New repository secret:

| Nama | Isi |
|---|---|
| `DRIVE_CLIENT_ID` | client ID |
| `DRIVE_CLIENT_SECRET` | client secret |
| `DRIVE_REFRESH_TOKEN` | refresh token |
| `DRIVE_FOLDER_ID` | bagian terakhir link folder (setelah `/folders/`) |

## Pakai
Setelah episode disetujui: Actions → **drive** → Run workflow → isi `kb-eps1` (atau ubah `drive/request.json` di main).
File bernama sama di folder diganti, bukan digandakan.
