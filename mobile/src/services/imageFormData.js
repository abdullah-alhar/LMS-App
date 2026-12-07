export default function imageFormData(fields, key, asset) {
  const body = new FormData();
  for (const [name, value] of Object.entries(fields)) body.append(name, value);
  body.append(key, asset.file ?? { uri: asset.uri, name: asset.name, type: asset.mimeType });
  return body;
}
