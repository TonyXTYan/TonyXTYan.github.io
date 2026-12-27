"""Deterministic, public-only Markdown projection pilot. Native builders untouched."""
from __future__ import annotations
import argparse, fnmatch, hashlib, html as esc, json, os, pathlib, posixpath, re, shutil, subprocess, sys, tempfile
from collections import Counter
from urllib.parse import quote, unquote, urlsplit, urljoin
from lxml import html, __version__ as lxml_version

HERE=pathlib.Path(__file__).resolve().parent
PROFILE=HERE/'profiles.json'
VERSION='kitdocs-pilot/1'
PUBLIC_ALLOWED={'SRKit':'TonyXTYan/SRKit','GRKit':'TonyXTYan/GRKit'}
ENV={**os.environ,'GIT_NO_LAZY_FETCH':'1','GIT_TERMINAL_PROMPT':'0','LC_ALL':'C.UTF-8','PYTHONHASHSEED':'0'}
SETTINGS=dict(schema_version=1,renderer=VERSION,proof_policy='No inferred graph joins; exact paths, anchors and revision only. Formal references are not proofs of executable code.')
class BuildError(RuntimeError):pass
def require(cond,msg):
 if not cond: raise BuildError(msg)
def digest(data:bytes)->str:return hashlib.sha256(data).hexdigest()
def dump(path,data):
 path.parent.mkdir(parents=True,exist_ok=True)
 path.write_text(json.dumps(data,ensure_ascii=False,sort_keys=True,indent=2)+'\n',encoding='utf-8')
def run(args,**kw):
 p=subprocess.run(args,capture_output=True,env=ENV,**kw)
 if p.returncode:raise BuildError('Command failed: '+str(args[0])+' '+p.stderr.decode(errors='replace')[:500])
 return p.stdout
def git(root,*args):return run(['git','-C',str(root),*args])
def cleanpath(s):
 require(bool(s) and '\\' not in s and not s.startswith('/') and '\0' not in s,'Not a relative source path: '+s)
 p=posixpath.normpath(s)
 require(p!='.' and not p.startswith('../') and p!='..' and p==s,'Path must be canonical: '+s)
 return p
def safe_under(root,path):
 return root/cleanpath(path)
def source_url(repo,rev,path,kind='blob',frag=''):
 return f'https://github.com/{repo}/{kind}/{rev}/{quote(path,safe="/")}' + ('#'+quote(frag,safe='-_.') if frag else '')
def source_key(repo,rev,path,anchor=''):
 return f"{repo}@{rev}:{quote(path,safe='/-._')}"+('#'+quote(anchor,safe='-_.') if anchor else '')
def relative(from_route,to_route):
 return posixpath.relpath(to_route,posixpath.dirname(from_route) or '.')
def write(path,data):
 path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(data)

def get_profile(name,config=None):
 config=json.loads(PROFILE.read_text()) if config is None else config
 require(config.get('schema_version')==1,'Unsupported profile schema')
 p=config.get('profiles',{}).get(name)
 require(p is not None,'Unknown or unapproved kit: '+name)
 require(name in PUBLIC_ALLOWED and p.get('repository')==PUBLIC_ALLOWED[name] and p.get('visibility')=='public','Private/unknown kit denied in public pipeline')
 require(re.fullmatch('[0-9a-f]{40}',p['revision']) is not None,'Require immutable full commit SHA')
 prefix=p['published_prefix']
 require(prefix==f'/{name}/','Prefix must be kit-local, not root or another kit')
 routes=list(p['pages'].values())+[x['route'] for x in p['generated'].values()]
 for x in list(p['pages'])+routes:cleanpath(x)
 require(len(routes)==len(set(routes)),'Duplicate generated human routes')
 for r in routes:
  require(r.startswith('docs/') and r.endswith('.html'),'HTML routes must remain under docs/: '+r)
  require(not any(r==n or (n.endswith('/') and r.startswith(n)) for n in p['preserve_native']),'Reserved native route: '+r)
 return p

