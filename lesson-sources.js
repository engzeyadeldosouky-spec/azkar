/* مرايا صوت الدروس — بتتجرّب قبل الوركر في التشغيل.
   الشكل:
     window.LESSON_MIRRORS = {
       'fiqh-01': ['https://drive.usercontent.google.com/download?id=FILE_ID&export=download']
     };
   المفتاح هو key الدرس زي ما بيجي من /api/lessons.
   التشغيل: المرايا بالترتيب، وبعدها الوركر، ولو الكل فشل بيفضل يلف عليهم من غير ما يقف.
   التحميل للأوفلاين: من الوركر بس (لأنه بيدعم CORS والبايتات). */
window.LESSON_MIRRORS = window.LESSON_MIRRORS || {};
