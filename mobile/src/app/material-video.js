import { Platform, StyleSheet, View } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useLocalSearchParams } from 'expo-router';
import ErrorState from '../components/ErrorState';
import LumenBackdrop from '../components/LumenBackdrop';
import { LumenBackHeader } from '../components/LumenHeader';
import YouTubeLessonPlayer from '../features/materials/YouTubeLessonPlayer';
import getRouteParam from '../utils/getRouteParam';
import { useLumenColors } from '../styles';

const config = Constants.expoConfig;
const appId = Constants.executionEnvironment === ExecutionEnvironment.StoreClient
  ? 'host.exp.exponent'
  : (Platform.OS === 'ios' ? config?.ios?.bundleIdentifier : config?.android?.package) || 'com.lmsapp.mobile';
const baseUrl = `https://${appId.toLowerCase()}/`;

export default function MaterialVideoScreen() {
  const colors = useLumenColors();
  const params = useLocalSearchParams();
  const id = getRouteParam(params.id);
  const title = getRouteParam(params.title) || 'Course video';

  return (
    <View style={[local.screen, { backgroundColor: colors.page }]}>
      <LumenBackdrop />
      <View style={local.container}>
        <LumenBackHeader eyebrow="Video lesson" title={title} backHref="/home" />
        {typeof id === 'string' && /^[\w-]{11}$/.test(id) ? (
          <YouTubeLessonPlayer key={id} id={id} title={title} baseUrl={baseUrl} />
        ) : (
          <ErrorState message="This material does not have a valid YouTube video ID." />
        )}
      </View>
    </View>
  );
}

const local = StyleSheet.create({
  screen: { flex: 1 },
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 16, gap: 12 },
});
