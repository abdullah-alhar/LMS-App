const multer = require('multer');
const cloudinary = require('../config/cloudinary');

const formats = ['jpg', 'jpeg', 'png', 'webp'];
const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    fileFilter(req, file, callback) {
        if (imageTypes.includes(file.mimetype)) return callback(null, true);
        callback(Object.assign(new Error('Choose a JPEG, PNG, or WebP image.'), { statusCode: 400 }));
    },
});

function uploadImage(buffer, folder, maxSize) {
    return new Promise((resolve, reject) => {
        cloudinary.uploader.upload_stream({
            folder,
            resource_type: 'image',
            allowed_formats: formats,
            transformation: [{ width: maxSize, height: maxSize, crop: 'limit' }],
        }, (error, result) => {
            if (error) {
                if (error.http_code === 400) {
                    return reject(Object.assign(new Error('Could not read this image.'), { statusCode: 400 }));
                }
                return reject(error);
            }
            resolve({ url: result.secure_url, publicId: result.public_id });
        }).end(buffer);
    });
}

async function deleteImage(publicId) {
    if (!publicId) return;
    try {
        await cloudinary.uploader.destroy(publicId, { resource_type: 'image', invalidate: true });
    } catch (error) {
        // Keep the saved record usable if Cloudinary cleanup fails.
        console.error('Could not delete uploaded image', publicId, error.message);
    }
}

module.exports = { receiveImage: (field) => upload.single(field), uploadImage, deleteImage };
