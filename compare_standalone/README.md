# Veris Compare - Standalone face similarity

This example shows how to use Veris Compare as a standalone face matching tool without any mobile SDK.

Send two images from your backend and get a 0-100 similarity score. No images are stored by Veris - they are deleted immediately after processing.

## Use cases

- Match a user's selfie against a stored reference photo from onboarding
- Compare two photos from different points in time
- Verify a face against an ID document photo
- Build a face similarity feature into any backend - no mobile app required

## Requirements

- Node.js >= 18
- A Veris Regular or Pro plan (Starter does not include Compare)
- Get a free sandbox key at https://verisinfra.com

## Setup

```bash
npm install
cp .env.example .env
# Add your Veris API key to .env
```

## Run

```bash
node index.js
```

## How it works

1. Your backend sends two images to `POST https://compare.verisinfra.com/v1/compare/files` or `/v1/compare/base64`
2. Veris runs ArcFace + RetinaFace on-server to compute cosine distance
3. You get back `match` (true/false), `confidence` (0-100), and `quotaRemaining`
4. Images are deleted immediately in a `finally` block - nothing is stored

## Confidence score guide

| Confidence | Interpretation |
|---|---|
| 70-100 | Strong match - very likely the same person |
| 50-69 | Possible match - recommend manual review |
| 0-49 | Likely different people |

The internal threshold is 0.68 cosine distance. Confidence above ~70 corresponds to a match above this threshold.
