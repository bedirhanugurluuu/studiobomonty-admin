import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../utils/api';
import { useBreadcrumb } from '../../contexts/BreadcrumbContext';
import { FormLayout } from '../../components/common/PageLayout';
import { FormButton, FormActions } from '../../components/common/FormComponents';
import { formatSize, sortFilesByName, uploadWithRecord } from '../../utils/bulkUpload';

interface Row {
  key: string;
  file: File;
  previewUrl: string;
  title: string;
  description: string;
  status: 'waiting' | 'uploading' | 'done' | 'error';
  message?: string;
}

const inputClass =
  'w-full px-3 py-2 border border-gray-300 rounded-lg text-black focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100';

export default function GalleryItemsBulkPage() {
  const { setBreadcrumbs } = useBreadcrumb();
  const [rows, setRows] = useState<Row[]>([]);
  const [list, setList] = useState('');
  const [listMessage, setListMessage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const previewUrls = useRef<string[]>([]);

  useEffect(() => {
    setBreadcrumbs([
      { name: 'Ana Sayfa', to: '/admin/dashboard' },
      { name: 'Gallery Items', to: '/admin/gallery-items' },
      { name: 'Toplu Yükleme' }
    ]);
  }, [setBreadcrumbs]);

  useEffect(() => () => previewUrls.current.forEach((url) => URL.revokeObjectURL(url)), []);

  const updateRow = (key: string, changes: Partial<Row>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...changes } : row)));

  const handleFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const added = sortFilesByName(Array.from(e.target.files || [])).map((file) => {
      const previewUrl = URL.createObjectURL(file);
      previewUrls.current.push(previewUrl);
      return { key: previewUrl, file, previewUrl, title: '', description: '', status: 'waiting' as const };
    });
    e.target.value = '';
    setRows((current) => [...current, ...added]);
  };

  // Her satır: dosya adı | başlık | açıklama
  const applyList = () => {
    const texts = new Map<string, string[]>();
    list.split('\n').forEach((line) => {
      const [name, ...rest] = line.split('|').map((part) => part.trim());
      if (name && rest[0]) texts.set(name, rest);
    });
    const matched = rows.filter((row) => row.status !== 'done' && texts.has(row.file.name));
    setRows((current) =>
      current.map((row) => {
        const text = row.status === 'done' ? undefined : texts.get(row.file.name);
        return text ? { ...row, title: text[0], description: text[1] || '' } : row;
      })
    );
    setListMessage(`${texts.size} satırdan ${matched.length} tanesi bir dosyayla eşleşti.`);
  };

  const pending = rows.filter((row) => row.status !== 'done');
  const doneCount = rows.length - pending.length;

  const handleUpload = async () => {
    setError('');
    if (pending.some((row) => !row.title.trim())) {
      setError('Her fotoğrafa bir başlık yaz.');
      return;
    }

    setUploading(true);
    try {
      const { data: existing, error: fetchError } = await api.galleryItems.getAll();
      if (fetchError) throw fetchError;
      let order = Math.max(0, ...(existing || []).map((item: any) => Number(item.display_order) || 0));

      for (const row of pending) {
        updateRow(row.key, { status: 'uploading', message: undefined });
        try {
          await uploadWithRecord(row.file, 'gallery', (image) =>
            api.galleryItems.create({
              title: row.title.trim(),
              description: row.description.trim() || null,
              image,
              display_order: order + 1
            })
          );
          order += 1;
          updateRow(row.key, { status: 'done' });
        } catch (err: any) {
          updateRow(row.key, { status: 'error', message: err?.message || 'Yüklenemedi' });
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Mevcut görseller okunamadı, yükleme başlamadı.');
    } finally {
      setUploading(false);
    }
  };

  const statusText = (row: Row) => {
    if (row.status === 'uploading') return 'Yükleniyor';
    if (row.status === 'done') return 'Yüklendi';
    if (row.status === 'error') return `Yüklenemedi: ${row.message}`;
    return 'Bekliyor';
  };

  return (
    <FormLayout
      title="Toplu Yükleme"
      subtitle="Archive sayfasına birden fazla fotoğrafı tek seferde ekleyin"
      backUrl="/admin/gallery-items"
    >
      <div className="space-y-6">
        <div>
          <label htmlFor="bulk-files" className="block text-sm font-medium text-gray-700 mb-2">
            Fotoğraflar
          </label>
          <input
            id="bulk-files"
            type="file"
            accept="image/*"
            multiple
            disabled={uploading}
            onChange={handleFiles}
            className={inputClass}
          />
          <p className="text-sm text-gray-600 mt-2">Dosya adı sırasıyla, mevcut fotoğrafların arkasına eklenir.</p>
        </div>

        {rows.length > 0 && (
          <>
            <div>
              <label htmlFor="bulk-list" className="block text-sm font-medium text-gray-700 mb-2">
                Başlıkları liste olarak yapıştır (isteğe bağlı)
              </label>
              <textarea
                id="bulk-list"
                value={list}
                onChange={(e) => setList(e.target.value)}
                placeholder="01.webp | Başlık | Açıklama"
                rows={4}
                className={`${inputClass} bg-white`}
              />
              <div className="flex items-center gap-4 mt-2">
                <FormButton onClick={applyList} variant="secondary" disabled={uploading || !list.trim()}>
                  Listeyi Uygula
                </FormButton>
                <span className="text-sm text-gray-600">{listMessage}</span>
              </div>
            </div>

            <ul className="divide-y divide-gray-200">
              {rows.map((row) => (
                <li key={row.key} className="flex flex-wrap md:flex-nowrap items-center gap-4 py-3">
                  <img src={row.previewUrl} alt="" className="w-20 h-20 object-contain bg-gray-100 rounded" />
                  <div className="w-52 text-sm">
                    <div className="text-gray-900 break-all">{row.file.name}</div>
                    <div className="text-gray-600">{formatSize(row.file.size)}</div>
                    <div className={row.status === 'error' ? 'text-red-700' : row.status === 'done' ? 'text-green-700' : 'text-gray-600'}>
                      {statusText(row)}
                    </div>
                  </div>
                  <input
                    aria-label={`Başlık: ${row.file.name}`}
                    placeholder="Başlık"
                    value={row.title}
                    disabled={uploading || row.status === 'done'}
                    onChange={(e) => updateRow(row.key, { title: e.target.value })}
                    className={inputClass}
                  />
                  <input
                    aria-label={`Açıklama: ${row.file.name}`}
                    placeholder="Açıklama"
                    value={row.description}
                    disabled={uploading || row.status === 'done'}
                    onChange={(e) => updateRow(row.key, { description: e.target.value })}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={() => setRows((current) => current.filter((item) => item.key !== row.key))}
                    className={`text-sm text-red-700 hover:underline disabled:opacity-50 ${row.status === 'done' ? 'invisible' : ''}`}
                  >
                    Çıkar
                  </button>
                </li>
              ))}
            </ul>

            {error && <p role="alert" className="text-red-700">{error}</p>}
            <p aria-live="polite" className="text-gray-700">{doneCount} / {rows.length} fotoğraf yüklendi</p>

            <FormActions>
              <FormButton onClick={handleUpload} loading={uploading} loadingText="Yükleniyor" disabled={!pending.length}>
                {pending.length ? `${pending.length} Fotoğrafı Yükle` : 'Hepsi Yüklendi'}
              </FormButton>
              <Link to="/admin/gallery-items" className="self-center text-blue-700 hover:underline">
                Listeye Dön
              </Link>
            </FormActions>
          </>
        )}
      </div>
    </FormLayout>
  );
}
