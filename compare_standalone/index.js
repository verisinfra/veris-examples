/**
 * Veris Compare: match two faces from your own server.
 *
 *   node index.js selfie.jpg id_photo.jpg   compare two files
 *   node index.js server                    start POST /compare and GET /quota
 */
require('dotenv').config({ quiet: true });
const { readFile } = require('node:fs/promises');
const express = require('express');
const multer = require('multer');
const { VerisCompare, VerisError } = require('./veris-compare');

const veris = new VerisCompare({ licenseKey: process.env.VERIS_LICENSE_KEY });

async function compareFiles(capturedPath, referencePath) {
  const [captured, reference] = await Promise.all([readFile(capturedPath), readFile(referencePath)]);
  const result = await veris.compare({ captured, reference });
  console.log(`Recommendation: ${result.recommendation}`);
  console.log(`Confidence:     ${result.confidence}% (match from ${result.threshold}%)`);
  console.log(`Flags:          ${result.flags.join(', ') || 'none'}`);
  console.log(`Quota left:     ${result.quota_remaining}`);
}

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// Put your own sign-in check in front of these routes before you use them for real.
app.post('/compare', upload.fields([{ name: 'captured', maxCount: 1 }, { name: 'reference', maxCount: 1 }]),
  async (req, res) => {
    const captured = req.files?.captured?.[0];
    const reference = req.files?.reference?.[0];
    if (!captured || !reference) {
      return res.status(400).json({ error: 'Send both images: captured and reference' });
    }
    try {
      const { recommendation, confidence, flags } = await veris.compare({
        captured: captured.buffer,
        reference: reference.buffer,
      });
      res.json({ recommendation, confidence, flags });
    } catch (err) {
      sendError(res, err);
    }
  });

app.get('/quota', async (req, res) => {
  try {
    const { used, remaining, period_end } = await veris.quota();
    res.json({ used, remaining, resetsAt: period_end });
  } catch (err) {
    sendError(res, err);
  }
});

function sendError(res, err) {
  if (err instanceof VerisError) return res.status(err.status).json({ error: err.code });
  console.error(err);
  res.status(502).json({ error: 'COMPARE_UNREACHABLE' });
}

if (require.main === module) {
  const [first, second] = process.argv.slice(2);
  if (first === 'server') {
    const port = process.env.PORT || 3000;
    app.listen(port, () => console.log(`Listening on http://localhost:${port}`));
  } else if (first && second) {
    compareFiles(first, second).catch((err) => {
      console.error(err instanceof VerisError ? `Veris error: ${err.code}` : err.message);
      process.exitCode = 1;
    });
  } else {
    console.log('Usage: node index.js <selfie.jpg> <id_photo.jpg>   or   node index.js server');
  }
}

module.exports = { app };