def normalize_math(md):
 # Preserve literal contents of all other fenced code. GitHub math fences and
 # dollar/backtick math are translated only in Markdown context.
 out=[];fence=None;math=False
 for line in md.splitlines(keepends=True):
  m=re.match(r'^\s{0,3}(`{3,}|~{3,})([^\n]*)',line)
  if m:
   token=m[1];tail=m[2].strip()
   if fence is None:
    fence=(token[0],len(token));math=tail=='math';out.append('$$\n' if math else line);continue
   if token[0]==fence[0] and len(token)>=fence[1] and not tail:
    out.append('$$\n' if math else line);fence=None;math=False;continue
  if fence is None:line=re.sub(r'\$`([^\n]+?)`\$',lambda m:'$'+m[1]+'$',line)
  out.append(line)
 return ''.join(out)

def render(md):
 p=subprocess.run(['pandoc','-f','gfm+tex_math_dollars','-t','html5','--mathml','--wrap=none','--no-highlight'],input=normalize_math(md).encode(),capture_output=True,env=ENV)
 require(p.returncode==0,'Markdown rendering failed: '+p.stderr.decode(errors='replace')[:500])
 require(not p.stderr.strip(),'Math/Markdown rendering warning: '+p.stderr.decode(errors='replace')[:500])
 return html.fragment_fromstring(p.stdout.decode(),create_parent='div')

def plain(el):return ' '.join(el.text_content().split())
def sanitize(doc):
 # This projects repository content as documents, not as page instructions.
 # Keep anchors, MathML and figures; never execute authored raw HTML.
 for el in list(doc.xpath('.//script|.//iframe|.//object|.//embed|.//style|.//form|.//base|.//link|.//meta')):
  el.drop_tree()
 for el in doc.iter():
  for k in list(el.attrib):
   if k.lower().startswith('on') or k.lower() in ('srcdoc','style'):el.attrib.pop(k)
def explicit_ids_outside_fences(md):
 in_fence=None;ids=[]
 for line in md.splitlines():
  m=re.match(r'^\s{0,3}(`{3,}|~{3,})(.*)$',line)
  if m:
   token=m[1]
   if in_fence is None:in_fence=(token[0],len(token));continue
   if token[0]==in_fence[0] and len(token)>=in_fence[1] and not m[2].strip():in_fence=None;continue
  if in_fence is None:ids.extend(re.findall(r'<[a-zA-Z][^>]*\bid=["\']([^"\']+)["\']',line))
 return ids
def source_records(root,profile):
 rev=profile['revision'];origin=git(root,'config','--get','remote.origin.url').decode().strip()
 require(re.search(r'github\.com[:/]'+re.escape(profile['repository'])+r'(?:\.git)?$',origin,re.I) is not None,'Source clone remote does not match profile')
 require(git(root,'rev-parse',rev+'^{commit}').decode().strip()==rev,'Pinned source commit missing')
 tree=git(root,'ls-tree','-r','-z','--full-tree',rev).decode().split('\0')
 meta={}
 for item in tree:
  if not item:continue
  left,path=item.split('\t',1);mode,typ,sha=left.split()
  meta[path]=(mode,typ,sha)
 def read(path):
  cleanpath(path);require(path in meta and meta[path][1]=='blob' and meta[path][0] in ('100644','100755'),'Missing/nonregular pinned source file: '+path)
  return git(root,'cat-file','blob',meta[path][2])
 return meta,read

