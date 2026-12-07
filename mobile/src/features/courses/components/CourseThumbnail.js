import { Image, StyleSheet } from 'react-native';

export default function CourseThumbnail({ uri }) {
  if (!uri) return null;
  return (
    <Image
      source={{ uri }}
      style={styles.image}
      resizeMode="cover"
      accessible={false}
    />
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', aspectRatio: 2.5, borderRadius: 8 },
});
