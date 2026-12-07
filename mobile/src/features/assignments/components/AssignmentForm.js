import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import AppButton from '../../../components/AppButton';
import AppTextInput from '../../../components/AppTextInput';
import getErrorMessage from '../../../utils/getErrorMessage';
import { useLumenStyles } from '../../../styles';

export default function AssignmentForm({ assignment, onSave, onCancel, saving }) {
  const styles = useLumenStyles();
  const [title, setTitle] = useState(assignment?.title ?? '');
  const [instructions, setInstructions] = useState(assignment?.instructions ?? '');
  const [dueDate, setDueDate] = useState(assignment?.dueDate ?? '');
  const [maxMarks, setMaxMarks] = useState(String(assignment?.maxMarks ?? 100));
  const [message, setMessage] = useState('');
  const editing = Boolean(assignment);

  const submit = async () => {
    setMessage('');
    const parsedDate = new Date(dueDate.trim());
    const marks = Number(maxMarks);
    if (!title.trim() || Number.isNaN(parsedDate.getTime()) || !Number.isFinite(marks) || marks < 1) {
      setMessage('Enter a title, a valid due date and time, and marks of at least 1.');
      return;
    }

    try {
      const saved = await onSave({
        title: title.trim(),
        instructions: instructions.trim(),
        dueDate: parsedDate.toISOString(),
        maxMarks: marks,
      });
      if (!saved || editing) return;
    } catch (error) {
      setMessage(getErrorMessage(error, 'Could not save assignment'));
      return;
    }
    setTitle('');
    setInstructions('');
    setDueDate('');
    setMaxMarks('100');
  };

  return (
    <View style={editing ? undefined : styles.courseCard}>
      <Text style={styles.sectionTitle}>{editing ? 'Edit assignment' : 'Create assignment'}</Text>
      <AppTextInput placeholder="Assignment title" value={title} onChangeText={setTitle} editable={!saving} />
      <AppTextInput
        style={styles.multilineInput}
        placeholder="Instructions"
        value={instructions}
        onChangeText={setInstructions}
        editable={!saving}
        multiline
      />
      {editing ? (
        <Text style={styles.courseDescription}>
          Current deadline: {new Date(assignment.dueDate).toLocaleString()}. To change it, enter a local date and time like 2026-12-01T23:59.
        </Text>
      ) : null}
      <AppTextInput
        placeholder="Due date and time, e.g. 2026-12-01T23:59"
        value={dueDate}
        onChangeText={setDueDate}
        editable={!saving}
        autoCapitalize="none"
      />
      <AppTextInput
        placeholder="Maximum marks"
        value={maxMarks}
        onChangeText={setMaxMarks}
        editable={!saving}
        keyboardType="decimal-pad"
      />
      {message ? <Text accessibilityRole="alert" style={styles.message}>{message}</Text> : null}
      <AppButton onPress={submit} loading={saving}>
        <Text style={styles.buttonText}>{editing ? 'Save changes' : 'Create assignment'}</Text>
      </AppButton>
      {onCancel ? (
        <Pressable accessibilityRole="button" style={styles.secondaryButton} onPress={onCancel} disabled={saving}>
          <Text style={styles.secondaryButtonText}>Cancel</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
