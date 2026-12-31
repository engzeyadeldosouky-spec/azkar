# تنظيف بيانات الموقع الدقيقة من عدّاد الزيارات

## الحالة

من ٣١ ديسمبر ٢٠٢٦، `track.js` ما بقاش يبعت مكان الزائر خالص. الاختبارات في
`tests/track.test.mjs` بتثبت إن مفيش `la`/`lo` ولا أي حقل مكان في أي طلب
متعلّق بالعدّاد.

اللي فاضل هو **البيانات القديمة**: سجلات اتكتبت قبل التاريخ ده وفيها مكان.
الوثيقة دي خطة تنظيفها.

## تنبيه مهم قبل أي حاجة

- **مفيش وصول لبيانات عدّاد الزيارات من هنا.** عامل `binyan-analytics` مش في
  المستودع ده، وما فيش مفتاح KV في المستودع. كل اللي تحت مبني على شكل
  الاستجابة اللي الدالة بتقراها (`functions/api/[[path]].js`)، مش على فحص
  فعلي للسجلات. أول خطوة في الخطة هي الفحص، مش الحذف.
- **ما اتعملش أي تغيير على KV الإنتاجية.** الخطة دي للتنفيذ من صاحب الحساب.

## إيه اللي كان بيتجمع بالظبط

`track.js` قبل الإصلاح كان بيقرا المكان من `localStorage` (المفتاحان
`salah.place.v1` و`qibla.place.v1`) ويبعت مع كل زيارة:

| الحقل | القيمة | دقة |
| --- | --- | --- |
| `la` | خط العرض بخانتين عشريتين، مثل `30.55` | حدود ١.١ كم |
| `lo` | خط الطول بخانتين عشريتين، مثل `31.01` | حدود ١.١ كم |
| `v` | معرّف زائر دائم في `localStorage` | ثابت لكل جهاز |
| `s` | مقاس الشاشة | بصمة مساعدة |
| `z` | المنطقة الزمنية | بصمة مساعدة |
| `o` | عائلة نظام التشغيل | بصمة مساعدة |

الحقول اللي ما فيها مكان: `t` (نوع الحدث)، `p` (مسار الصفحة)، `r` (مضيف
المُحيل)، `k` (توكن الكتابة)، `l` و`c` (عنوان الدرس ومقرّره عند التشغيل).

**اللي بيتخزّن في العدّاد** حسب الاستجابة اللي `GET /api/admin/geo` بتقراها:
لكل جهاز `{n, c, k, pl, f, l, pv, active}`، ولكل مدينة `{c, k, n, last}`.
الحقل `pl` هو مكان الجهاز بعرض حتى ٨٠ حرف، وهو اللي كان بيتبني من `la`/`lo`
(أو من المكان اليدوي). ممكن كمان يكون العدّاد خزّن `la`/`lo` نفسهم أو مشتقًا
منهم مفتاح تخزين. **ده اللي لازم يتأكد من التصدير قبل الحذف.**

## الخطة

### ١) تصدير للقراءة فقط، وحفظ نسخة

```bash
# قائمة المفاتيح
npx wrangler kv key list --namespace-id <KV_NAMESPACE_ID> --remote > keys.json

# تنزيل كل قيمة في ملف واحد (سطر JSON لكل مفتاح)
node -e '
const fs=require("fs");
const keys=JSON.parse(fs.readFileSync("keys.json","utf8"));
console.log(keys.map(k=>k.name).join("\n"));
' > names.txt

while read -r name; do
  val=$(npx wrangler kv key get --namespace-id <KV_NAMESPACE_ID> --remote "$name")
  printf "%s\t%s\n" "$name" "$val"
done < names.txt > dump.tsv
```

خد نسخة من `dump.tsv` بره الجهاز قبل أي كتابة. دي خطة الرجوع الوحيدة.

> لاحظ إن أسماء الأوامر في wrangler بتتغيّر بين الإصدارات. لو `kv key get`
> رفض، شوف `npx wrangler kv --help` وخد الأمر المكافئ.

### ٢) تحديد السجلات اللي فيها مكان

