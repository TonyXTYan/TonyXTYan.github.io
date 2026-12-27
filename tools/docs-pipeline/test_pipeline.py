"""Determinism, prefix serving, safety gates and route contracts."""
from pathlib import Path
from copy import deepcopy
from functools import partial
import hashlib,http.server,json,os,subprocess,threading,tempfile,urllib.request,unittest
from pipeline import build,get_profile,BuildError,normalize_math,render,source_key,sanitize,explicit_ids_outside_fences
from validate import validate

HERE=Path(__file__).resolve().parent
CLONES=Path(os.environ.get('KITDOCS_SOURCE_ROOT',str(HERE.parent/'docs-audit'))).resolve()
CONFIG=json.loads((HERE/'profiles.json').read_text())
def snapshot(d):
 return {p.relative_to(d).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(d.rglob('*')) if p.is_file()}
class QuietServer(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
class Gates(unittest.TestCase):
 def test_privacy_and_unknown(self):
  c=deepcopy(CONFIG);p=deepcopy(c['profiles']['SRKit']);p.update(repository='TonyXTYan/ThermoKit',visibility='private');c['profiles']['ThermoKit']=p
  with self.assertRaisesRegex(BuildError,'Private/unknown'):get_profile('ThermoKit',c)
  with self.assertRaisesRegex(BuildError,'Unknown'):get_profile('NoSuchKit',c)
 def test_pin_prefix_and_paths(self):
  for k,v,why in [('revision','main','immutable'),('published_prefix','/','kit-local'),('repository','Elsewhere/SRKit','Private/unknown')]:
   c=deepcopy(CONFIG);c['profiles']['SRKit'][k]=v
   with self.assertRaisesRegex(BuildError,why):get_profile('SRKit',c)
  for path,route,why in [('docs/x.md','docs/index.html','Duplicate'),('docs/x.md','docs/rust/fake.html','Reserved'),('../secret.md','docs/fake.html','canonical')]:
   c=deepcopy(CONFIG);c['profiles']['SRKit']['pages'][path]=route
   with self.assertRaisesRegex(BuildError,why):get_profile('SRKit',c)
 def test_code_math_and_raw_html(self):
  md='# Test\n\n<a id="legacy"></a>\n\n```html\n<div id="literal"></div>\n<script>bad()</script>\n```\n\n```math\nE = m c^2\n```\n\n<script>bad()</script>\n'
  self.assertEqual(explicit_ids_outside_fences(md),['legacy'])
  doc=render(md);sanitize(doc)
  self.assertTrue(doc.xpath('.//*[@id="legacy"]'));self.assertFalse(doc.xpath('.//*[@id="literal"]'));self.assertIn('id="literal"',doc.xpath('.//pre')[0].text_content());self.assertTrue(doc.xpath('.//*[local-name()="math"]'));self.assertFalse(doc.xpath('.//script'))
 def test_exact_graph_keys(self):
  a=source_key('TonyXTYan/SRKit','a'*40,'docs/a.md','same')
  self.assertNotEqual(a,source_key('TonyXTYan/SRKit','a'*40,'docs/b.md','same'))
  self.assertNotEqual(a,source_key('TonyXTYan/SRKit','b'*40,'docs/a.md','same'))
  self.assertNotEqual(a,source_key('TonyXTYan/GRKit','a'*40,'docs/a.md','same'))
 def test_atomic_and_protected_checkout(self):
  with tempfile.TemporaryDirectory(dir=HERE) as t:
   out=Path(t)/'bad'
   c=deepcopy(CONFIG);c['profiles']['SRKit']['pages']['docs/nonexistent.md']='docs/nonexistent.html'
   with self.assertRaisesRegex(BuildError,'Missing/nonregular pinned source'):build('SRKit',CLONES/'SRKit',out,c)
   self.assertFalse(out.exists())
   out.mkdir();(out/'sentinel').write_text('unchanged')
   with self.assertRaisesRegex(BuildError,'Output must be empty'):build('SRKit',CLONES/'SRKit',out)
   self.assertEqual((out/'sentinel').read_text(),'unchanged')
   with self.assertRaisesRegex(BuildError,'must not touch source clone'):build('SRKit',CLONES/'SRKit',CLONES/'SRKit'/'forbidden')
 def test_refuse_broken_local_or_active_references(self):
  with tempfile.TemporaryDirectory(dir=HERE) as tmp:
   d=Path(tmp);src=d/'source';src.mkdir()
   def git(*args):return subprocess.check_output(['git','-C',str(src),*args],stderr=subprocess.DEVNULL).decode().strip()
   git('init','-q');git('config','user.email','test@example.invalid');git('config','user.name','Fixture');git('remote','add','origin','https://github.com/TonyXTYan/SRKit.git');(src/'docs').mkdir()
   cases=[('[broken](#missing)','Missing fragment'),('[broken](absent.md)','Missing relative source path'),('![external](https://example.invalid/a.png)','External image'),('[unsafe](javascript:bad)','Unapproved link scheme'),('<a id="same"></a>\n\n<a id="same"></a>','Duplicate anchor')]
   for i,(body,why) in enumerate(cases):
    (src/'docs'/'index.md').write_text('# Fixture\n\n'+body+'\n');git('add','docs/index.md');git('commit','-qm',str(i));c=deepcopy(CONFIG);p=c['profiles']['SRKit'];p['revision']=git('rev-parse','HEAD');p['pages']={'docs/index.md':'docs/index.html'};p['generated']={}
    out=d/f'bad-{i}'
    with self.assertRaisesRegex(BuildError,why):build('SRKit',src,out,c)
    self.assertFalse(out.exists())
 def test_standalone_private_subprefix(self):
  with tempfile.TemporaryDirectory(dir=HERE) as tmp:
   d=Path(tmp)/'SRKit'
   build('SRKit',CLONES/'SRKit',d,mount_prefix='/docs-pipeline/SRKit/',preview_native_links=True)
   m=validate('SRKit',CLONES/'SRKit',d)
   self.assertEqual(m['prefix'],'/docs-pipeline/SRKit/')
   self.assertTrue(all(p['human_route'].startswith(m['prefix']) for p in m['pages']))
   self.assertTrue(all(x['preview_link']=='external-live' for x in m['native_dependencies']))
   self.assertIn('https://tonyxtyan.github.io/SRKit/docs/js/index.html',(d/'docs/index.html').read_text())
 def test_exact_clean_builds_and_prefixes(self):
  with tempfile.TemporaryDirectory(dir=HERE) as tmp:
   t=Path(tmp);a=t/'a';b=t/'b'
   for kit in ('SRKit','GRKit'):
    build(kit,CLONES/kit,a/kit);build(kit,CLONES/kit,b/kit)
    self.assertEqual(snapshot(a/kit),snapshot(b/kit),kit+' not deterministic')
    validate(kit,CLONES/kit,a/kit)
   # HTTP through actual prefixed entry point; no hosted/production server.
   server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(QuietServer,directory=str(a)))
   worker=threading.Thread(target=server.serve_forever,daemon=True);worker.start()
   try:
    for kit in ('SRKit','GRKit'):
     prefix=f'http://127.0.0.1:{server.server_address[1]}/{kit}/'
     for name in ('docs/index.html','docs/labs.html','docs/agent-index.json'):
      with urllib.request.urlopen(prefix+name,timeout=8) as resp:
       self.assertEqual(resp.status,200);self.assertGreater(len(resp.read()),100)
    print('actual HTTP entry points: /SRKit/docs/ and /GRKit/docs/, lab guide and manifest OK')
   finally:server.shutdown();server.server_close();worker.join()
if __name__=='__main__':unittest.main(verbosity=2)