def _build(name,root,out,config=None,mount_prefix=None,preview_native_links=False):
 p=get_profile(name,config);root=root.resolve();out=out.resolve();repo=p['repository'];rev=p['revision'];native_prefix=p['published_prefix'];prefix=mount_prefix or native_prefix
 require(re.fullmatch(r'/(?:[A-Za-z0-9_-]+/)*'+re.escape(name)+r'/',prefix) is not None,'Unsafe preview mount prefix')
 require(not out.is_relative_to(root),'Output must not touch source clone')
 require(not out.exists() or (out.is_dir() and not any(out.iterdir())),'Output must be empty; build into a fresh staging directory')
 out.mkdir(parents=True,exist_ok=True)
 meta,read=source_records(root,p)
 pages=[];files={};dependencies={};source_routes={}
 def copy_raw(path,data=None,generated=False):
  if data is None:data=read(path)
  rel='docs/source/'+path;write(safe_under(out,rel),data)
  record=dict(path=path,route=rel,sha256=digest(data),generated=generated)
  if not generated:record['git_blob']=meta[path][2]
  files[rel]=record;return rel
 def register(path,route,data,generated=None):
  try:md=data.decode('utf-8')
  except UnicodeDecodeError:raise BuildError('Canonical Markdown is not UTF-8: '+path)
  doc=render(md);sanitize(doc)
  ids=doc.xpath('.//*[@id]/@id')
  # Pandoc auto-generated headings may shadow an explicit legacy ID; never drop
  # the explicit anchor. Rename only generated duplicate headings deterministically.
  for dup,n in Counter(ids).items():
   if n<=1:continue
   elements=doc.xpath('.//*[@id=$id]',id=dup)
   explicit=[x for x in elements if x.tag not in ('h1','h2','h3','h4','h5','h6')]
   require(len(explicit)==1,'Duplicate anchor '+dup+' in '+path)
   have=set(ids)
   for el in elements:
    if el is explicit[0]:continue
    i=2;new=dup+'-'+str(i)
    while new in have:i+=1;new=dup+'-'+str(i)
    el.set('id',new);have.add(new)
  anchors=set(doc.xpath('.//*[@id]/@id')); require(len(anchors)==len(doc.xpath('.//*[@id]/@id')),'Duplicate IDs remain')
  explicit=explicit_ids_outside_fences(md)
  require(len(explicit)==len(set(explicit)) and set(explicit)<=anchors,'Explicit anchor disappeared or duplicated in '+path)
  titles=doc.xpath('.//h1');title=plain(titles[0]) if titles else path
  entry=dict(path=path,route=route,raw=copy_raw(path,data,generated is not None),data=data,doc=doc,anchors=anchors,explicit=explicit,title=title,generated=generated)
  source_routes[path]=entry;pages.append(entry)
 for path,route in p['pages'].items():register(path,route,read(path))
 for key,g in sorted(p['generated'].items()):
  # Generate from exact pinned inputs in a temporary isolated copy; no writes
  # to the checkout and no use of dirty working-tree data.
  sources=sorted(k for k in meta if fnmatch.fnmatch(k,g['source_glob']))
  require(sources,'No generator input stubs')
  inputs=[g['generator'],*sources];inp=[]
  with tempfile.TemporaryDirectory(dir=out) as tmp:
   t=pathlib.Path(tmp)
   for path in inputs:
    data=read(path);write(t/path,data);inp.append(dict(path=path,sha256=digest(data),git_blob=meta[path][2]))
    copy_raw(path,data)
   data=run([sys.executable,'-I',str(t/g['generator'])])
  register('generated/'+key+'.md',g['route'],data,dict(kind='native-generator',generator=g['generator'],inputs=inp))
 by_route={e['route']:e for e in pages}
 def source_exists(path):
  if path in meta:return 'blob' if meta[path][1]=='blob' else 'tree'
  if any(k.startswith(path.rstrip('/')+'/') for k in meta):return 'tree'
  return None
 figure_ext={'.svg','.png','.jpg','.jpeg','.gif','.webp','.csv'}
 def local_ref(e,href,is_img=False):
  u=urlsplit(href);frag=unquote(u.fragment)
  if u.scheme or u.netloc:
   require(u.scheme in ('http','https','mailto'),'Unapproved link scheme in '+e['path']+': '+href)
   require(not is_img,'External image would make run-time network access: '+href)
   match=re.match(r'https://github\.com/([^/]+/[^/]+)/blob/([0-9a-f]{40})/(.+)$',href)
   return href,dict(kind='pinned-external-source' if match else 'external',href=href,verified='not-fetched',target_key=(source_key(match[1],match[2],unquote(urlsplit(match[3]).path),frag) if match else None))
  if not u.path:
   require(not frag or frag in e['anchors'],'Missing fragment '+href+' in '+e['path'])
   return href,dict(kind='local-anchor',href=href,target_key=source_key(repo,rev,e['path'],frag))
  require(not u.path.startswith('/') and '\\' not in u.path,'Root-relative or backslash source link rejected: '+href)
  # Generated Python docs use the native docs directory, not generated/ as base.
  source_base=posixpath.dirname(e['route'] if e['generated'] else e['path'])
  dest=posixpath.normpath(posixpath.join(source_base,unquote(u.path)))
  require(dest!='..' and not dest.startswith('../'),'Link leaves repository: '+href)
  alt=dest[:-5]+'.md' if dest.endswith('.html') else None
  hit=source_routes.get(dest) or (source_routes.get(alt) if alt else None) or by_route.get(dest)
  if hit:
   require(not frag or frag in hit['anchors'],'Missing selected anchor '+href+' from '+e['path'])
   route=hit['route'];rew=relative(e['route'],route)+('?' + u.query if u.query else '')+('#'+quote(frag,safe='-_.') if frag else '')
   return rew,dict(kind='human-document',href=href,target_key=source_key(repo,rev,hit['path'],frag))
  if dest in p['native_link_targets']:
   require(not is_img,'Native image cannot be delegated: '+href)
   # Keep native route for overlay, even if not built in this package.
   public_url='https://tonyxtyan.github.io'+native_prefix+dest
   rew=(public_url if preview_native_links else relative(e['route'],dest))+('#'+quote(frag,safe='-_.') if frag else '')
   dependencies[dest]=dict(route=dest,kind='native-builder',status='delegated-not-generated',public_url=public_url,preview_link='external-live' if preview_native_links else 'native-relative')
   return rew,dict(kind='native-delegated',href=href,target_route=dest)
  k=source_exists(dest)
  if is_img or (k=='blob' and pathlib.PurePosixPath(dest).suffix.lower() in figure_ext and dest.startswith('docs/')):
   require(k=='blob' and pathlib.PurePosixPath(dest).suffix.lower() in figure_ext,'Unsupported or missing figure '+href)
   data=read(dest);rel=dest if dest.startswith('docs/') else 'docs/source/'+dest
   require(rel not in by_route and not any(rel==n or (n.endswith('/') and rel.startswith(n)) for n in p['preserve_native']),'Figure collides with route')
   write(safe_under(out,rel),data);files[rel]=dict(path=dest,route=rel,sha256=digest(data),git_blob=meta[dest][2],generated=False)
   return relative(e['route'],rel)+('#'+quote(frag,safe='-_.') if frag else ''),dict(kind='local-asset',href=href,target_key=source_key(repo,rev,dest,frag))
  require(k is not None,'Missing relative source path '+href+' from '+e['path']+' (resolved '+dest+')')
  require(not is_img,'Unexpected image source')
  return source_url(repo,rev,dest,k,frag),dict(kind='pinned-source',href=href,target_key=source_key(repo,rev,dest,frag))
 entries=[]
 def shell(e,body):
  nav=' '.join('<a href="'+esc.escape(relative(e['route'],x['route']),quote=True)+'">'+esc.escape(x['title'])+'</a>' for x in pages if x['route'] in ('docs/index.html','docs/labs.html','docs/conventions.html','docs/measured.html','docs/python.html','docs/evidence/lean.html'))
  doclink=source_url(repo,rev,e['generated']['generator'] if e['generated'] else e['path'])
  return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc.escape(e['title'])+' · '+name+'</title><link rel="stylesheet" href="'+relative(e['route'],'docs/pipeline.css')+'"></head><body data-kit="'+name+'" data-source-sha="'+digest(e['data'])+'"><nav aria-label="Documentation">'+nav+'</nav><main><article>'+body+'</article><footer><a href="'+relative(e['route'],e['raw'])+'">Markdown source</a> · <a href="'+doclink+'">Pinned source</a> · <code>'+rev+'</code></footer></main></body></html>\n'
 for e in pages:
  doc=e['doc'];links=[]
  for el in doc.xpath('.//a[@href]|.//img[@src]'):
   a='src' if el.tag=='img' else 'href';value=el.get(a);rew,record=local_ref(e,value,el.tag=='img');el.set(a,rew);record['rendered']=rew;links.append(record)
   if record['kind']=='native-delegated' and preview_native_links:el.set('title','Native generated reference; live version may differ from this pinned source')
  for table in list(doc.xpath('.//table')):
   wrap=html.Element('div',{'class':'table-scroll','role':'region','aria-label':'Scrollable table','tabindex':'0'});table.getparent().replace(table,wrap);wrap.append(table)
  for m in doc.xpath('.//*[local-name()="math"]'):
   if m.get('display')=='block':m.getparent().set('class','equation')
  sections=[]
  for el in doc.xpath('.//h1|.//h2|.//h3|.//h4|.//h5|.//h6'):
   a=el.get('id');require(bool(a),'Missing heading identifier in '+e['path'])
   sections.append(dict(key=source_key(repo,rev,e['path'],a),anchor=a,heading=plain(el),level=int(el.tag[1]),route=prefix+e['route']+'#'+quote(a,safe='-_.'),source_path=e['path'],source_sha256=digest(e['data'])))
  entry=dict(key=source_key(repo,rev,e['path']),source_path=e['path'],source_sha256=digest(e['data']),source_blob=(meta[e['path']][2] if not e['generated'] else None),source_route=prefix+e['raw'],human_route=prefix+e['route'],title=e['title'],generated=e['generated'],anchors=sorted(e['anchors']),explicit_anchors=e['explicit'],sections=sections,links=links)
  body=(doc.text or '')+''.join(html.tostring(x,encoding='unicode',method='html') for x in doc)
  artifact=shell(e,body).encode();write(safe_under(out,e['route']),artifact);entry['html_sha256']=digest(artifact);entries.append(entry)
 write(out/'docs/pipeline.css',(HERE/'pipeline.css').read_bytes())
 dump(out/'docs/agent-index.json',dict(**SETTINGS,kit=name,repository=repo,revision=rev,branch_context=p['branch_context'],visibility='public',prefix=prefix,native_prefix=native_prefix,preview_native_links=preview_native_links,pages=entries,files=[files[k] for k in sorted(files)],native_dependencies=[dependencies[k] for k in sorted(dependencies)],stylesheet_sha256=digest((HERE/'pipeline.css').read_bytes()),render_tools=dict(lxml=lxml_version,pandoc=run(['pandoc','--version']).decode().splitlines()[0],python='.'.join(map(str,sys.version_info[:3])))))
 print(f'{name}: {len(pages)} pages; {sum(len(x["sections"]) for x in entries)} headings; {sum(len(x["links"]) for x in entries)} links; {len(dependencies)} delegated native routes')
 return out

