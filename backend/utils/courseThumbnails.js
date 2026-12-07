const multer = require('multer');
const cloudinary = require('../config/cloudinary');

const formats = ['jpg', 'jpeg', 'png', 'webp'];
const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    fileFilter(req, file, callback) {
        if (imageTypes.includes(file.mimetype)) return callback(null, true);
        callback(Object.assign(new Error('Choose a JPEG, PNG, or WebP thumbnail.'), { statusCode: 400 }));
    },
});

function uploadThumbnail(buffer) {
    return new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream({
            folder: 'lms/course-thumbnails',
            resource_type: 'image',
            allowed_formats: formats,
            transformation: [{ width: 1200, height: 1200, crop: 'limit' }],
        }, (error, result) => {
            if (error) {
                if (error.http_code === 400) {
                    return reject(Object.assign(new Error('Could not read this thumbnail image.'), { statusCode: 400 }));
                }
                return reject(error);
            }
            resolve({ url: result.secure_url, publicId: result.public_id });
        }).end(buffer);
    });
}

async function deleteThumbnail(publicId) {
    if (!publicId) return;
    try {
        await cloudinary.uploader.destroy(publicId, { resource_type: 'image', invalidate: true });
    } catch (error) {
        // Keep the saved course usable if Cloudinary cleanup fails.
        console.error('Could not delete course thumbnail', publicId, error.message);
    }
}

module.exports = { receiveThumbnail: upload.single('thumbnail'), uploadThumbnail, deleteThumbnail };
