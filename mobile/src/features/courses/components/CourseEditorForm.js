import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import AppButton from '../../../components/AppButton';
import AppTextInput from '../../../components/AppTextInput';
import CourseThumbnailPicker from './CourseThumbnailPicker';
import { useLumenStyles } from '../../../styles';

export default function CourseEditorForm({ course, saving, onSave, onCancel }) {
  const styles = useLumenStyles();
  const [title, setTitle] = useState(course.title || '');
  const [code, setCode] = useState(course.code || '');
  const [description, setDescription] = useState(course.description || '');
  const [enrolKey, setEnrolKey] = useState('');
  const [thumbnail, setThumbnail] = useState(null);
  const [semester, setSemester] = useState(course.semester || '');
  const [year, setYear] = useState(course.year?.toString() || '');

  const save = () => onSave({
    title: title.trim(),
    code: code.trim().toUpperCase(),
    description: description.trim(),
    semester: semester.trim(),
    year: year.trim(),
    ...(enrolKey.trim() ? { enrolKey: enrolKey.trim() } : {}),
  }, thumbnail);

  return (
    <View style={styles.courseCard}>
      <Text style={styles.sectionTitle}>Edit course</Text>
      <AppTextInput placeholder="Course title" value={title} onChangeText={setTitle} />
      <AppTextInput placeholder="Course code" value={code} onChangeText={setCode} autoCapitalize="characters" />
      <AppTextInput
        style={styles.multilineInput}
        placeholder="Description"
        value={description}
        onChangeText={setDescription}
        multiline
      />
      <AppTextInput
        placeholder="New enrolment key (optional)"
        value={enrolKey}
        onChangeText={setEnrolKey}
        autoCapitalize="none"
      />
      <CourseThumbnailPicker
        asset={thumbnail}
        currentUrl={course.thumbnail?.url}
        onChange={setThumbnail}
        disabled={saving}
      />
      <AppTextInput placeholder="Semester (optional)" value={semester} onChangeText={setSemester} maxLength={40} />
      <AppTextInput placeholder="Year (optional)" value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} />
      <AppButton onPress={save} loading={saving}>
        <Text style={styles.buttonText}>Save changes</Text>
      </AppButton>
      <Pressable accessibilityRole="button" style={styles.secondaryButton} onPress={onCancel}>
        <Text style={styles.secondaryButtonText}>Cancel editing</Text>
      </Pressable>
    </View>
  );
}
