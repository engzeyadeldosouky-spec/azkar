import io, re, os, shutil, sys

R = '/tmp/azkar/'
os.chdir(R)

def read(p):
    return io.open(p, encoding='utf-8').read()

def write(p, s):
    io.open(p, 'w', encoding='utf-8').write(s)

# 1) HTML: link + script
for page, css in (('minshawi.html', 'minshawi.css'), ('ayat.html', 'ayat.css')):
    s = read(page)
    if 'ambient.css' not in s:
        s = s.replace('<link rel="stylesheet" href="%s">' % css,
                      '<link rel="stylesheet" href="%s">\n<link rel="stylesheet" href="ambient.css">' % css, 1)
    if 'ambient.js' not in s:
        s = s.replace('<script defer src="track.js">',
                      '<script defer src="ambient.js"></script>\n<script defer src="track.js">', 1)
    write(page, s)

# 2) minshawi.html: remove old embers canvas
s = read('minshawi.html')
s = s.replace('          <div class="mnsh-ambient" id="mnsh-ambient" aria-hidden="true"><canvas id="mnsh-ambient-c"></canvas></div>\n', '')
write('minshawi.html', s)

# 3) minshawi.js: replace the embers IIFE with a small player-state block
s = read('minshawi.js')
marker = '/* ---------- خلفية متحركة هادئة خلف لوحة الآيات وقت التشغيل'
i = s.find(marker)
if i == -1:
    print('MARKER NOT FOUND')
    sys.exit(1)
new = u'''/* ---------- حالة «بيتشغّل» على المشغّل ----------
   الخلفية المتحركة بقت فيديو في ambient.js، فالكانفس القديم (الجمرات) اتشال.
   اللي فاضل هنا علامة التشغيل اللي المشغّل بيلقط منها الضوء. */
(function () {
  var panel = document.getElementById('mnsh-quran');
  var audio = document.getElementById('mnsh-audio');
  var player = document.getElementById('mnsh-player');
  if (!panel || !audio) { return; }
  function mark(on) {
    panel.classList.toggle('is-playing', on);
    if (player) { player.classList.toggle('is-playing', on); }
  }
  audio.addEventListener('play', function () { mark(true); });
  audio.addEventListener('playing', function () { mark(true); });
  audio.addEventListener('pause', function () { mark(false); });
  audio.addEventListener('ended', function () { mark(false); });
})();
'''
s = s[:i] + new
# 4) skip the description span when a section has none
s = s.replace("'<span class=\"mnsh-link__d\">' + (s.desc || '') + '</span></button>';",
              "(s.desc ? '<span class=\"mnsh-link__d\">' + s.desc + '</span>' : '') + '</button>';")
s = s.replace("el.desc.innerHTML = LONGDESC[state.section] || ('<p>' + (sec && sec.desc ? sec.desc : '') + '</p>');",
              "el.desc.innerHTML = LONGDESC[state.section] || (sec && sec.desc ? '<p>' + sec.desc + '</p>' : '');")
write('minshawi.js', s)

# 5) data: drop the murattal subtitle
d = read('minshawi-data.js')
old = u'"desc":"الختمة الكاملة بصوت الشيخ، نسخة الإذاعة المصرية.",'
if old in d:
    d = d.replace(old, '', 1)
    write('minshawi-data.js', d)
    print('desc removed')
else:
    print('desc string not found')

# 6) sw.js: never cache the background videos
s = read('sw.js')
anchor = "  if (url.pathname === '/api' || url.pathname.indexOf('/api/') === 0) { return; }\n"
if '/media/' not in s:
    add = anchor + u'''
  /* فيديوهات الخلفيات (media/): شبكة بس، من غير كاش العامل. حجمها أكبر من
     حد الملف اللي العامل بيحفظه، وبتتبدّل مع كل تحسين، وكاش HTTP كفاية. */
  if (url.pathname.indexOf('/media/') === 0) { return; }
'''
    s = s.replace(anchor, add, 1)
    write('sw.js', s)
    print('sw patched')
print('ok')