def build(name,root,out,config=None,mount_prefix=None,preview_native_links=False):
 # Build atomically: a refused or interrupted build cannot leave a misleading
 # complete output. Native checkout and existing nonempty output remain intact.
 root=root.resolve();out=out.resolve()
 require(not out.is_relative_to(root),'Output must not touch source clone')
 require(not out.exists() or (out.is_dir() and not any(out.iterdir())),'Output must be empty; build into a fresh staging directory')
 out.parent.mkdir(parents=True,exist_ok=True)
 with tempfile.TemporaryDirectory(prefix='.kitdocs-',dir=out.parent) as temp:
  stage=pathlib.Path(temp)/'site'
  _build(name,root,stage,config,mount_prefix,preview_native_links)
  if out.exists():
   require(out.is_dir() and not any(out.iterdir()),'Output changed while building')
   out.rmdir()
  stage.rename(out)
 return out

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--kit',required=True);ap.add_argument('--repo',type=pathlib.Path,required=True);ap.add_argument('--out',type=pathlib.Path,required=True);ap.add_argument('--mount-prefix');ap.add_argument('--preview-native-links',action='store_true')
 a=ap.parse_args()
 try:build(a.kit,a.repo,a.out,mount_prefix=a.mount_prefix,preview_native_links=a.preview_native_links)
 except BuildError as e:sys.exit('Build refused: '+str(e))
if __name__=='__main__':main()
