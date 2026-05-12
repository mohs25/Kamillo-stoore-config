# نشر نظام ERP على الإنترنت

## دليل النشر الشامل

---

## متطلبات سريعة (5 دقائق)

1. **حساب GitHub مجاني** → https://github.com/signup
2. **حساب Vercel مجاني** → https://vercel.com/signup (سجل بـ GitHub)
3. **حساب Railway مجاني** → https://railway.app/login (سجل بـ GitHub)

---

## الخطوة 1: رفع الكود إلى GitHub

```bash
# من مجلد المشروع
git init
git add .
git commit -m "Initial ERP production deployment"
git branch -M main

# أنشئ مستودع جديد على GitHub → https://github.com/new
# ثم اربط المستودع المحلي:
git remote add origin https://github.com/اسمك/erp-system.git
git push -u origin main
```

---

## الخطوة 2: نشر Backend على Railway

1. ادخل https://railway.app → Dashboard → **New Project**
2. اختر **Deploy from GitHub repo**
3. اختر مستودع ERP الخاص بك
4. اختار المجلد `backend` كـ **Root Directory**
5. أضف متغيرات البيئة (Environment Variables):

```
NODE_ENV=production
JWT_SECRET=اكتب-كلمة-سرية-طويلة-هنا
JWT_EXPIRES_IN=24h
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
ALLOWED_ORIGINS=https://your-app.vercel.app
SEED_ADMIN_USERNAME=erp_admin
SEED_ADMIN_PASSWORD=Erp@2024Admin!
SEED_ADMIN_FULL_NAME=مدير النظام
```

6. اذهب إلى **Settings** → **Volumes** → أضف Volume:
   - Mount Path: `/data`
   - Name: `erp-data`

7. سيتم بناء ونشر المشروع تلقائياً
8. بعد النشر، خذ الرابط من **Settings** → **Domains** (مثل: `https://erp-backend.up.railway.app`)

---

## الخطوة 3: نشر Frontend على Vercel

1. ادخل https://vercel.com → Dashboard → **Add New** → **Project**
2. اختر مستودع ERP الخاص بك
3. في إعدادات المشروع:
   - **Framework Preset**: Vite
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`

4. أضف Environment Variable:
   ```
   VITE_API_URL=https://erp-backend.up.railway.app
   ```
   (استبدل الرابط برابط الـ Backend من Railway)

5. اضغط **Deploy**

6. بعد النشر، ستحصل على رابط مثل: `https://erp-system.vercel.app`

---

## الخطوة 4: ربط Frontend مع Backend

1. ارجع إلى Railway → Settings → Environment Variables
2. أضف رابط Vercel إلى `ALLOWED_ORIGINS`:
   ```
   ALLOWED_ORIGINS=https://erp-system.vercel.app
   ```
3. Railway سيعيد النشر تلقائياً

---

## متغيرات البيئة الكاملة

### Backend (Railway)

| المتغير | الشرح | مثال |
|---------|-------|------|
| `NODE_ENV` | بيئة التشغيل | `production` |
| `PORT` | منفذ الخادم | `3000` |
| `HOST` | عنوان الخادم | `0.0.0.0` |
| `JWT_SECRET` | مفتاح التوكن (غيّره) | `your-secure-secret-here` |
| `JWT_EXPIRES_IN` | مدة صلاحية التوكن | `24h` |
| `DB_FILE` | مسار قاعدة البيانات | `/data/database/erp.sqlite` |
| `UPLOAD_DIR` | مسار رفع الصور | `/data/uploads` |
| `BACKUP_DIR` | مسار النسخ الاحتياطي | `/data/backups` |
| `CORS_ORIGINS` | النطاقات المسموح بها (محلي) | `http://localhost:5173` |
| `ALLOWED_ORIGINS` | نطاقات إضافية (إنتاج) | `https://erp.vercel.app` |
| `SEED_ADMIN_USERNAME` | اسم المدير الافتراضي | `erp_admin` |
| `SEED_ADMIN_PASSWORD` | كلمة سر المدير | `Erp@2024Admin!` |

### Frontend (Vercel)

| المتغير | الشرح | مثال |
|---------|-------|------|
| `VITE_API_URL` | رابط Backend API | `https://erp-backend.up.railway.app` |

---

## إعادة النشر مستقبلاً

### تلقائياً
- كلما تدفع تغييرات إلى GitHub (`git push`):
  - **Vercel** يعيد نشر Frontend تلقائياً
  - **Railway** يعيد نشر Backend تلقائياً

### يدوياً
```bash
# Frontend
cd frontend
npm run build
npx vercel --prod

# Backend
cd backend
# Railway يعيد النشر تلقائياً مع git push
```

### تحديث الكود ونشره
```bash
git add .
git commit -m "شرح التغيير"
git push
# ← النشر التلقائي سيبدأ
```

---

## نطاق مخصص (Custom Domain)

### Vercel
- Settings → Domains → أضف نطاقك
- تلقائياً HTTPS/SSL

### Railway
- Settings → Domains → Custom Domain
- أضف سجل CNAME في موقع النطاق

كلا المنصتين تدعم HTTPS مجاناً تلقائياً.

---

## استكشاف الأخطاء

### CORS Error
- تأكد من أن `ALLOWED_ORIGINS` في Railway تحتوي على رابط Vercel
- أعد نشر Railway بعد التعديل

### 502 Bad Gateway
- تحقق من Railway Logs
- تأكد من أن Volume مربوط بشكل صحيح

### Database Error
- تحقق من مسار `DB_FILE` (يجب أن يكون داخل Volume)
- احذف Volume وأنشئ واحداً جديداً إذا لزم الأمر

### Upload Error
- تأكد من أن `UPLOAD_DIR` داخل Volume
- حجم الملف يجب أن لا يتجاوز 3MB

---

## نشر بديل (اختياري)

### بدائل Backend
- **Render**: https://render.com → Web Service → ربط GitHub
- **Fly.io**: `fly launch` → يدعم SQLite مع Volumes
- **Koyeb**: https://koyeb.com → دعم Node.js مع Persistent Storage

### بدائل Frontend
- **Netlify**: اسحب وأفلت مجلد `dist` أو اربط GitHub
- **Cloudflare Pages**: اربط GitHub → إطار العمل: Vite
- **Surge.sh**: `npx surge ./dist`

### بديل سريع (تجربة فورية)
```bash
# 1. شغل Backend + Frontend محلياً
cd backend && node server.js &
cd frontend && npx serve -s dist -l 5173 &

# 2. tunnel عام
npx localtunnel --port 3000
# ← ستحصل على رابط مؤقت مثل https://abc.loca.lt
```

---

## بنية المشهد النهائية

```
🌐 المستخدم ← https://erp.vercel.app (Vercel)
                        ↓
              API Calls عبر HTTPS
                        ↓
⚙️ Backend ← https://erp-backend.railway.app (Railway)
                        ↓
              📦 SQLite Database (Persistent Volume)
              🖼️ Uploads (Persistent Volume)
```
