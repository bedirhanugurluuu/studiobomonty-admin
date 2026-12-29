import { storageUtils } from './supabaseStorage';

// Dosyaları adlarındaki numaraya göre sıralar (2.jpg, 10.jpg'den önce gelir)
export const sortFilesByName = (files: File[]) =>
  [...files].sort((a, b) => a.name.localeCompare(b.name, 'tr', { numeric: true }));

export const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export const isPortrait = (url: string) =>
  new Promise<boolean>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image.naturalHeight > image.naturalWidth);
    image.onerror = () => reject(new Error('Görsel okunamadı'));
    image.src = url;
  });

// Dosyayı yükler, sonra kaydı oluşturur. Kayıt oluşmazsa yüklenen dosyayı geri siler.
export async function uploadWithRecord<T>(
  file: File,
  prefix: string,
  createRecord: (imagePath: string) => PromiseLike<{ data: T; error: any }>
): Promise<T> {
  const extension = file.name.split('.').pop();
  const fileName = `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;

  const { error: uploadError } = await storageUtils.uploadFile(file, fileName);
  if (uploadError) throw uploadError;

  const { data, error } = await createRecord(`/uploads/${fileName}`);
  if (error) {
    await storageUtils.deleteFile(fileName);
    throw error;
  }
  return data;
}
