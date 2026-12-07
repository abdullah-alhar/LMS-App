import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { isPdf } from '../features/documents/documentPaths';
import { saveDocument } from '../services/documentService';
import getErrorMessage from '../utils/getErrorMessage';
import { useLumenStyles } from '../styles';

export default function DocumentActions({ document }) {
  const styles = useLumenStyles();
  const [downloading, setDownloading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  const download = async () => {
    setDownloading(true);
    setSaved(false);
    setError('');
    try {
      await saveDocument(document);
      setSaved(true);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not download this file'));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <View>
      <View style={styles.headerActions}>
        {isPdf(document.name) ? (
          <Link href={{ pathname: '/pdf-preview', params: document }} asChild>
            <Pressable accessibilityRole="button" style={styles.textButton}>
              <Text style={styles.textButtonLabel}>Preview PDF</Text>
            </Pressable>
          </Link>
        ) : null}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: downloading, busy: downloading }}
          disabled={downloading}
          onPress={download}
          style={styles.textButton}
        >
          <Text style={styles.textButtonLabel}>{downloading ? 'Downloading…' : 'Download'}</Text>
        </Pressable>
      </View>
      {saved ? (
        <Link href="/downloads" style={styles.textButtonLabel}>Saved to Downloads · View</Link>
      ) : null}
      {error ? <Text accessibilityRole="alert" style={styles.message}>{error}</Text> : null}
    </View>
  );
}
