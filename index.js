import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import { GoogleGenAI } from '@google/genai';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

const UPLOAD_DIR = path.join(__dirname, 'uploads');
fs.mkdir(UPLOAD_DIR, { recursive: true }).catch(console.error);

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

const API_KEY = process.env.GEMINI_API_KEY || "AIzaSyAOzqPXHmarmNGJVxhZjvNuLtCysDh3cvs";
console.log('API Key:', API_KEY ? '✅ ADA' : '❌ TIDAK ADA');

const AVAILABLE_MODELS = ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-1.0-pro"];
const DEFAULT_MODEL = "gemini-1.5-flash";
let currentModel = DEFAULT_MODEL;

const genAI = new GoogleGenAI({ apiKey: API_KEY });

function getModel(modelName) {
  return {
    generateContent: async (contents) => {
      return await genAI.models.generateContent({ model: modelName, contents });
    }
  };
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

app.post('/chat', async (req, res) => {
  try {
    const { message } = req.body;
    if (!message) return res.status(400).json({ success: false, error: 'Message is required' });

    const model = getModel(currentModel);
    const result = await model.generateContent(message);
    const responseText = result.text;

    res.json({ success: true, data: { message, response: responseText, model: currentModel } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

app.get('/health', (req, res) => {
  res.json({ status: 'OK', model: currentModel });
});

app.get('/list-models', (req, res) => {
  res.json({ success: true, models: AVAILABLE_MODELS, current_model: currentModel });
});

app.listen(PORT, () => {
  console.log(`🍳 ResepMudah running at http://localhost:${PORT}`);
});