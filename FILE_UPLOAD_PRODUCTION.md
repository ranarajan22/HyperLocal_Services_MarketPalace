# ⚠️ File Upload Configuration for Production

## Current Setup
The application currently uses **local disk storage** for file uploads (images, documents) via Multer. Files are stored in `backend/uploads/` directory.

## Production Deployment Issues

### ❌ Problem with Render (and most cloud platforms):
- **Ephemeral file system**: Render's free tier uses ephemeral storage
- **Files are deleted** when the service restarts/redeploys
- **Not shared** across multiple instances
- **Not backed up**

### ✅ Recommended Solutions

#### Option 1: Use Cloud Storage (Recommended)
Integrate a cloud storage service:

**AWS S3** (Most popular)
- Install: `npm install aws-sdk multer-s3`
- Free tier: 5GB storage
- [AWS S3 Setup Guide](https://aws.amazon.com/s3/)

**Cloudinary** (Image-focused)
- Install: `npm install cloudinary multer-storage-cloudinary`
- Free tier: 25GB storage
- [Cloudinary Setup](https://cloudinary.com/)

**Google Cloud Storage**
- Install: `npm install @google-cloud/storage multer-gcs`
- Free tier: 5GB storage
- [GCS Setup Guide](https://cloud.google.com/storage)

#### Option 2: Use Render Persistent Disks (Paid)
- Render offers persistent disks on paid plans
- Costs start at $7/month
- [Render Persistent Disks](https://render.com/docs/disks)

## Quick Implementation Guide

### Using Cloudinary (Easiest for images):

1. **Sign up** at [cloudinary.com](https://cloudinary.com)

2. **Install dependencies**:
   ```bash
   cd backend
   npm install cloudinary multer-storage-cloudinary
   ```

3. **Update backend/.env**:
   ```
   CLOUDINARY_CLOUD_NAME=your_cloud_name
   CLOUDINARY_API_KEY=your_api_key
   CLOUDINARY_API_SECRET=your_api_secret
   ```

4. **Update middleware/upload.js**:
   ```javascript
   const cloudinary = require('cloudinary').v2;
   const { CloudinaryStorage } = require('multer-storage-cloudinary');
   const multer = require('multer');

   cloudinary.config({
     cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
     api_key: process.env.CLOUDINARY_API_KEY,
     api_secret: process.env.CLOUDINARY_API_SECRET
   });

   const storage = new CloudinaryStorage({
     cloudinary: cloudinary,
     params: {
       folder: 'hyperlocal-services',
       allowed_formats: ['jpg', 'jpeg', 'png', 'pdf'],
       transformation: [{ width: 1000, height: 1000, crop: 'limit' }]
     }
   });

   const upload = multer({ 
     storage: storage,
     limits: { fileSize: 5 * 1024 * 1024 }
   });

   module.exports = upload;
   ```

5. **Update Render environment variables** with Cloudinary credentials

## Current State

⚠️ **For now, the app will work on Render, but:**
- Uploaded files will be lost on service restart
- Not suitable for production use
- Implement cloud storage before going live

## Development vs Production

- **Development**: Local disk storage works fine
- **Production**: **MUST** use cloud storage

## Testing File Uploads

After implementing cloud storage:
1. Upload a file through the app
2. Restart the Render service
3. Verify the file is still accessible
4. Check your cloud storage dashboard

---

**Need help?** Check the Cloudinary or AWS S3 documentation for detailed setup guides.
