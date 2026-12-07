# خطوات التشغيل

1. **GitHub**: ارفع كل محتويات المجلد ده على الريبو الجديد (مع مجلد `.github/workflows`).
2. **Railway → realvoice-server → Connect Repo**: اربط الريبو. بعد كده من **Variables** ضيف:
   - `FIREBASE_SERVICE_ACCOUNT` = محتوى ملف الـ service account كامل (Firebase Console ← Project settings ← Service accounts ← Generate new private key)
   - `AGORA_APP_ID` و `AGORA_APP_CERTIFICATE` (من Agora Console)
3. **Firebase Console → Realtime Database → Rules**: الصق محتوى `database.rules.json` واضغط Publish.
4. اجعل نفسك أدمن: Realtime Database ← `users/<UID بتاعك>/isAdmin` = `true` (boolean).
5. جرّب `https://realvoice-server-production-dbc79a9c.up.railway.app/health` لازم يرجّع `{"ok":true}`.
6. Firebase Console → Authentication → Settings → Authorized domains: ضيف دومين Railway لو هتفتح التطبيق/الأدمن من الويب.
