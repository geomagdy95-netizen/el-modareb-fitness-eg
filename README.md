# المدرّب (El-Modareb) — خطة ٦ شهور للتمرين والتغذية المصرية

تطبيق ويب شخصي بالكامل باللهجة المصرية (`dir="rtl"`) لمتابعة خطة الـ ٦ شهور (٢٦ أسبوع) بالدامبلز والكيتل بيل، مع أمثلة ورسومات توضيحية لكل تمرين، مؤقّت راحة وـ EMOM، متابعة الأكل المصري الحلال ووضع رمضان، ورسم بياني للوزن والمقاسات، مع حفظ تلقائي على الجهاز وتصدير/استيراد نسخة احتياطية JSON.

## التشغيل محلياً (Local Development)

```bash
npm install
npm run dev
```

## النشر المجاني على Cloudflare Pages عبر GitHub

1. ارفع المشروع ده على مستودع (Repository) على حسابك في **GitHub**:
   ```bash
   git remote add origin https://github.com/<USERNAME>/<REPO_NAME>.git
   git branch -M main
   git push -u origin main
   ```
2. افتح لوحة تحكم **Cloudflare Dashboard** -> **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
3. اختار المستودع بتاعك من GitHub، واضبط الإعدادات كالتالي:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. اضغط **Save and Deploy** — وخلال دقيقة هيكون عندك رابط مجاني (`*.pages.dev`) شغال على موبايلك ولابتوبك طول الـ ٦ شهور!
