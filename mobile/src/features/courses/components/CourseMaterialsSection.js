import { useCallback, useEffect, useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Link } from 'expo-router';
import AppButton from '../../../components/AppButton';
import DocumentActions from '../../../components/DocumentActions';
import { DOCUMENT_MIME_TYPES, MAX_UPLOAD_SIZE_BYTES, MAX_UPLOAD_SIZE_MB } from '../../../constants/documentTypes';
import { addCourseMaterial, deleteCourseMaterial, getCourseMaterials } from '../../../services/courseService';
import { uploadPrivateVideo } from '../../../services/privateVideoService';
import getErrorMessage from '../../../utils/getErrorMessage';
import styles from '../../../styles';
import { webUrl, youtubeVideoId } from '../../materials/materialUrls';

const MATERIAL_TYPES = ['link', 'private-video', 'video', 'file'];

export default function CourseMaterialsSection({ courseId, isManager }) {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [materialType, setMaterialType] = useState('link');
  const [materialTitle, setMaterialTitle] = useState('');
  const [materialUrl, setMaterialUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [deletingId, setDeletingId] = useState('');

  const loadMaterials = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await getCourseMaterials(courseId);
      setMaterials(response.data);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not load materials'));
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    let isCurrent = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await getCourseMaterials(courseId);
        if (isCurrent) setMaterials(response.data);
      } catch (requestError) {
        if (isCurrent) setError(getErrorMessage(requestError, 'Could not load materials'));
      } finally {
        if (isCurrent) setLoading(false);
      }
    };
    load();
    return () => { isCurrent = false; };
  }, [courseId]);

  const chooseFile = async () => {
    const isVideo = materialType === 'private-video';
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
      }
    } catch (pickerError) {
      setMessage(getErrorMessage(pickerError, 'Could not open the file picker'));
    }
  };

  const addMaterial = async () => {
    setMessage('');
    if (!materialTitle.trim()) return setMessage('Enter a title for this material.');
    if (materialType === 'file' && !selectedFile) return setMessage('Choose a PDF, Word, or PowerPoint file.');
    if (materialType === 'private-video' && !selectedFile) return setMessage('Choose the original video file.');
    if (['link', 'video'].includes(materialType) && !materialUrl.trim()) return setMessage('Enter the video or link URL.');
    const videoId = materialType === 'video' ? youtubeVideoId(materialUrl.trim()) : null;
    if (materialType === 'video' && !videoId) return setMessage('Enter a valid YouTube video URL.');
    if (materialType === 'link' && !webUrl(materialUrl.trim())) return setMessage('Enter a valid http or https URL.');

    setSaving(true);
    try {
      if (materialType === 'private-video') {
        await uploadPrivateVideo(courseId, materialTitle.trim(), selectedFile, setUploadProgress);
        setMaterialTitle('');
        setSelectedFile(null);
        setMessage('Video uploaded. Playback will be available after processing.');
        await loadMaterials();
        return;
      }
      let payload;
      if (materialType === 'file') {
        payload = new FormData();
        payload.append('title', materialTitle.trim());
        payload.append('type', 'file');
        payload.append('file', {
          uri: selectedFile.uri,
          name: selectedFile.name,
          type: selectedFile.mimeType || 'application/octet-stream',
        });
      } else {
        const url = videoId ? `https://www.youtube.com/watch?v=${videoId}` : materialUrl.trim();
        payload = { title: materialTitle.trim(), type: materialType, url };
      }
      await addCourseMaterial(courseId, payload);
      setMaterialTitle('');
      setMaterialUrl('');
      setSelectedFile(null);
      setMessage('Material added.');
      await loadMaterials();
    } catch (requestError) {
      setMessage(getErrorMessage(requestError, 'Could not add material'));
    } finally {
      setSaving(false);
      setUploadProgress(null);
    }
  };

  const removeMaterial = async (materialId) => {
    setDeletingId(materialId);
    setMessage('');
    try {
      await deleteCourseMaterial(courseId, materialId);
      setMaterials((current) => current.filter((material) => material._id !== materialId));
    } catch (requestError) {
      setMessage(getErrorMessage(requestError, 'Could not delete material'));
    } finally {
      setDeletingId('');
    }
  };

  return (
    <View>
      <Text style={styles.sectionTitle}>Materials</Text>
      {loading ? <Text style={styles.message}>Loading materials...</Text> : null}
      {error ? (
        <View>
          <Text style={styles.message}>{error}</Text>
          <Pressable accessibilityRole="button" style={styles.button} onPress={loadMaterials}>
            <Text style={styles.buttonText}>Try again</Text>
          </Pressable>
        </View>
      ) : null}
      {!loading && !error && materials.length === 0 ? (
        <Text style={styles.message}>No materials have been added yet.</Text>
      ) : null}
      {materials.map((material) => (
        <View key={material._id} style={styles.materialCard}>
          <Text style={styles.materialType}>{material.type === 'private-video' ? 'PRIVATE VIDEO' : material.type.toUpperCase()}</Text>
          <Text style={styles.courseTitle}>{material.title}</Text>
          {material.fileName ? <Text style={styles.courseLecturer}>{material.fileName}</Text> : null}
          {material.type === 'file' ? (
            <DocumentActions document={{ kind: 'material', courseId, id: material._id, name: material.fileName || 'Course document' }} />
          ) : material.type === 'private-video' ? (
            <Link href={{
              pathname: '/private-video',
              params: { courseId, materialId: material._id, title: material.title },
            }} asChild>
              <Pressable accessibilityRole="button" style={styles.textButton}>
                <Text style={styles.textButtonLabel}>Watch video</Text>
              </Pressable>
            </Link>
          ) : material.type === 'video' ? (
            <Link href={{
              pathname: '/material-video',
              params: { id: youtubeVideoId(material.url) || '', title: material.title },
            }} asChild>
              <Pressable accessibilityRole="button" style={styles.textButton}>
                <Text style={styles.textButtonLabel}>Watch video</Text>
              </Pressable>
            </Link>
          ) : (
            <Link href={{
              pathname: '/material-link',
              params: { url: material.url, title: material.title },
            }} asChild>
              <Pressable accessibilityRole="button" style={styles.textButton}>
                <Text style={styles.textButtonLabel}>Open link</Text>
              </Pressable>
            </Link>
          )}
          {isManager ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Remove ${material.title}`}
              style={styles.secondaryAction}
              onPress={() => removeMaterial(material._id)}
              disabled={deletingId === material._id}
            >
              <Text style={styles.dangerButtonText}>
                {deletingId === material._id ? 'Removing...' : 'Remove material'}
              </Text>
            </Pressable>
          ) : null}
        </View>
      ))}

      {isManager ? (
        <View style={styles.courseCard}>
          <Text style={styles.sectionTitle}>Add material</Text>
          <TextInput
            accessibilityLabel="Material title"
            style={styles.input}
            placeholder="Material title"
            value={materialTitle}
            onChangeText={setMaterialTitle}
          />
          <View style={styles.roleRow}>
            {MATERIAL_TYPES.map((type) => (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ checked: materialType === type }}
                key={type}
                style={[styles.roleButton, materialType === type && styles.roleButtonSelected]}
                disabled={saving}
                onPress={() => {
                  setSelectedFile(null);
                  setMaterialType(type);
                }}
              >
                <Text style={styles.roleButtonText}>{type === 'private-video' ? 'Private video' : type === 'video' ? 'YouTube' : type[0].toUpperCase() + type.slice(1)}</Text>
              </Pressable>
            ))}
          </View>
          {['file', 'private-video'].includes(materialType) ? (
            <View>
              <Pressable accessibilityRole="button" style={styles.secondaryAction} onPress={chooseFile} disabled={saving}>
                <Text style={styles.secondaryButtonText}>{materialType === 'private-video' ? 'Choose video file' : 'Choose PDF, Word, or PowerPoint'}</Text>
              </Pressable>
              {selectedFile ? <Text style={styles.message}>{selectedFile.name}</Text> : null}
              {materialType === 'file' ? <Text style={styles.courseLecturer}>Maximum file size: {MAX_UPLOAD_SIZE_MB} MB</Text> : null}
              {uploadProgress !== null ? <Text style={styles.message}>Uploading video… {uploadProgress}%</Text> : null}
            </View>
          ) : (
            <TextInput
              accessibilityLabel={materialType === 'video' ? 'YouTube URL' : 'Material URL'}
              style={styles.input}
              placeholder={materialType === 'video' ? 'YouTube URL' : 'https://...'}
              value={materialUrl}
              onChangeText={setMaterialUrl}
              autoCapitalize="none"
              autoCorrect={false}
            />
          )}
          <AppButton onPress={addMaterial} loading={saving}>
            <Text style={styles.buttonText}>Add material</Text>
          </AppButton>
          {message ? <Text style={styles.message}>{message}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}
