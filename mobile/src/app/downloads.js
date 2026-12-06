import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { Link, router, useFocusEffect } from 'expo-router';
import AppButton from '../components/AppButton';
import { isPdf } from '../features/documents/documentPaths';
import { listDownloads } from '../services/documentService';
import getErrorMessage from '../utils/getErrorMessage';
import styles from '../styles';

export default function DownloadsScreen() {
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setFiles(await listDownloads());
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load downloads'));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  return (
    <View style={styles.dashboardPage}>
      <Pressable
        accessibilityRole="button"
        style={styles.textButton}
        onPress={() => router.canGoBack() ? router.back() : router.replace('/home')}
      >
        <Text style={styles.textButtonLabel}>‹ Back</Text>
      </Pressable>
      <Text accessibilityRole="header" style={styles.sectionTitle}>Downloads</Text>
      {error ? (
        <>
          <Text accessibilityRole="alert" style={styles.message}>{error}</Text>
          <AppButton onPress={load}><Text style={styles.buttonText}>Try again</Text></AppButton>
        </>
      ) : (
        <FlatList
          data={files}
          refreshing={loading}
          onRefresh={load}
          keyExtractor={(file) => file.id}
          contentContainerStyle={styles.courseList}
          ListEmptyComponent={!loading ? <Text style={styles.message}>No downloads yet.</Text> : null}
          renderItem={({ item }) => (
            <View style={styles.courseCard}>
              <Text style={styles.courseTitle}>{item.name}</Text>
              <Text style={styles.courseDescription}>Saved {new Date(item.savedAt).toLocaleString()}</Text>
              {isPdf(item.name) ? (
                <Link href={{ pathname: '/pdf-preview', params: { kind: 'saved', id: item.id, name: item.name } }} asChild>
                  <Pressable accessibilityRole="button" style={styles.textButton}>
                    <Text style={styles.textButtonLabel}>Preview PDF</Text>
                  </Pressable>
                </Link>
              ) : null}
            </View>
          )}
        />
      )}
    </View>
  );
}
