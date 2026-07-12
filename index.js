const express = require('express');
const cors = require('cors');
const yts = require('yt-search');
const youtubedl = require('youtube-dl-exec');
const path = require('path');
const fs = require('fs');
const os = require('os');

const app = express();
app.use(cors());

const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.json({ status: true, message: 'ISAAC-API is running.' });
});

// Search YouTube — matches Keith's response shape for compatibility
app.get('/search/yts', async (req, res) => {
  const query = req.query.query;
  if (!query) return res.status(400).json({ status: false, error: 'Missing query parameter.' });

  try {
    const search = await yts(query);
    const results = search.videos.slice(0, 10).map(v => ({
      title: v.title,
      url: v.url,
      duration: v.timestamp,
      views: v.views,
      thumbnail: v.thumbnail,
    }));
    res.json({ status: true, result: results });
  } catch (err) {
    res.status(500).json({ status: false, error: err.message });
  }
});

// Download audio (mp3)
app.get('/download/ytmp3', async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ status: false, error: 'Missing url parameter.' });

  try {
    const outputPath = path.join(os.tmpdir(), `${Date.now()}.mp3`);

    await youtubedl(url, {
      extractAudio: true,
      audioFormat: 'mp3',
      output: outputPath,
      format: 'bestaudio',
    });

    if (!fs.existsSync(outputPath)) {
      return res.status(500).json({ status: false, error: 'Download failed.' });
    }

    // Serve the file directly, then clean up
    res.download(outputPath, (err) => {
      fs.unlink(outputPath, () => {});
    });
  } catch (err) {
    res.status(500).json({ status: false, error: err.message });
  }
});

// Download video (mp4)
app.get('/download/ytmp4', async (req, res) => {
  const url = req.query.url;
  if (!url) return res.status(400).json({ status: false, error: 'Missing url parameter.' });

  try {
    const outputPath = path.join(os.tmpdir(), `${Date.now()}.mp4`);

    await youtubedl(url, {
      format: 'best[ext=mp4]',
      output: outputPath,
    });

    if (!fs.existsSync(outputPath)) {
      return res.status(500).json({ status: false, error: 'Download failed.' });
    }

    res.download(outputPath, (err) => {
      fs.unlink(outputPath, () => {});
    });
  } catch (err) {
    res.status(500).json({ status: false, error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`ISAAC-API listening on port ${PORT}`);
});
