import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import CourseThumbnail from './CourseThumbnail';
import styles from '../../../styles';

const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
const typeByExtension = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export default function CourseThumbnailPicker({ asset, currentUrl, onChange, disabled }) {
  const [error, setError] = useState('');
  const [picking, setPicking] = useState(false);
  const uri = asset?.uri || currentUrl;

  const pickImage = async () => {
    setError('');
    setPicking(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({ type: imageTypes, copyToCacheDirectory: true });
      if (result.canceled) return;
      const file = result.assets[0];
      const mimeType = imageTypes.includes(file.mimeType)
        ? file.mimeType
        : typeByExtension[file.name.split('.').pop().toLowerCase()];
      if (!imageTypes.includes(mimeType)) {
        setError('Choose a JPEG, PNG, or WebP image.');
      } else if (file.size > 10 * 1024 * 1024) {
        setError('Choose an image that is 10 MB or smaller.');
      } else {
        onChange({ ...file, mimeType });
      }
    } catch {
      setError('Could not open the image picker.');
    } finally {
      setPicking(false);
    }
  };

  return (
    <>
      <CourseThumbnail uri={uri} />
      <Pressable accessibilityRole="button" style={styles.secondaryButton} onPress={pickImage} disabled={disabled || picking}>
        <Text style={styles.secondaryButtonText}>{uri ? 'Change thumbnail' : 'Choose thumbnail (optional)'}</Text>
      </Pressable>
      {asset ? (
        <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => onChange(null)} disabled={disabled}>
          <Text style={styles.textButtonLabel}>Clear selected image</Text>
        </Pressable>
      ) : null}
      {error ? <Text accessibilityRole="alert" style={styles.message}>{error}</Text> : null}
    </>
  );
}
