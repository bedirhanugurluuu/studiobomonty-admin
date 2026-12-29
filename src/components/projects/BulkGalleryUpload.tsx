import React, { useState } from 'react';
import { api } from '../../utils/api';
import { FormButton } from '../common/FormComponents';
import { isPortrait, sortFilesByName, uploadWithRecord } from '../../utils/bulkUpload';

interface Photo {
  file: File;
  url: string;
  vertical: boolean;
}

interface BulkGalleryUploadProps {
  projectId: string;
  /** Yeni fotoğrafların başlayacağı sıra */
  startOrder: number;
  onUploaded: (items: any[]) => void;
}

// Sitede dikey fotoğraflar ikili satırlarda durur; eşi olmayan dikey boşluk bırakır
const hasLoneVertical = (photos: Photo[]) => {
  let run = 0;
  for (const photo of photos) {
    if (photo.vertical) run += 1;
    else if (run % 2) return true;
    else run = 0;
  }
  return run % 2 === 1;
};

export default function BulkGalleryUpload({ projectId, startOrder, onUploaded }: BulkGalleryUploadProps) {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const [message, setMessage] = useState('');

  const clear = () => {
    photos.forEach((photo) => URL.revokeObjectURL(photo.url));
    setPhotos([]);
  };

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = sortFilesByName(Array.from(e.target.files || []));
    e.target.value = '';
    clear();
    setMessage('');
    try {
      setPhotos(
        await Promise.all(
          files.map(async (file) => {
            const url = URL.createObjectURL(file);
            return { file, url, vertical: await isPortrait(url) };
          })
        )
      );
    } catch {
      setMessage('Seçilen dosyalardan biri görsel olarak açılamadı. Dosyaları kontrol edip yeniden seç.');
    }
  };

  const handleUpload = async () => {
    const uploaded: any[] = [];
    setMessage('');
    try {
      for (const photo of photos) {
        setProgress(uploaded.length);
        const mode = photo.vertical ? 'vertical' : 'horizontal';
        const item = await uploadWithRecord(photo.file, `project-gallery-${mode}`, (image_path) =>
          api.projectGallery.create({ project_id: projectId, image_path, sort: startOrder + uploaded.length })
        );
        uploaded.push(item);
      }
      clear();
      setMessage(`${uploaded.length} fotoğraf yüklendi.`);
    } catch (err: any) {
      // Sıra bozulmasın diye ilk hatada durur; kalanlar listede bekler
      const failed = photos[uploaded.length];
      photos.slice(0, uploaded.length).forEach((photo) => URL.revokeObjectURL(photo.url));
      setPhotos(photos.slice(uploaded.length));
      setMessage(`${failed.file.name} yüklenemedi (${err?.message || 'bilinmeyen hata'}). Kalanlar için yeniden Yükle'ye bas.`);
    } finally {
      setProgress(null);
      if (uploaded.length) onUploaded(uploaded);
    }
  };

  const uploading = progress !== null;

  return (
    <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
      <label htmlFor="project-bulk-files" className="block text-sm font-medium text-gray-700 mb-2">
        Toplu Yükleme
      </label>
      <input
        id="project-bulk-files"
        type="file"
        accept="image/*"
        multiple
        disabled={uploading}
        onChange={handleFiles}
        className="w-full px-4 py-3 border text-black border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <p className="text-sm text-gray-600 mt-2">
        Dosya adı sırasıyla galerinin sonuna eklenir. Yatay ve dikey fotoğraflar kendiliğinden ayrılır.
      </p>

      {photos.length > 0 && (
        <>
          <ol className="grid grid-cols-3 md:grid-cols-5 gap-3 my-4">
            {photos.map((photo, index) => (
              <li key={photo.url} className="text-xs text-gray-700">
                <img src={photo.url} alt="" className="w-full h-20 object-contain bg-gray-200 rounded" />
                <span className="block mt-1 break-all">{photo.file.name}</span>
                Order {startOrder + index}, {photo.vertical ? 'dikey' : 'yatay'}
              </li>
            ))}
          </ol>
          {hasLoneVertical(photos) && (
            <p className="mb-4 text-sm text-amber-800">
              Dikey fotoğraflardan birinin yanında eşi yok, sitede yanı boş kalır.
            </p>
          )}
          <FormButton onClick={handleUpload} loading={uploading} loadingText={`Yükleniyor ${(progress || 0) + 1} / ${photos.length}`}>
            {`${photos.length} Fotoğrafı Yükle`}
          </FormButton>
        </>
      )}
      <p aria-live="polite" className="text-sm text-gray-700 mt-2">{message}</p>
    </div>
  );
}
