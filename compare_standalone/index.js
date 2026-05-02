/**
 * Veris Compare - standalone face similarity example
 *
 * This example shows three common patterns:
 *   1. Compare two local image files
 *   2. Compare from base64 (e.g. images from a database)
 *   3. Express.js endpoint that accepts two image uploads
 *
 * No mobile SDK needed - this is pure server-side.
 */

require('dotenv').config();
const { VerisCompare, VerisError } = require('veris-node-sdk');
const express = require('express');
const multer = require('multer');
const fs = require('fs');

const veris = new VerisCompare({
  apiKey: process.env.VERIS_API_KEY,
});

// -------------------------------------------------------------------
// Pattern 1: Script - compare two local files and print the result
// -------------------------------------------------------------------
async function runScriptExample() {
  console.log('Comparing faces...\n');

  try {
    const result = await veris.compareFiles({
      captured: './sample-images/selfie.jpg',
      reference: './sample-images/id_photo.jpg',
    });

    console.log('Result:');
    console.log(`  Match:      ${result.match}`);
    console.log(`  Confidence: ${result.confidence.toFixed(1)}%`);
    console.log(`  Distance:   ${result.distance}`);
    console.log(`  Quota left: ${result.quotaRemaining}`);
  } catch (err) {
    if (err instanceof VerisError) {
      if (err.code === 'FACE_NOT_DETECTED') {
        console.error('No face detected in one or both images');
      } else {
        console.error(`Veris error: ${err.code} - ${err.message}`);
      }
    } else {
      throw err;
    }
  }
}

// -------------------------------------------------------------------
// Pattern 2: Compare from base64 (e.g. images loaded from a database)
// -------------------------------------------------------------------
async function compareFromBase64(capturedB64, referenceB64) {
  const result = await veris.compareBase64({ capturedB64, referenceB64 });
  return {
    match: result.match,
    confidence: result.confidence,
  };
}

// -------------------------------------------------------------------
// Pattern 3: Express API - POST /compare with two image file uploads
// -------------------------------------------------------------------
const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

app.post('/compare', upload.fields([
  { name: 'captured', maxCount: 1 },
  { name: 'reference', maxCount: 1 },
]), async (req, res) => {
  const capturedFile = req.files?.['captured']?.[0];
  const referenceFile = req.files?.['reference']?.[0];

  if (!capturedFile || !referenceFile) {
    return res.status(400).json({ error: 'Both captured and reference images are required' });
  }

  try {
    const result = await veris.compareBuffers({
      captured: capturedFile.buffer,
      reference: referenceFile.buffer,
    });

    res.json({
      match: result.match,
      confidence: result.confidence,
      quotaRemaining: result.quotaRemaining,
    });
  } catch (err) {
    if (err instanceof VerisError) {
      const status = {
        FACE_NOT_DETECTED: 422,
        QUOTA_EXCEEDED: 429,
        RATE_LIMITED: 429,
        SUBSCRIPTION_INACTIVE: 402,
        COMPARE_NOT_IN_PLAN: 403,
        SANDBOX_COMPARE_LIMIT_REACHED: 403,
      }[err.code] ?? 500;

      return res.status(status).json({ error: err.code, message: err.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/quota', async (req, res) => {
  try {
    const quota = await veris.getQuota();
    res.json(quota);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch quota' });
  }
});

// Run as script if called directly, otherwise export for use as a module
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args[0] === 'server') {
    const port = process.env.PORT || 3000;
    app.listen(port, () => console.log(`Compare server running on port ${port}`));
  } else {
    runScriptExample();
  }
}

module.exports = { compareFromBase64, app };
