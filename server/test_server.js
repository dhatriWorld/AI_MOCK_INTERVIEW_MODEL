import express from 'express';
import { askGemini } from './src/services/gemini.service.js';

const app = express();

app.get('/test', async (req, res) => {
  try {
    const result = await askGemini('Say hello');
    res.json({ success: true, result });
  } catch (err) {
    console.error('TEST ERROR:', err);
    res.status(500).json({ success: false, error: err.message, stack: err.stack });
  }
});

app.listen(5001, () => console.log('Test server on 5001'));
