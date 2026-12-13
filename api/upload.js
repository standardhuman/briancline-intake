import { put } from '@vercel/blob';
import { IncomingForm } from 'formidable';
import fs from 'fs';
import { reportError } from './_sentry.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const form = new IncomingForm({ maxFileSize: 4 * 1024 * 1024 });

    const { fields, files } = await new Promise((resolve, reject) => {
      form.parse(req, (err, fields, files) => {
        if (err) reject(err);
        else resolve({ fields, files });
      });
    });

    const file = files.file?.[0] || files.file;
    const type = fields.type?.[0] || fields.type || 'file';

    if (!file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    // Read file buffer
    const fileBuffer = fs.readFileSync(file.filepath);

    // Generate unique filename
    const timestamp = Date.now();
    // Only images and voice notes, never HTML or scripts on a public URL
    const EXT = {
      'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp', 'image/heic': 'heic',
      'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/ogg': 'ogg',
    };
    const mime = (file.mimetype || '').split(';')[0];
    const extension = EXT[mime];
    if (!extension) {
      fs.unlinkSync(file.filepath);
      return res.status(400).json({ error: 'Only images and audio are accepted' });
    }
    const filename = `intake/${type}/${timestamp}-${Math.random().toString(36).substring(7)}.${extension}`;

    // Upload to Vercel Blob
    const blob = await put(filename, fileBuffer, {
      access: 'public',
      contentType: mime,
    });

    // Clean up temp file
    fs.unlinkSync(file.filepath);

    return res.status(200).json({ url: blob.url });
  } catch (error) {
    console.error('Upload error:', error);
    await reportError(error, { route: 'upload' });
    return res.status(500).json({ error: 'Upload failed' });
  }
}
