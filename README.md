# StudioBomonty Admin Panel

Bu admin panel StudioBomonty projesinin içerik yönetim sistemidir.

## 🚀 Deployment

Bu proje Vercel'de ayrı bir proje olarak deploy edilir.

### Vercel Deployment Ayarları

1. **Framework Preset**: Vite (otomatik algılanır)
2. **Build Command**: `npm run build` (otomatik)
3. **Output Directory**: `dist` (otomatik)
4. **Install Command**: `npm install` (otomatik)

### Environment Variables

Vercel dashboard'da şu environment variable'ları ekleyin:


## 🖼️ Toplu fotoğraf yükleme

- **Archive**: Gallery Items sayfasındaki toplu yükleme (`/admin/gallery-items/bulk`). Listeye her satırda `dosya | başlık | açıklama` yapıştırılabilir.
- **Proje galerisi**: Proje düzenleme sayfasında birden çok fotoğraf birlikte seçilir.

Fotoğraflar dosya adındaki numaraya göre sıralanır.

## 📦 Development

```bash
npm install
npm run dev
```

## 🏗️ Build

```bash
npm run build
```

Build çıktısı `dist/` klasörüne oluşturulur.

