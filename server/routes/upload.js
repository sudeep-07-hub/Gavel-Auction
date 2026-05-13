const express = require('express');
const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const auth = require('../middleware/auth');

const router = express.Router();

// Multer configuration — store files in memory as Buffer
const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPEG, PNG, and WebP images are allowed'), false);
    }
  },
});

// POST /api/upload/image (auth required, seller only)
router.post('/image', auth, (req, res) => {
  if (req.user.role !== 'seller' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only sellers can upload images' });
  }

  const singleUpload = upload.single('image');

  singleUpload(req, res, async (err) => {
    // Handle multer errors (file too large, wrong type, etc.)
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: 'Image must be under 5 MB' });
      }
      return res.status(400).json({ error: err.message || 'Invalid file upload' });
    }

    if (!req.file) {
      return res.status(400).json({ error: 'No image file provided. Use form field name "image".' });
    }

    try {
      // Upload buffer to Cloudinary using upload_stream
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'gavel-auctions',
            resource_type: 'image',
            format: 'webp', // Convert all uploads to webp for optimal delivery
            quality: 'auto:good',
          },
          (error, result) => {
            if (error) return reject(error);
            resolve(result);
          }
        );

        stream.end(req.file.buffer);
      });

      res.status(201).json({ imageUrl: result.secure_url });
    } catch (error) {
      console.error('Cloudinary upload error:', error);
      res.status(500).json({ error: 'Failed to upload image to cloud storage' });
    }
  });
});

module.exports = router;
