import ImageUploadPicker from '../../../components/ImageUploadPicker';
import CourseThumbnail from './CourseThumbnail';

export default function CourseThumbnailPicker(props) {
  return (
    <ImageUploadPicker
      {...props}
      Preview={CourseThumbnail}
      chooseLabel="Choose thumbnail (optional)"
      changeLabel="Change thumbnail"
    />
  );
}
