import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Link, useFocusEffect } from 'expo-router';
import ContentSkeleton from '../components/ContentSkeleton';
import ErrorState from '../components/ErrorState';
import LumenBackdrop from '../components/LumenBackdrop';
import { LumenBackHeader } from '../components/LumenHeader';
import { isPdf } from '../features/documents/documentPaths';
import { listDownloads } from '../services/documentService';
import getErrorMessage from '../utils/getErrorMessage';
import { useLumenColors } from '../styles';

export default function DownloadsScreen() {
  const colors = useLumenColors();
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
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <View style={local.container}>
        <LumenBackHeader eyebrow="Offline" title="Downloads" backHref="/profile" />

        {error ? (
          <ErrorState title="Downloads" message={error} onRetry={load} />
        ) : loading && files.length === 0 ? (
          <ContentSkeleton count={2} />
        ) : (
          <FlatList
            data={files}
            refreshing={loading}
            onRefresh={load}
            keyExtractor={(file) => file.id}
            contentContainerStyle={local.listContent}
            ListEmptyComponent={
              <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <Text style={[local.bodySm, { color: colors.mutedText, textAlign: 'center' }]}>
                  No downloads yet.
                </Text>
              </View>
            }
            renderItem={({ item }) => (
              <View style={[local.glassCard, { backgroundColor: colors.glass, borderColor: colors.glassBorder }]}>
                <Text style={[local.cardTitle, { color: colors.text }]}>{item.name}</Text>
                <Text style={[local.bodySm, { color: colors.mutedText }]}>
                  Saved {new Date(item.savedAt).toLocaleString()}
                </Text>
                {isPdf(item.name) ? (
                  <Link href={{ pathname: '/pdf-preview', params: { kind: 'saved', id: item.id, name: item.name } }} asChild>
                    <Pressable accessibilityRole="button" style={StyleSheet.flatten([local.previewBtn, { backgroundColor: colors.action }])}>
                      <Text style={[local.previewText, { color: colors.onAction }]}>Preview PDF</Text>
                    </Pressable>
                  </Link>
                ) : null}
              </View>
            )}
          />
        )}
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16, gap: 12 },
  listContent: { gap: 10, paddingBottom: 40 },
  glassCard: { borderRadius: 24, borderWidth: 1, padding: 16, gap: 8 },
  cardTitle: { fontFamily: 'LumenDisplay', fontSize: 17 },
  bodySm: { fontFamily: 'LumenBody', fontSize: 13 },
  previewBtn: { minHeight: 44, borderRadius: 9999, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
  previewText: { fontFamily: 'LumenDisplay', fontSize: 13, fontWeight: '700' },
});
