# Veris Compare: match two faces from your server

Send two images from your backend and get a similarity score and a recommendation. No mobile SDK needed. Veris does not store the images.

## Use it to

- Match a selfie against the photo on an ID
- Match a returning user against the face you verified at sign-up
- Check a face before a password reset or a large transfer

## You need

- Node.js 20 or later
- A Veris license key. [Sign up](https://dashboard.verisinfra.com/signup) for a free sandbox key, which includes 10 comparisons in total. Every paid plan includes Compare.

## Run it

```bash
npm install
cp .env.example .env      # then add your license key
node index.js selfie.jpg id_photo.jpg
```

Or start a small server with `POST /compare` and `GET /quota`:

```bash
node index.js server
curl -F captured=@selfie.jpg -F reference=@id_photo.jpg http://localhost:3000/compare
```

`veris-compare.js` is the whole client. Copy it into your own project if it helps.

## What comes back

```json
{
  "match": true,
  "confidence": 96.4,
  "threshold": 85,
  "use_case": "kyc_onboarding",
  "flags": [],
  "recommendation": "accept",
  "quota_remaining": 742
}
```

This is shortened. The [full response](https://docs.verisinfra.com/compare#response) also describes each face.

Act on `recommendation`: `accept`, `manual_review` or `reject`. `confidence` is a similarity score from 0 to 100, and `match` is true when it reaches `threshold`. The threshold comes from `use_case`; see the [current values](https://docs.verisinfra.com/compare#use-cases).

## Errors

Error codes arrive inside `detail`, for example `{ "detail": { "error": "FACE_NOT_DETECTED" } }`. The [full list](https://docs.verisinfra.com/compare#errors) says what to do for each one.
