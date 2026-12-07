import { Platform, Pressable, Text, View } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { router, useLocalSearchParams } from 'expo-router';
import ErrorState from '../components/ErrorState';
import YouTubeLessonPlayer from '../features/materials/YouTubeLessonPlayer';
import getRouteParam from '../utils/getRouteParam';
import styles from '../styles';

const config = Constants.expoConfig;
const appId = Constants.executionEnvironment === ExecutionEnvironment.StoreClient
  ? 'host.exp.exponent'
  : (Platform.OS === 'ios' ? config?.ios?.bundleIdentifier : config?.android?.package) || 'com.lmsapp.mobile';
const baseUrl = `https://${appId.toLowerCase()}/`;

export default function MaterialVideoScreen() {
  const params = useLocalSearchParams();
  const id = getRouteParam(params.id);
  const title = getRouteParam(params.title) || 'Course video';

  return (
    <View style={styles.dashboardPage}>
      <Pressable accessibilityRole="button" style={styles.textButton} onPress={() => (
        router.canGoBack() ? router.back() : router.replace('/home')
      )}>
        <Text style={styles.textButtonLabel}>‹ Back</Text>
      </Pressable>
      {typeof id === 'string' && /^[\w-]{11}$/.test(id) ? (
        <YouTubeLessonPlayer key={id} id={id} title={title} baseUrl={baseUrl} />
      ) : (
        <ErrorState message="This material does not have a valid YouTube video ID." />
      )}
    </View>
  );
}