```bash
# السجلات اللي فيها la/lo صريحة
grep -n '"la"\|"lo"' dump.tsv | cut -f1 > has-coords.txt

# السجلات اللي فيها pl غير فاضي
grep -n '"pl":"[^"]' dump.tsv | cut -f1 > has-place.txt

wc -l has-coords.txt has-place.txt
```

افتح عيّنة من كل نوع (٣ إلى ٥ سجلات) واقراها بنفسك قبل أي تعديل. الشكل
الحقيقي هو اللي يحكم، مش الافتراض.

### ٣) التنظيف: تعديل الحقل، مش حذف السجل

القاعدة: **ما تمسحش سجل كامل عشان حقل واحد.** السجل فيه عدّادات وتواريخ
هي أساس الأرقام في اللوحة. شيل حقل المكان بس:

```bash
node - <<'JS'
const fs = require('fs');
const lines = fs.readFileSync('dump.tsv', 'utf8').split('\n').filter(Boolean);
const out = [];
for (const line of lines) {
  const [name, ...rest] = line.split('\t');
  const raw = rest.join('\t');
  let value;
  try { value = JSON.parse(raw); } catch { out.push([name, raw, 'skip']); continue; }
  const before = JSON.stringify(value);
  // شيل حقول الإحداثيات من أي مستوى في السجل
  (function walk(node) {
    if (!node || typeof node !== 'object') { return; }
    delete node.la; delete node.lo; delete node.lat; delete node.lon;
    delete node.latitude; delete node.longitude; delete node.coords;
    for (const k of Object.keys(node)) { walk(node[k]); }
  })(value);
  const after = JSON.stringify(value);
  out.push([name, after, before === after ? 'same' : 'clean']);
}
fs.writeFileSync('dump.cleaned.tsv', out.map(r => r.join('\t')).join('\n'));
console.log(out.filter(r => r[2] === 'clean').length, 'records to rewrite,',
            out.filter(r => r[2] === 'same').length, 'untouched');
JS
```

`pl` محتاج قرار منفصل: لو قيمته مكان دقيق (إحداثيات أو اسم مكان الجهاز)،
شيله كمان وخلّيه فاضي، لأن اللوحة بتعرض «غير متاح» لما يكون فاضي. لو قيمته
مدينة عامة، سيبها. القرار ده بالعين على العيّنة، مش بالتخمين.

### ٤) الكتابة والتحقق

```bash
# اكتب السجلات المعدّلة بس
awk -F'\t' '$3=="clean"{print $1"\t"$2}' dump.cleaned.tsv | while IFS=$'\t' read -r name val; do
  printf '%s' "$val" | npx wrangler kv key put --namespace-id <KV_NAMESPACE_ID> --remote "$name" --path -
done
```

بعد الكتابة:

1. افتح `/admin-geo` وشوف إن الأرقام زي ما هي (إجمالي الزيارات، الأجهزة).
2. اتأكد إن خانة «مكان الجهاز» بقت «غير متاح» لكل السجلات اللي نضّفتها.
3. ارجع اتصدّر تاني وكرر `grep -c '"la"'` و`grep -c '"lo"'` وتأكد إنهم صفر.
4. سيب النسخة الأصلية أسبوع قبل ما تمسحها.

### ٥) الرجوع

لو أي رقم اتغيّر أو اللوحة باظت: استرجع القيم من `dump.tsv` بنفس أمر
`kv key put`. النسخة دي هي المرجع.

## اللي مش داخل في الخطة

- **مش بنمسح عدّادات ولا تواريخ.** الأرقام المجمّعة مش بيانات شخصية، وهي أساس
  اللوحة.
- **مش بنلمس `bn_vid` عند الزوار.** ده معرّف في متصفحهم، مش في السيرفر،
  ومسحه من السيرفر ما بيمسحه من عندهم. تقليل عمره اقتراح منفصل.
- **مش بنغيّر شكل الاستجابة** اللي الدالة بتقراها. لو الحقول اتشالت من
  السجلات، `pl` بيرجع فاضي واللوحة بتقول «غير متاح» من غير أي تعديل كود.
