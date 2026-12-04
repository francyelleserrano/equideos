import { Platform } from 'react-native';

// Anexa um arquivo local (uri do image picker) ao FormData, no formato certo de cada plataforma.
export async function appendFile(form: FormData, field: string, uri: string, name: string) {
  if (Platform.OS === 'web') {
    const blob = await (await fetch(uri)).blob();
    const ext = (blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
    form.append(field, blob, `${name}.${ext}`);
    return;
  }
  const ext = (uri.split('?')[0].split('.').pop() || 'jpg').toLowerCase();
  const type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
  form.append(field, { uri, name: `${name}.${ext}`, type } as any);
}
