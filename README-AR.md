# خطوات التشغيل

1. **GitHub**: ارفع كل محتويات المجلد ده على الريبو الجديد (مع مجلد `.github/workflows`).
2. **Railway → realvoice-server → Connect Repo**: اربط الريبو. بعد كده من **Variables** ضيف:
   - `FIREBASE_SERVICE_ACCOUNT` = محتوى ملف الـ service account كامل (Firebase Console ← Project settings ← Service accounts ← Generate new private key)
   - `AGORA_APP_ID` و `AGORA_APP_CERTIFICATE` (من Agora Console)
3. **Firebase Console → Realtime Database → Rules**: الصق محتوى `database.rules.json` واضغط Publish.
4. اجعل نفسك أدمن: Realtime Database ← `users/<UID بتاعك>/isAdmin` = `true` (boolean).
5. جرّب `https://realvoice-server-production-dbc79a9c.up.railway.app/health` لازم يرجّع `{"ok":true}`.
6. Firebase Console → Authentication → Settings → Authorized domains: ضيف دومين Railway لو هتفتح التطبيق/الأدمن من الويب.

---

# 🎰 لعبة LUCKY 77 + قسم الألعاب (إضافة جديدة)

**الملفات الجديدة/المعدّلة:**
- `games.js` + مجلد `games/lucky77/` (الأيقونة والكرز والسبعة والبطيخ) → ارفعهم جنب `index.html`.
- `index.html` و `script.js` (زر 🎮 في الغرفة بقى بيفتح قائمة الألعاب).
- `admin.html` (تبويب جديد **🎮 الألعاب**).
- `server.js` (نفس الملف في سيرفر Railway وسيرفر Vercel) فيه المسارات: `/lucky77/state` و `/lucky77/bet` و `/lucky77/myHistory` و `/admin/lucky77Stats`.
- `.github/workflows/build-apk.yml` (علشان `games.js` ومجلد `games` يتنسخوا في الـ APK).

**بعد الرفع:** اعمل Redeploy للسيرفر (Vercel/Railway). مفيش حاجة تتغيّر في Firebase Rules (اللعبة بتكتب عن طريق السيرفر بس).

**التحكم من لوحة الأدمن ← 🎮 الألعاب:**
- إخفاء/إظهار اللعبة، وترتيبها (▲▼ أو رقم الترتيب) ثم «حفظ الترتيب».
- إضافة ألعاب «قريباً» (اسم + أيقونة اختيارية) وحذفها.
- ضبط احتمالات الرموز، مضاعف كل خانة، أوزان العجلة الداخلية، قيم الرقاقات، وأقصى رهان — مع حساب RTP لحظي (الافتراضي ≈ 95%).
- إحصائيات: إجمالي الرهانات/الجوائز/صافي الربح/RTP الفعلي.

**اختياري:** متغير `LUCKY77_SECRET` في السيرفر (أي نص طويل عشوائي) لتأمين نتيجة الجولات.
