# -*- coding: utf-8 -*-
from html.parser import HTMLParser
import re, os, subprocess

d = r"D:\workSpace\java\pet-3d-zoo"
p = os.path.join(d, "index.html")
s = open(p, encoding="utf-8").read()

class P(HTMLParser):
    def __init__(self):
        super().__init__(); self.stack = []; self.err = []
    def handle_starttag(self, t, a):
        if t not in ('meta','link','br','img','input','hr','source','area','base','col','embed','param','track','wbr'):
            self.stack.append(t)
    def handle_endtag(self, t):
        if self.stack and self.stack[-1] == t: self.stack.pop()
        else: self.err.append('mismatch </%s> stack=%s' % (t, self.stack[-3:]))

pp = P(); pp.feed(s)
print('unclosed:', pp.stack, 'errors:', pp.err)
print('local lib ref:', './model-viewer.min.js' in s,
      'lib exists:', os.path.exists(os.path.join(d, 'model-viewer.min.js')))
print('species count:', len(re.findall(r'\{k:"', s)))
js = re.search(r'<script>([\s\S]*?)</script>', s).group(1)
chk = os.path.join(d, '_check.js')
open(chk, 'w', encoding='utf-8').write(js)
node = r"C:\Users\18017\.workbuddy\binaries\node\versions\22.22.2-3\node.exe"
r = subprocess.run([node, '--check', chk], capture_output=True, text=True,
                   encoding='utf-8', errors='replace')
print('node --check exit:', r.returncode, r.stdout.strip(), r.stderr.strip())
os.remove(chk)
