"""Regression tests for the checked-in static public catalogue."""
import collections
import json
import re
import subprocess
import unittest
import unicodedata
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
HUB=ROOT/'PhysicsKits'
UI=HUB/'ui'
PUBLIC={'QMKit':71,'SRKit':22,'GRKit':6,'EMKit':10}
ALIASES=('PhysicsKit','PhysicKit')


class PublicCatalogue(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows=json.loads((UI/'front-catalogue.json').read_text())
        cls.release=json.loads((HUB/'release.json').read_text())
        cls.keys={i['kit']+'/'+i['name'] for i in cls.rows}
    def test_exact_coverage(self):
        self.assertEqual(collections.Counter(i['kit'] for i in self.rows),PUBLIC)
        self.assertEqual(len(self.keys),109)
        self.assertEqual(len({i['url'] for i in self.rows}),109)
        self.assertEqual(collections.Counter(i['kind'] for i in self.rows),{'shared':98,'original':9,'bridge':2})
        self.assertEqual({i['name'] for i in self.rows if i['kind']=='bridge'},{'laser','laser-amplifier'})
        self.assertEqual({i['name'] for i in self.rows if i['kit']=='QMKit' and i['kind']=='original'},
            {'gpu','xr-bell','xr-sculptor','xr-condensate'})
    def test_real_native_destinations(self):
        for i in self.rows:
            kit=i['kit']; native=self.release['kits'][kit]['nativeFiles']
            self.assertRegex(i['url'],r'^/'+kit+r'/(demo|lab|xr)/[a-z0-9-]+/$')
            self.assertIn(i['url'],native)
            self.assertIn(i['exampleDoc'].split('#')[0],native)
            if i.get('originalUrl'):
                self.assertIn(i['originalUrl'],native)
                self.assertEqual(i['originalUrl'],i['url']+'original.html')
            for media in ('poster','dark','video'):
                value=i.get(media)
                if value and not value.startswith('/PhysicsKits/ui/native-preview'):
                    self.assertIn(value,native)
            if i.get('liveBase'):
                self.assertIn(i['liveBase']+'open.js',native)
                self.assertIn(i['liveBase']+'kit/mount.js',native)
                self.assertRegex(i['liveVersion'],r'^[a-f0-9]+$')
                self.assertEqual(i['kind'],'shared')
            if i.get('frames'):
                for palette in ('light','dark'):
                    for j in range(12):
                        self.assertIn(i['frames']+palette+'-'+str(j)+'.svg',native)
        self.assertEqual(sum(bool(i.get('liveBase')) for i in self.rows),93)
        self.assertEqual(sum(bool(i.get('video')) for i in self.rows),77)
        self.assertEqual(sum(i['poster']=='/PhysicsKits/ui/native-preview.svg' for i in self.rows),6)
    def test_evidence(self):
        self.assertEqual(set(self.release['kits']),set(PUBLIC))
        self.assertEqual(set(self.release['chronology']['records']),self.keys)
        self.assertEqual(sum(bool(i.get('example')) for i in self.rows),99)
        for i in self.rows:
            if i.get('example'):
                self.assertRegex(i['exampleSource'],r'^https://github.com/TonyXTYan/'+i['kit']+r'/blob/[a-f0-9]{40}/.+#L\d+')
                self.assertEqual(self.release['kits'][i['kit']]['sourceExamples'][i['name']]['url'],i['exampleSource'])
        for kit,e in self.release['kits'].items():
            self.assertRegex(e['sourceCommit'],r'^[0-9a-f]{40}$')
            self.assertRegex(e['sourceTree'],r'^[0-9a-f]{40}$')
            for path,sha in e['nativeFiles'].items():
                self.assertTrue(path.startswith('/'+kit+'/'))
                self.assertRegex(sha,r'^[a-f0-9]{64}$')
    def test_public_only_and_referenced_ui_files(self):
        for p in HUB.rglob('*'):
            if p.is_file():
                s=p.read_text()
                self.assertNotRegex(s,r'(?i)/review/|\.chatgpt\.site|/workspace/|/private/')
        hero=(HUB/'index.html').read_text()
        self.assertIn('https://tonyxtyan.github.io/PhysicsKits/',hero)
        self.assertIn('/PhysicsKits/',(ROOT/'index.html').read_text())
        for url in re.findall(r'(?:src|href)="(\./[^"]+)"',hero):
            self.assertTrue((HUB/url[2:]).is_file(),url)
        for font in re.findall(r'url\((/QMKit/[^)]+)\)',(UI/'fonts.css').read_text()):
            self.assertIn(font,self.release['kits']['QMKit']['nativeFiles'])
        self.assertIn('https://tonyxtyan.github.io/PhysicsKits/',(ROOT/'sitemap.xml').read_text())
    def test_case_insensitive_checkout(self):
        relevant=[p.name for p in ROOT.iterdir() if p.name.casefold() in {"physicskits","physicskit","physickit"}]
        self.assertEqual(set(relevant),{"PhysicsKits","PhysicsKit","PhysicKit"})
        normal=[unicodedata.normalize("NFD", p).casefold() for p in relevant]
        self.assertEqual(len(normal),len(set(normal)))
    def test_real_alias_script(self):
        # Execute the actual redirect code, not a duplicate of its regex.
        f=(ROOT/'404.html').read_text()
        script=re.search(r'<script>(.*?)</script>',f,re.S)[1]
        cases={'/PHYSICSKITS/':'/PhysicsKits/','/physicskit':'/PhysicsKits/',
               '/physicskits/':'/PhysicsKits/','/physickit/':'/PhysicsKits/',
               '/PhysicKit/':'/PhysicsKits/','/PhysicsKits':'/PhysicsKits/',
               '/PhysicsKits/':None,'/PhysicsKit/not-a-route':None,
               '/unknown/':None,'/pencilmaps/privacy/':'/PencilMaps/privacy/',
               '/helab/manual/':'/HeLabCore/manual/'}
        js='const vm=require("node:vm"),assert=require("node:assert/strict");\n'
        js+=f'const source={json.dumps(script)}, cases={json.dumps(cases)};\n'
        js+='''for(const [path,target] of Object.entries(cases)){let got=null;vm.runInNewContext(source,{location:{pathname:path,search:"?theme=light",hash:"#featured-labs",replace:x=>got=x}});assert.equal(got,target?target+"?theme=light#featured-labs":null,path)}
'''
        for alias in ALIASES:
            source=re.search(r'<script>(.*?)</script>',(ROOT/alias/'index.html').read_text(),re.S)[1]
            js+=f'{{let got=null;vm.runInNewContext({json.dumps(source)},{{location:{{search:"?x=1",hash:"#new-labs",replace:x=>got=x}}}});assert.equal(got,"/PhysicsKits/?x=1#new-labs")}}\n'
        subprocess.run(['node','-e',js],check=True)

if __name__=='__main__':
    unittest.main()
