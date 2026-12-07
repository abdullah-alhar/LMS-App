import { useCallback, useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Link } from 'expo-router';
import Svg, { Circle, Line, Path, Polygon, Polyline, Rect } from 'react-native-svg';
import AppButton from '../../../components/AppButton';
import ContentSkeleton from '../../../components/ContentSkeleton';
import { DOCUMENT_MIME_TYPES, MAX_UPLOAD_SIZE_BYTES, MAX_UPLOAD_SIZE_MB } from '../../../constants/documentTypes';
import { isPdf } from '../../documents/documentPaths';
import { saveDocument } from '../../../services/documentService';
import { addCourseMaterial, deleteCourseMaterial, getCourseMaterials, updateCourseMaterial } from '../../../services/courseService';
import { uploadPrivateVideo } from '../../../services/privateVideoService';
import { webUrl, youtubeVideoId } from '../../materials/materialUrls';
import { useLumenColors, useLumenStyles } from '../../../styles';
import getErrorMessage from '../../../utils/getErrorMessage';

function MaterialIconTile({ material, colors }) {
  if (material.type === 'video' || material.type === 'private-video') {
    return (
      <View style={[local.iconTile, { backgroundColor: colors.darkSurface, borderColor: colors.darkBorder, borderWidth: 1 }]}>
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.darkAccent} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Polygon points="6 3 20 12 6 21 6 3" />
        </Svg>
      </View>
    );
  }
  if (material.type === 'file' && isPdf(material.fileName || material.title)) {
    return (
      <View style={[local.iconTile, { backgroundColor: colors.action }]}>
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.onAction} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
          <Path d="M14 2v4a2 2 0 0 0 2 2h4" />
          <Path d="M10 9H8" />
          <Path d="M16 13H8" />
        </Svg>
      </View>
    );
  }
  if (material.type === 'file') {
    return (
      <View style={[local.iconTile, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
        <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <Polyline points="7 10 12 15 17 10" />
          <Line x1={12} x2={12} y1={15} y2={3} />
        </Svg>
      </View>
    );
  }
  return (
    <View style={[local.iconTile, { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1 }]}>
      <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M15 3h6v6" />
        <Path d="M10 14 21 3" />
        <Path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      </Svg>
    </View>
  );
}

function materialSubtitle(material) {
  if (material.type === 'private-video') return material.ready === false ? 'Processing · Private video' : 'In-app player';
  if (material.type === 'video') return 'YouTube · In-app player';
  if (material.type === 'file') {
    return isPdf(material.fileName || material.title) ? `${material.fileName || 'PDF'} · Preview` : `${material.fileName || 'Document'} · Download`;
  }
  try {
    return `${new URL(material.url).hostname} · Browser`;
  } catch {
    return 'External resource';
  }
}

function MaterialRow({ material, courseId, isManager, onEdit, onDelete, colors }) {
  const [downloading, setDownloading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [dlError, setDlError] = useState('');

  const handleSaveFile = async () => {
    setDownloading(true);
    setDlError('');
    try {
      await saveDocument({ kind: 'material', courseId, id: material._id, name: material.fileName || `${material.title}.pdf` });
      setSaved(true);
    } catch (err) {
      setDlError(getErrorMessage(err, 'Could not download file'));
    } finally {
      setDownloading(false);
    }
  };

  const pdfFile = material.type === 'file' && isPdf(material.fileName || material.title);

  const rowHeader = (
    <View style={local.materialRowMain}>
      <MaterialIconTile material={material} colors={colors} />
      <View style={local.materialMeta}>
        <Text numberOfLines={1} style={[local.materialTitle, { color: colors.text }]}>{material.title}</Text>
        <Text numberOfLines={1} style={[local.materialSub, { color: colors.mutedText }]}>{materialSubtitle(material)}</Text>
      </View>
      {material.type === 'file' && !pdfFile ? (
        <Pressable
          accessibilityRole="button"
          disabled={downloading}
          onPress={handleSaveFile}
          style={[local.saveChip, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <Text style={[local.saveChipText, { color: colors.primary }]}>
            {downloading ? 'Saving…' : saved ? 'Saved' : 'Save'}
          </Text>
        </Pressable>
      ) : (
        <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.mutedText} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
          {material.type === 'link' ? (
            <>
              <Path d="M7 17 17 7" />
              <Path d="M7 7h10v10" />
            </>
          ) : (
            <Path d="m9 18 6-6-6-6" />
          )}
        </Svg>
      )}
    </View>
  );

  let interactiveRow = rowHeader;
  if (pdfFile) {
    interactiveRow = (
      <Link href={{ pathname: '/pdf-preview', params: { kind: 'material', courseId, id: material._id, name: material.fileName || 'Document.pdf' } }} asChild>
        <Pressable accessibilityRole="button" style={local.rowPressable}>{rowHeader}</Pressable>
      </Link>
    );
  } else if (material.type === 'private-video') {
    interactiveRow = (
      <Link href={{ pathname: '/private-video', params: { courseId, materialId: material._id, title: material.title } }} asChild>
        <Pressable accessibilityRole="button" style={local.rowPressable}>{rowHeader}</Pressable>
      </Link>
    );
  } else if (material.type === 'video') {
    interactiveRow = (
      <Link href={{ pathname: '/material-video', params: { id: youtubeVideoId(material.url) || '', title: material.title } }} asChild>
        <Pressable accessibilityRole="button" style={local.rowPressable}>{rowHeader}</Pressable>
      </Link>
    );
  } else if (material.type === 'link') {
    interactiveRow = (
      <Link href={{ pathname: '/material-link', params: { url: material.url, title: material.title } }} asChild>
        <Pressable accessibilityRole="button" style={local.rowPressable}>{rowHeader}</Pressable>
      </Link>
    );
  }

  return (
    <View style={[local.materialRowWrap, { borderTopColor: colors.divider }]}>
      {interactiveRow}
      {pdfFile ? (
        <View style={local.pdfActions}>
          <Pressable
            accessibilityRole="button"
            disabled={downloading}
            onPress={handleSaveFile}
            style={[local.miniPill, { backgroundColor: colors.softSurface, borderColor: colors.border }]}
          >
            <Text style={[local.miniPillText, { color: colors.primary }]}>
              {downloading ? 'Saving…' : saved ? 'Saved to Downloads' : 'Download'}
            </Text>
          </Pressable>
        </View>
      ) : null}
      {dlError ? <Text style={[local.errSmall, { color: colors.danger }]}>{dlError}</Text> : null}
      {isManager ? (
        <View style={local.managerRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => onEdit(material)}
            style={[local.miniPill, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Text style={[local.miniPillText, { color: colors.text }]}>Edit</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => onDelete(material)}
            style={[local.miniPill, { backgroundColor: colors.dangerSurface, borderColor: colors.dangerBorder }]}
          >
            <Text style={[local.miniPillText, { color: colors.danger }]}>Delete</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

export default function CourseMaterialsSection({ courseId, isManager }) {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedModules, setExpandedModules] = useState({});
  const [activeModal, setActiveModal] = useState(null); // 'video' | 'private-video' | 'file' | 'link' | null
  const [moduleTitle, setModuleTitle] = useState('');
  const [materialTitle, setMaterialTitle] = useState('');
  const [materialUrl, setMaterialUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [editor, setEditor] = useState(null);

  const loadMaterials = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getCourseMaterials(courseId);
      setMaterials(response.data);
      const moduleNames = [...new Set(response.data.map((m) => m.moduleTitle || 'Course materials'))];
      if (moduleNames.length > 0) {
        const lastKey = moduleNames[moduleNames.length - 1];
        setExpandedModules((prev) => (Object.keys(prev).length ? prev : { [lastKey]: true }));
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load materials'));
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    const timer = setTimeout(() => loadMaterials(), 0);
    return () => clearTimeout(timer);
  }, [loadMaterials]);

  const openModal = (type) => {
    setMessage('');
    setMaterialTitle('');
    setMaterialUrl('');
    setSelectedFile(null);
    setActiveModal(type);
  };

  const chooseFile = async (isVideo) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: isVideo ? 'video/*' : DOCUMENT_MIME_TYPES,
        copyToCacheDirectory: true,
      });
      if (!result.canceled) {
        const file = result.assets[0];
        if (!isVideo && file.size > MAX_UPLOAD_SIZE_BYTES) {
          setMessage(`Choose a file no larger than ${MAX_UPLOAD_SIZE_MB} MB.`);
          return;
        }
        setSelectedFile(file);
        if (!materialTitle.trim() && file.name) {
          setMaterialTitle(file.name.replace(/\.[^.]+$/, ''));
        }
      }
    } catch (pickerError) {
      setMessage(getErrorMessage(pickerError, 'Could not open the file picker'));
    }
  };

  const handleAdd = async () => {
    const type = activeModal;
    setMessage('');
    if (!materialTitle.trim()) return setMessage('Enter a title for this material.');
    if (type === 'file' && !selectedFile) return setMessage('Choose a PDF, Word, or PowerPoint file.');
    if (type === 'private-video' && !selectedFile) return setMessage('Choose the video file.');
    if (['link', 'video'].includes(type) && !materialUrl.trim()) return setMessage('Enter the URL.');
    const videoId = type === 'video' ? youtubeVideoId(materialUrl.trim()) : null;
    if (type === 'video' && !videoId) return setMessage('Enter a valid YouTube video URL.');
    if (type === 'link' && !webUrl(materialUrl.trim())) return setMessage('Enter a valid http or https URL.');

    setSaving(true);
    try {
      if (type === 'private-video') {
        await uploadPrivateVideo(courseId, materialTitle.trim(), selectedFile, setUploadProgress, moduleTitle.trim());
        setMessage('Video uploaded. Playback will be available after processing.');
      } else if (type === 'file') {
        const payload = new FormData();
        payload.append('title', materialTitle.trim());
        payload.append('type', 'file');
        payload.append('moduleTitle', moduleTitle.trim());
        payload.append('file', selectedFile.file ?? {
          uri: selectedFile.uri,
          name: selectedFile.name,
          type: selectedFile.mimeType || 'application/octet-stream',
        });
        await addCourseMaterial(courseId, payload);
        setMessage('Document uploaded.');
      } else {
        const url = videoId ? `https://www.youtube.com/watch?v=${videoId}` : materialUrl.trim();
        await addCourseMaterial(courseId, {
          title: materialTitle.trim(),
          moduleTitle: moduleTitle.trim(),
          type,
          url,
        });
        setMessage('Material added.');
      }
      setActiveModal(null);
      await loadMaterials();
    } catch (requestError) {
      setMessage(getErrorMessage(requestError, 'Could not add material'));
    } finally {
      setSaving(false);
      setUploadProgress(null);
    }
  };

  const handleSaveEdit = async () => {
    if (!editor) return;
    setSaving(true);
    setMessage('');
    try {
      const { _id, title, url, type, moduleTitle: mod } = editor;
      const videoId = type === 'video' ? youtubeVideoId(url) : null;
      const { data } = await updateCourseMaterial(courseId, _id, {
        title: title.trim(),
        moduleTitle: mod?.trim() || '',
        ...(type === 'link' ? { url: url.trim() } : {}),
        ...(type === 'video' ? { url: videoId ? `https://www.youtube.com/watch?v=${videoId}` : url.trim() } : {}),
      });
      setMaterials((items) => items.map((item) => (item._id === _id ? data : item)));
      setEditor(null);
      setMessage('Material updated.');
    } catch (requestError) {
      setMessage(getErrorMessage(requestError, 'Could not edit material'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    setMessage('');
    try {
      await deleteCourseMaterial(courseId, confirmDelete._id);
      setMaterials((current) => current.filter((m) => m._id !== confirmDelete._id));
      setConfirmDelete(null);
      setMessage('Material deleted.');
    } catch (requestError) {
      setMessage(getErrorMessage(requestError, 'Could not delete material'));
    } finally {
      setDeleting(false);
    }
  };

  const modules = new Map();
  for (const material of materials) {
    const key = material.moduleTitle || 'Course materials';
    if (!modules.has(key)) modules.set(key, []);
    modules.get(key).push(material);
  }
  const moduleList = [...modules.entries()];

  return (
    <View style={local.wrap}>
      {isManager ? (
        <View style={[local.addCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
          <Text style={[local.monoLabel, { color: colors.mutedText }]}>ADD TO COURSE</Text>
          <View style={local.actionGrid}>
            <Pressable accessibilityRole="button" onPress={() => openModal('video')} style={[local.gridTile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <Polygon points="6 3 20 12 6 21 6 3" />
              </Svg>
              <Text style={[local.gridTileText, { color: colors.text }]}>YouTube video</Text>
            </Pressable>

            <Pressable accessibilityRole="button" onPress={() => openModal('file')} style={[local.gridTile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                <Polyline points="14 2 14 8 20 8" />
              </Svg>
              <Text style={[local.gridTileText, { color: colors.text }]}>Upload PDF/PPTX</Text>
            </Pressable>

            <Pressable accessibilityRole="button" onPress={() => openModal('private-video')} style={[local.gridTile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <Rect width={18} height={14} x={3} y={5} rx={2} />
                <Polygon points="10 9 15 12 10 15 10 9" />
              </Svg>
              <Text style={[local.gridTileText, { color: colors.text }]}>Private video</Text>
            </Pressable>

            <Pressable accessibilityRole="button" onPress={() => openModal('link')} style={[local.gridTile, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <Path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </Svg>
              <Text style={[local.gridTileText, { color: colors.text }]}>External link</Text>
            </Pressable>

            <Link href={`/course-assignments/${courseId}`} asChild>
              <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.gridTile, { backgroundColor: colors.surface, borderColor: colors.border }])}>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <Path d="M9 11l3 3L22 4" />
                  <Path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                </Svg>
                <Text style={[local.gridTileText, { color: colors.text }]}>Assignment</Text>
              </Pressable>
            </Link>

            <Link href={`/course-quizzes/${courseId}`} asChild>
              <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.gridTile, { backgroundColor: colors.surface, borderColor: colors.border }])}>
                <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <Circle cx={12} cy={12} r={10} />
                  <Polyline points="12 6 12 12 16 14" />
                </Svg>
                <Text style={[local.gridTileText, { color: colors.text }]}>Timed quiz</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      ) : null}

      {uploadProgress !== null ? (
        <View style={[local.uploadCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
          <Text style={[local.materialTitle, { color: colors.text }]}>{selectedFile?.name || 'Uploading video…'}</Text>
          <Text style={[local.monoLabel, { color: colors.primary }]}>Uploading · {uploadProgress}%</Text>
          <View style={[local.progressTrack, { backgroundColor: colors.softSurface }]}>
            <View style={[local.progressBar, { width: `${uploadProgress}%`, backgroundColor: colors.action }]} />
          </View>
        </View>
      ) : null}

      {message ? (
        <View style={[local.feedbackBanner, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
          <Text accessibilityLiveRegion="polite" style={[local.materialSub, { color: colors.text }]}>{message}</Text>
        </View>
      ) : null}

      <View style={local.sectionHeader}>
        <Text style={[local.sectionTitle, { color: colors.text }]}>Materials</Text>
        <Text style={[local.monoLabel, { color: colors.mutedText }]}>
          {moduleList.length} {moduleList.length === 1 ? 'module' : 'modules'}
        </Text>
      </View>

      {loading ? (
        <ContentSkeleton count={2} />
      ) : error ? (
        <View style={[local.addCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
          <Text style={[local.materialSub, { color: colors.text }]}>{error}</Text>
          <AppButton onPress={loadMaterials}><Text style={styles.buttonText}>Try again</Text></AppButton>
        </View>
      ) : moduleList.length === 0 ? (
        <View style={[local.addCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
          <Text style={[local.materialSub, { color: colors.mutedText }]}>No materials have been added yet.</Text>
        </View>
      ) : (
        <View style={local.accordionList}>
          {moduleList.map(([modName, items], idx) => {
            const isOpen = Boolean(expandedModules[modName]);
            return (
              <View key={modName} style={[local.accordionCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isOpen }}
                  onPress={() => setExpandedModules((prev) => ({ ...prev, [modName]: !prev[modName] }))}
                  style={local.accordionHeader}
                >
                  <View style={local.materialMeta}>
                    <Text style={[local.monoLabel, { color: isOpen ? colors.primary : colors.mutedText }]}>
                      MODULE {idx + 1}
                    </Text>
                    <Text style={[local.moduleHeading, { color: colors.text }]}>{modName}</Text>
                  </View>
                  <Svg
                    width={16}
                    height={16}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke={isOpen ? colors.text : colors.mutedText}
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}
                  >
                    <Path d="m6 9 6 6 6-6" />
                  </Svg>
                </Pressable>

                {isOpen ? (
                  <View>
                    {items.map((material) => (
                      <MaterialRow
                        key={material._id}
                        material={material}
                        courseId={courseId}
                        isManager={isManager}
                        onEdit={(mat) => { setMessage(''); setEditor({ ...mat }); }}
                        onDelete={(mat) => { setMessage(''); setConfirmDelete(mat); }}
                        colors={colors}
                      />
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      {/* Add Material Modal */}
      <Modal visible={Boolean(activeModal)} transparent animationType="fade" onRequestClose={() => setActiveModal(null)}>
        <View style={local.modalBackdrop}>
          <View style={[local.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[local.monoLabel, { color: colors.primary }]}>
              {activeModal === 'file' ? 'DOCUMENT UPLOAD' : activeModal === 'private-video' ? 'PRIVATE VIDEO' : activeModal === 'video' ? 'VIDEO LESSON' : 'EXTERNAL RESOURCE'}
            </Text>
            <Text accessibilityRole="header" style={[local.modalTitle, { color: colors.text }]}>
              {activeModal === 'file' ? 'Upload PDF / PPTX' : activeModal === 'private-video' ? 'Upload private video' : activeModal === 'video' ? 'Add YouTube video' : 'Add external link'}
            </Text>
            <TextInput
              placeholder="Module name (e.g. Module 3 · Loops)"
              placeholderTextColor={colors.mutedText}
              value={moduleTitle}
              onChangeText={setModuleTitle}
              maxLength={100}
              style={[local.modalInput, { backgroundColor: colors.softSurface, borderColor: colors.border, color: colors.text }]}
            />
            <TextInput
              placeholder="Material title"
              placeholderTextColor={colors.mutedText}
              value={materialTitle}
              onChangeText={setMaterialTitle}
              style={[local.modalInput, { backgroundColor: colors.softSurface, borderColor: colors.border, color: colors.text }]}
            />
            {['file', 'private-video'].includes(activeModal) ? (
              <View style={[local.filePickerBox, { backgroundColor: colors.softSurface, borderColor: colors.border }]}>
                <Text numberOfLines={1} style={[local.materialSub, { color: colors.mutedText }]}>
                  {selectedFile ? selectedFile.name : 'No file chosen yet'}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => chooseFile(activeModal === 'private-video')}
                  disabled={saving}
                  style={[local.chooseBtn, { backgroundColor: colors.action }]}
                >
                  <Text style={[local.chooseBtnText, { color: colors.onAction }]}>Choose file</Text>
                </Pressable>
                <Text style={[local.monoLabel, { color: colors.mutedText }]}>
                  {activeModal === 'private-video' ? 'MP4 or MOV video' : `PDF, DOCX, PPTX · Max ${MAX_UPLOAD_SIZE_MB} MB`}
                </Text>
              </View>
            ) : (
              <TextInput
                placeholder={activeModal === 'video' ? 'https://youtube.com/watch?v=...' : 'https://...'}
                placeholderTextColor={colors.mutedText}
                value={materialUrl}
                onChangeText={setMaterialUrl}
                autoCapitalize="none"
                autoCorrect={false}
                style={[local.modalInput, { backgroundColor: colors.softSurface, borderColor: colors.border, color: colors.text }]}
              />
            )}
            {message ? <Text style={[local.errSmall, { color: colors.danger }]}>{message}</Text> : null}
            <View style={local.modalActions}>
              <Pressable accessibilityRole="button" disabled={saving} onPress={() => setActiveModal(null)} style={[styles.secondaryAction, { borderColor: colors.border }]}>
                <Text style={[local.miniPillText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <AppButton onPress={handleAdd} loading={saving} style={{ flex: 1, marginTop: 0 }}>
                <Text style={styles.buttonText}>{['file', 'private-video'].includes(activeModal) ? 'Upload' : 'Add'}</Text>
              </AppButton>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Material Modal */}
      <Modal visible={Boolean(editor)} transparent animationType="fade" onRequestClose={() => setEditor(null)}>
        <View style={local.modalBackdrop}>
          <View style={[local.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text accessibilityRole="header" style={[local.modalTitle, { color: colors.text }]}>Edit material</Text>
            <TextInput
              accessibilityLabel="Material title"
              value={editor?.title || ''}
              onChangeText={(title) => setEditor((cur) => ({ ...cur, title }))}
              style={[local.modalInput, { backgroundColor: colors.softSurface, borderColor: colors.border, color: colors.text }]}
            />
            <TextInput
              accessibilityLabel="Module name"
              placeholder="Module name (optional)"
              placeholderTextColor={colors.mutedText}
              value={editor?.moduleTitle || ''}
              onChangeText={(mod) => setEditor((cur) => ({ ...cur, moduleTitle: mod }))}
              style={[local.modalInput, { backgroundColor: colors.softSurface, borderColor: colors.border, color: colors.text }]}
            />
            {['link', 'video'].includes(editor?.type) ? (
              <TextInput
                accessibilityLabel="Material URL"
                value={editor?.url || ''}
                onChangeText={(url) => setEditor((cur) => ({ ...cur, url }))}
                autoCapitalize="none"
                autoCorrect={false}
                style={[local.modalInput, { backgroundColor: colors.softSurface, borderColor: colors.border, color: colors.text }]}
              />
            ) : null}
            <View style={local.modalActions}>
              <Pressable accessibilityRole="button" disabled={saving} onPress={() => setEditor(null)} style={[styles.secondaryAction, { borderColor: colors.border }]}>
                <Text style={[local.miniPillText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <AppButton onPress={handleSaveEdit} loading={saving} style={{ flex: 1, marginTop: 0 }}>
                <Text style={styles.buttonText}>Save</Text>
              </AppButton>
            </View>
          </View>
        </View>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal visible={Boolean(confirmDelete)} transparent animationType="fade" onRequestClose={() => setConfirmDelete(null)}>
        <View style={local.modalBackdrop}>
          <View style={[local.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text accessibilityRole="header" style={[local.modalTitle, { color: colors.text }]}>Delete material?</Text>
            <Text style={[local.materialSub, { color: colors.mutedText }]}>
              This removes “{confirmDelete?.title}” from the course for all students.
            </Text>
            <View style={local.modalActions}>
              <Pressable accessibilityRole="button" disabled={deleting} onPress={() => setConfirmDelete(null)} style={[styles.secondaryAction, { borderColor: colors.border }]}>
                <Text style={[local.miniPillText, { color: colors.text }]}>Cancel</Text>
              </Pressable>
              <Pressable accessibilityRole="button" disabled={deleting} onPress={handleDelete} style={styles.dangerAction}>
                <Text style={styles.dangerButtonText}>{deleting ? 'Deleting…' : 'Delete'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const local = StyleSheet.create({
  wrap: { gap: 12 },
  addCard: { borderRadius: 24, borderWidth: 1, padding: 16, gap: 10 },
  monoLabel: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  actionGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gridTile: {
    width: '48.5%',
    minHeight: 44,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  gridTileText: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '700' },
  uploadCard: { borderRadius: 24, borderWidth: 1, padding: 16, gap: 6 },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressBar: { height: '100%', borderRadius: 3 },
  feedbackBanner: { borderRadius: 18, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  sectionTitle: { fontFamily: 'LumenDisplay', fontSize: 17 },
  accordionList: { gap: 10 },
  accordionCard: { borderRadius: 24, borderWidth: 1, overflow: 'hidden' },
  accordionHeader: { minHeight: 52, paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  moduleHeading: { fontFamily: 'LumenDisplay', fontSize: 17, lineHeight: 22 },
  materialRowWrap: { borderTopWidth: 1, paddingHorizontal: 16, paddingVertical: 10, gap: 8 },
  rowPressable: { width: '100%' },
  materialRowMain: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconTile: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  materialMeta: { flex: 1, minWidth: 0, gap: 2 },
  materialTitle: { fontFamily: 'LumenBody', fontSize: 15, fontWeight: '600' },
  materialSub: { fontFamily: 'LumenBody', fontSize: 12 },
  saveChip: { minHeight: 36, paddingHorizontal: 12, borderRadius: 9999, borderWidth: 1, justifyContent: 'center' },
  saveChipText: { fontFamily: 'LumenMono', fontSize: 11, fontWeight: '700' },
  pdfActions: { flexDirection: 'row', paddingLeft: 52, gap: 8 },
  managerRow: { flexDirection: 'row', paddingLeft: 52, gap: 8 },
  miniPill: { minHeight: 34, paddingHorizontal: 12, borderRadius: 9999, borderWidth: 1, justifyContent: 'center' },
  miniPillText: { fontFamily: 'LumenBody', fontSize: 12, fontWeight: '700' },
  errSmall: { fontFamily: 'LumenBody', fontSize: 12, paddingLeft: 52 },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(3, 20, 39, 0.55)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  modalCard: { width: '100%', maxWidth: 350, borderRadius: 24, borderWidth: 1, padding: 20, gap: 12 },
  modalTitle: { fontFamily: 'LumenDisplay', fontSize: 22, lineHeight: 26 },
  modalInput: { minHeight: 44, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, fontFamily: 'LumenBody', fontSize: 15 },
  filePickerBox: { borderRadius: 18, borderWidth: 1, padding: 16, alignItems: 'center', gap: 8 },
  chooseBtn: { minHeight: 44, paddingHorizontal: 16, borderRadius: 9999, justifyContent: 'center' },
  chooseBtnText: { fontFamily: 'LumenDisplay', fontSize: 13, fontWeight: '700' },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
});
