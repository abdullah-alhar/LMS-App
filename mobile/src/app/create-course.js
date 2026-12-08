import ErrorState from '../components/ErrorState';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import Svg, { Path, Rect } from 'react-native-svg';
import AppButton from '../components/AppButton';
import ContentSkeleton from '../components/ContentSkeleton';
import KeyboardForm from '../components/KeyboardForm';
import LumenBackdrop from '../components/LumenBackdrop';
import { LumenBackHeader } from '../components/LumenHeader';
import { getCurrentUser } from '../services/authService';
import { getUsers } from '../services/userService';
import { createCourse } from '../services/courseService';
import { courseCoverFallbacks } from '../styles/lumenArtwork';
import { useLumenColors, useLumenStyles } from '../styles';
import getErrorMessage from '../utils/getErrorMessage';

function generateEnrolCode() {
  return `LUM-${Math.floor(1000 + Math.random() * 9000)}`;
}

export default function CreateCourseScreen() {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [enrolKey, setEnrolKey] = useState(generateEnrolCode);
  const [thumbnail, setThumbnail] = useState(null);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [account, setAccount] = useState(null);
  const [lecturers, setLecturers] = useState([]);
  const [lecturerId, setLecturerId] = useState('');
  const [semester, setSemester] = useState('Semester 1');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [copied, setCopied] = useState(false);

  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then(async ({ data }) => {
        if (!active) return;
        if (data.role === 'admin') {
          const response = await getUsers();
          if (!active) return;
          const approved = response.data.filter(
            (user) => user.role === 'lecturer' && user.isApproved && user.isActive !== false,
          );
          setLecturers(approved);
          if (approved[0]) setLecturerId(approved[0]._id);
        }
        setAccount(data);
      })
      .catch((error) => {
        if (active) setMessage(getErrorMessage(error, 'Could not load course settings.'));
      });
    return () => { active = false; };
  }, [reload]);

  const chooseThumbnail = async () => {
    setMessage('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.85,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      const ext = (asset.fileName || asset.uri).split('.').pop().toLowerCase();
      const mimeType = asset.mimeType || { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }[ext];
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType) || asset.fileSize > 10 * 1024 * 1024) {
        setMessage('Choose a JPEG, PNG, or WebP cover image up to 10 MB.');
        return;
      }
      setThumbnail({ ...asset, mimeType, name: asset.fileName || `cover.${mimeType.split('/')[1]}` });
    } catch (err) {
      setMessage(getErrorMessage(err, 'Could not open image picker.'));
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(enrolKey.trim());
    } catch {
      setMessage('Could not copy the enrollment code. You can copy it manually.');
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCreate = async () => {
    setMessage('');
    if (!title.trim() || !code.trim() || !enrolKey.trim()) {
      setMessage('Course title, module code, and enrollment code are required.');
      return;
    }
    if (account?.role === 'admin' && !lecturerId) {
      setMessage('Choose a lecturer.');
      return;
    }
    if (year && !/^\d{4}$/.test(year)) {
      setMessage('Enter a four-digit year.');
      return;
    }
    setLoading(true);
    try {
      const response = await createCourse({
        title: title.trim(),
        code: code.trim().toUpperCase(),
        description: description.trim(),
        enrolKey: enrolKey.trim(),
        ...(semester.trim() ? { semester: semester.trim() } : {}),
        ...(year ? { year } : {}),
        ...(lecturerId ? { lecturerId } : {}),
      }, thumbnail);
      router.replace(`/course/${response.data._id}`);
    } catch (err) {
      setMessage(getErrorMessage(err, 'Could not create course'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <KeyboardForm contentContainerStyle={local.scrollContent}>
        <LumenBackHeader
          eyebrow={account?.role === 'admin' ? 'Admin' : undefined}
          title="Create course"
          backHref="/browse-courses"
          backLabel="Back to courses"
        />

        {!account && message ? (
          <ErrorState message={message} onRetry={() => {
            setMessage('');
            setReload((n) => n + 1);
          }} />
        ) : !account ? (
          <ContentSkeleton count={2} />
        ) : (
          <>
            <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
              {account?.role === 'admin' ? (
                <View style={local.fieldGroup}>
                  <Text style={[local.label, { color: colors.text }]}>Assign lecturer</Text>
                  {!lecturers.length ? (
                    <Text style={[local.hint, { color: colors.mutedText }]}>No approved lecturers are available.</Text>
                  ) : (
                    <View style={local.lecturerChips}>
                      {lecturers.map((lecturer) => {
                        const selected = lecturerId === lecturer._id;
                        return (
                          <Pressable
                            key={lecturer._id}
                            accessibilityRole="radio"
                            accessibilityState={{ checked: selected }}
                            onPress={() => setLecturerId(lecturer._id)}
                            style={[
                              local.lecturerChip,
                              {
                                backgroundColor: selected ? colors.action : colors.surface,
                                borderColor: selected ? colors.action : colors.border,
                              },
                            ]}
                          >
                            <Text style={[local.chipText, { color: selected ? colors.onAction : colors.text }]}>
                              {lecturer.name}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  )}
                </View>
              ) : null}

              <View style={local.fieldGroup}>
                <Text style={[local.label, { color: colors.text }]}>Title</Text>
                <TextInput
                  accessibilityLabel="Course title"
                  placeholder="e.g. Computer Networks"
                  placeholderTextColor={colors.mutedText}
                  value={title}
                  onChangeText={setTitle}
                  maxLength={100}
                  style={[local.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                />
              </View>

              <View style={local.fieldGroup}>
                <Text style={[local.label, { color: colors.text }]}>Module code</Text>
                <TextInput
                  accessibilityLabel="Module code"
                  placeholder="e.g. IT2040"
                  placeholderTextColor={colors.mutedText}
                  value={code}
                  onChangeText={setCode}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  style={[local.input, local.monoInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                />
              </View>

              <View style={local.fieldGroup}>
                <Text style={[local.label, { color: colors.text }]}>Description</Text>
                <TextInput
                  accessibilityLabel="Description"
                  placeholder="Brief overview of what students will learn"
                  placeholderTextColor={colors.mutedText}
                  value={description}
                  onChangeText={setDescription}
                  multiline
                  style={[local.input, local.multiline, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                />
              </View>

              <View style={local.fieldGroup}>
                <Text style={[local.label, { color: colors.text }]}>Thumbnail</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={chooseThumbnail}
                  disabled={loading}
                  style={[local.thumbRow, { backgroundColor: colors.surface, borderColor: colors.border }]}
                >
                  <Image
                    source={thumbnail?.uri ? { uri: thumbnail.uri } : courseCoverFallbacks[1]}
                    style={[local.thumbPreview, { borderColor: colors.border }]}
                    resizeMode="cover"
                  />
                  <View style={local.thumbMeta}>
                    <Text numberOfLines={1} style={[local.label, { color: colors.text }]}>
                      {thumbnail?.name || 'Upload cover image'}
                    </Text>
                    <Text style={[local.monoHint, { color: colors.mutedText }]}>JPG or PNG</Text>
                  </View>
                  <View style={[local.choosePill, { backgroundColor: colors.softSurface, borderColor: colors.border }]}>
                    <Text style={[local.chooseText, { color: colors.primary }]}>Choose</Text>
                  </View>
                </Pressable>
              </View>

              <View style={local.grid2}>
                <View style={[local.fieldGroup, { flex: 1 }]}>
                  <Text style={[local.label, { color: colors.text }]}>Semester</Text>
                  <TextInput
                    accessibilityLabel="Semester"
                    placeholder="Semester 1"
                    placeholderTextColor={colors.mutedText}
                    value={semester}
                    onChangeText={setSemester}
                    maxLength={40}
                    style={[local.input, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                  />
                </View>
                <View style={[local.fieldGroup, { flex: 1 }]}>
                  <Text style={[local.label, { color: colors.text }]}>Year</Text>
                  <TextInput
                    accessibilityLabel="Year"
                    placeholder="2026"
                    placeholderTextColor={colors.mutedText}
                    value={year}
                    onChangeText={setYear}
                    keyboardType="number-pad"
                    maxLength={4}
                    style={[local.input, local.monoInput, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
                  />
                </View>
              </View>
            </View>

            <View style={[local.codeCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
              <View style={local.codeMeta}>
                <Text style={[local.hint, { color: colors.mutedText }]}>Enrollment code</Text>
                <TextInput
                  accessibilityLabel="Enrollment code"
                  value={enrolKey}
                  onChangeText={setEnrolKey}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[local.enrolVal, { color: colors.text }]}
                />
                {copied ? <Text style={[local.hint, { color: colors.primary }]}>Copied to clipboard</Text> : null}
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={handleCopy}
                style={[local.copyBtn, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <Svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke={colors.text} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                  <Rect width={14} height={14} x={8} y={8} rx={2} ry={2} />
                  <Path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
                </Svg>
                <Text style={[local.copyText, { color: colors.text }]}>Copy</Text>
              </Pressable>
            </View>

            {message ? (
              <Text accessibilityRole="alert" style={[local.errorText, { color: colors.danger }]}>
                {message}
              </Text>
            ) : null}

            <AppButton
              onPress={handleCreate}
              disabled={loading || !account || account.role === 'student'}
              loading={loading}
            >
              <Text style={styles.buttonText}>
                {account?.role === 'admin' ? 'Create & assign course' : 'Create course'}
              </Text>
            </AppButton>
          </>
        )}
      </KeyboardForm>
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 40, gap: 14 },
  glassCard: { borderRadius: 24, borderWidth: 1, padding: 16, gap: 14 },
  fieldGroup: { gap: 6 },
  label: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '600' },
  hint: { fontFamily: 'LumenBody', fontSize: 12 },
  monoHint: { fontFamily: 'LumenMono', fontSize: 11 },
  input: {
    minHeight: 46,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontFamily: 'LumenBody',
    fontSize: 15,
  },
  monoInput: { fontFamily: 'LumenMono', fontSize: 14 },
  multiline: { minHeight: 84, paddingTop: 12, textAlignVertical: 'top' },
  lecturerChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  lecturerChip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 9999, borderWidth: 1, justifyContent: 'center' },
  chipText: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '600' },
  thumbRow: {
    minHeight: 82,
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumbPreview: { width: 58, height: 58, borderRadius: 12, borderWidth: 1 },
  thumbMeta: { flex: 1, minWidth: 0, gap: 2 },
  choosePill: { minHeight: 40, paddingHorizontal: 14, borderRadius: 9999, borderWidth: 1, justifyContent: 'center' },
  chooseText: { fontFamily: 'LumenDisplay', fontSize: 13, fontWeight: '700' },
  grid2: { flexDirection: 'row', gap: 10 },
  codeCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  codeMeta: { flex: 1, minWidth: 0, gap: 2 },
  enrolVal: { fontFamily: 'LumenMono', fontSize: 15, paddingVertical: 2 },
  copyBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 9999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  copyText: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '700' },
  errorText: { fontFamily: 'LumenBody', fontSize: 13, textAlign: 'center' },
});
