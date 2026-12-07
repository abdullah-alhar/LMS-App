import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import Svg, { Line, Path, Polyline } from 'react-native-svg';
import AppButton from '../../../components/AppButton';
import DocumentActions from '../../../components/DocumentActions';
import { DOCUMENT_MIME_TYPES, MAX_UPLOAD_SIZE_BYTES, MAX_UPLOAD_SIZE_MB } from '../../../constants/documentTypes';
import { submitAssignment } from '../../../services/assignmentService';
import getErrorMessage from '../../../utils/getErrorMessage';
import { useLumenColors, useLumenStyles } from '../../../styles';

export default function StudentSubmissionForm({ assignment, submission, onSubmitted, readOnly = false }) {
  const styles = useLumenStyles();
  const colors = useLumenColors();
  const [text, setText] = useState(submission?.text || '');
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const chooseFile = async () => {
    setMessage('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: DOCUMENT_MIME_TYPES,
        copyToCacheDirectory: true,
      });
      if (!result.canceled) {
        const selectedFile = result.assets[0];
        if (selectedFile.size > MAX_UPLOAD_SIZE_BYTES) {
          setMessage(`Choose a file no larger than ${MAX_UPLOAD_SIZE_MB} MB.`);
          return;
        }
        setFile(selectedFile);
      }
    } catch (error) {
      setMessage(getErrorMessage(error, 'Could not open the file picker'));
    }
  };

  const submit = async () => {
    setMessage('');
    if (!text.trim() && !file) {
      setMessage('Write your answer or choose a file.');
      return;
    }
    setSaving(true);
    try {
      const body = new FormData();
      body.append('text', text.trim());
      if (file) {
        body.append('file', {
          uri: file.uri,
          name: file.name,
          type: file.mimeType || 'application/octet-stream',
        });
      }
      await submitAssignment(assignment._id, body);
      setFile(null);
      setMessage('Your work was submitted. You can update it before the deadline.');
      await onSubmitted();
    } catch (error) {
      setMessage(getErrorMessage(error, 'Could not submit'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={local.wrap}>
      {submission ? (
        <View style={[local.submittedCard, { backgroundColor: colors.softSurface, borderColor: colors.border }]}>
          <View style={local.submittedTop}>
            <View style={local.submittedInfo}>
              <Text style={[local.monoTag, { color: colors.primary }]}>SUBMITTED</Text>
              <Text style={[local.fileText, { color: colors.text }]}>
                {submission.fileName || 'Written response'} · {new Date(submission.submittedAt).toLocaleString()}
              </Text>
              <Text style={[local.subMeta, { color: colors.mutedText }]}>
                {submission.grade !== undefined ? `Grade: ${submission.grade}/${assignment.maxMarks}` : 'Not graded yet'}
              </Text>
              {submission.feedback ? (
                <Text style={[local.subMeta, { color: colors.text }]}>Feedback: {submission.feedback}</Text>
              ) : null}
            </View>
            <View style={[local.checkCircle, { backgroundColor: colors.action }]}>
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke={colors.onAction} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M20 6 9 17l-5-5" />
              </Svg>
            </View>
          </View>
          {submission.hasFile ? (
            <DocumentActions document={{ kind: 'submission', id: submission._id, name: submission.fileName || 'Submission file' }} />
          ) : null}
        </View>
      ) : null}

      {readOnly ? null : (
        <View style={local.formStack}>
          <View style={[local.uploadZone, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[local.uploadIconBox, { backgroundColor: colors.softSurface, borderColor: colors.border }]}>
              <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.primary} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <Path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <Polyline points="17 8 12 3 7 8" />
                <Line x1={12} x2={12} y1={3} y2={15} />
              </Svg>
            </View>
            <Text style={[local.fileText, { color: colors.text }]}>
              {file?.name || submission?.fileName || 'No file chosen yet'}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={chooseFile}
              style={[local.chooseBtn, { backgroundColor: colors.softSurface, borderColor: colors.border }]}
            >
              <Text style={[local.chooseText, { color: colors.primary }]}>Choose file</Text>
            </Pressable>
            <Text style={[local.monoHint, { color: colors.mutedText }]}>
              PDF, DOCX, or PPTX · Max {MAX_UPLOAD_SIZE_MB} MB
            </Text>
          </View>

          <TextInput
            accessibilityLabel="Written assignment answer"
            placeholder="Write your answer (optional if you attach a file)"
            placeholderTextColor={colors.mutedText}
            value={text}
            onChangeText={setText}
            multiline
            style={[local.textArea, { backgroundColor: colors.surface, borderColor: colors.border, color: colors.text }]}
          />

          <AppButton onPress={submit} loading={saving}>
            <Text style={styles.buttonText}>{submission ? 'Update assignment' : 'Submit assignment'}</Text>
          </AppButton>

          {message ? (
            <Text accessibilityRole="alert" style={[local.msg, { color: colors.text }]}>{message}</Text>
          ) : null}
        </View>
      )}
    </View>
  );
}

const local = StyleSheet.create({
  wrap: { gap: 12 },
  submittedCard: { borderRadius: 18, borderWidth: 1, padding: 14, gap: 6 },
  submittedTop: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  submittedInfo: { flex: 1, minWidth: 0, gap: 3 },
  monoTag: { fontFamily: 'LumenMono', fontSize: 11, letterSpacing: 0.6 },
  fileText: { fontFamily: 'LumenBody', fontSize: 13, fontWeight: '600' },
  subMeta: { fontFamily: 'LumenBody', fontSize: 12 },
  checkCircle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  formStack: { gap: 10 },
  uploadZone: { borderRadius: 18, borderWidth: 1, padding: 16, alignItems: 'center', gap: 8 },
  uploadIconBox: { width: 48, height: 48, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  chooseBtn: { minHeight: 44, paddingHorizontal: 18, borderRadius: 9999, borderWidth: 1, justifyContent: 'center' },
  chooseText: { fontFamily: 'LumenDisplay', fontSize: 13, fontWeight: '700' },
  monoHint: { fontFamily: 'LumenMono', fontSize: 11 },
  textArea: { minHeight: 84, borderRadius: 16, borderWidth: 1, padding: 14, fontFamily: 'LumenBody', fontSize: 14, textAlignVertical: 'top' },
  msg: { fontFamily: 'LumenBody', fontSize: 13, textAlign: 'center' },
});
