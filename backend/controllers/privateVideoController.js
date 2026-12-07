const Course = require('../models/Course');
const Material = require('../models/Material');
const { canManage, canView } = require('../utils/permissions');
const { createVideoUpload, getVideoUpload, getVideoAsset, deletePrivateVideo, createPlaybackSession } = require('../utils/muxVideo');

async function addPrivateVideo(req, res) {
  res.set('Cache-Control', 'no-store');
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ message: 'Course not found' });
  if (!canManage(course, req.user)) return res.status(403).json({ message: 'Only course managers can upload videos' });

  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  if (!title || title.length > 150) return res.status(400).json({ message: 'Enter a title of 1 to 150 characters' });
  const { moduleTitle } = req.body || {};
  if (moduleTitle !== undefined && (typeof moduleTitle !== 'string' || moduleTitle.trim().length > 100)) {
    return res.status(400).json({ message: 'Enter a module name up to 100 characters.' });
  }

  const upload = await createVideoUpload();
  const material = new Material({
    course: course._id, type: 'private-video', title, moduleTitle, uploadedBy: req.user._id, muxUploadId: upload.id,
  });
  try {
    await material.save();
  } catch (err) {
    await deletePrivateVideo(material).catch(() => console.error('Could not cancel an unused Mux upload'));
    throw err;
  }
  res.status(201).json({ materialId: material._id, uploadUrl: upload.url });
}

async function getPrivateVideoPlayback(req, res) {
  res.set('Cache-Control', 'private, no-store');
  const course = await Course.findById(req.params.id);
  if (!course) return res.status(404).json({ message: 'Course not found' });
  if (!(await canView(course, req.user))) return res.status(403).json({ message: 'Enrol in this course to watch its videos' });

  const material = await Material.findOne({ _id: req.params.materialId, course: course._id, type: 'private-video' });
  if (!material) return res.status(404).json({ message: 'Video not found' });

  if (!material.muxPlaybackId) {
    if (!material.muxAssetId) {
      const upload = await getVideoUpload(material.muxUploadId);
      if (!upload.asset_id) {
        if (['errored', 'cancelled', 'timed_out'].includes(upload.status)) {
          return res.status(422).json({ message: 'Upload failed or expired. Ask the course manager to upload the video again.' });
        }
        return res.status(202).json({ message: 'The video is still uploading or processing.' });
      }
      material.muxAssetId = upload.asset_id;
      await material.save();
    }
    const asset = await getVideoAsset(material.muxAssetId);
    if (asset.status === 'errored') {
      return res.status(422).json({ message: 'Video processing failed. Ask the course manager to upload the video again.' });
    }
    if (asset.status !== 'ready') return res.status(202).json({ message: 'The video is still processing.' });

    const signedId = asset.playback_ids?.find((item) => item.policy === 'signed');
    if (!signedId || asset.playback_ids.some((item) => item.policy === 'public')) {
      return res.status(502).json({ message: 'The video host did not provide private playback' });
    }
    material.muxPlaybackId = signedId.id;
    await material.save();
  }

  res.json(createPlaybackSession(material.muxPlaybackId));
}

module.exports = { addPrivateVideo, getPrivateVideoPlayback };
