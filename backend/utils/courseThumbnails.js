const { receiveImage, uploadImage, deleteImage } = require('./imageUploads');

module.exports = {
    receiveThumbnail: receiveImage('thumbnail'),
    uploadThumbnail: (buffer) => uploadImage(buffer, 'lms/course-thumbnails', 1200),
    deleteThumbnail: deleteImage,
};
