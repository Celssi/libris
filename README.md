# Libris

EPUB- ja PDF-kirjasto sekä lukija. Ajaa Cloud Runissa (`celssi`, `europe-north1`). Kirjat ovat Cloud Storagessa, katalogi ja lukutila Firestoressa, kirjautuminen Firebase Authissa.

Sisäänpääsy on rajattu `NEXT_PUBLIC_ALLOWED_EMAILS`-listaan (pilkuilla erotetut osoitteet).

## Ominaisuudet

- Google-kirjautuminen sallituille tilille
- Katalogi, haku, suodattimet ja lukijan asetukset
- Lukukohta, kirjanmerkit ja kannet
- Skannaus Cloud Storage -bucketista

## Teknologiat

- Next.js 16, React 19, TypeScript
- Firebase Authentication ja Firestore
- Cloud Storage, Cloud Build ja Cloud Run

## Kehitys

```bash
cp .env.example .env
# täytä Firebase-arvot ja LIBRIS_BOOKS_BUCKET
gcloud auth application-default login
npm install
npm run dev
```

Avaa [http://localhost:8888](http://localhost:8888).

## Kirjat buckettiin

```bash
gcloud storage buckets create gs://celssi-libris-books \
  --project=celssi \
  --location=europe-north1 \
  --uniform-bucket-level-access

gcloud storage rsync --recursive /polku/kirjoihin gs://celssi-libris-books
```

Älä anna bucketille julkista ACL:ää. Cloud Runin palvelutili tarvitsee objektien listauksen ja luvun (`roles/storage.objectAdmin` tai `objectViewer` + kirjoitus kansille).

## Deploy

Bucket `gs://celssi-libris-books` on luotu projektiin `celssi`. Cloud Build -trigger vaatii, että GitHub-repo `Celssi/libris` on kytketty Cloud Buildiin (sama GitHub-app kuin muissa Celssi-repositoroissa):

1. [Yhdistä repo](https://console.cloud.google.com/cloud-build/triggers;region=global/connect?project=celssi)
2. Luo trigger:

```bash
gcloud builds triggers create github \
  --name=libris \
  --repo-name=libris \
  --repo-owner=Celssi \
  --branch-pattern='^main$' \
  --build-config=cloudbuild.yaml \
  --project=celssi \
  --description='Build and deploy to Cloud Run service libris on push to "^main$"' \
  --include-logs-with-status \
  --service-account=projects/celssi/serviceAccounts/334017779319-compute@developer.gserviceaccount.com
```

Sen jälkeen push `main`-haaraan ajaa `cloudbuild.yaml`: image Artifact Registryyn ja Cloud Run -palvelu `libris` alueelle `europe-north1`.

Firebase-clientin arvot tulevat Kirjaston Secret Manager -salaisuuksista (`KIRJASTO_FIREBASE_*`). Lisää Cloud Run -hostname Firebase Authin Authorized domains -listaan, kun palvelu on pystyssä.
