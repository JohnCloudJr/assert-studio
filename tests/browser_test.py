"""Local functional browser qualification; not an accessibility/security audit."""
from pathlib import Path
import hashlib, os, mimetypes, base64, re
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
# This fixture embeds only local static assets. It does not navigate to a host.
# Browser navigation is unavailable in the authoring environment, so Web Crypto
# is supplied by a test-only SHA-256 bridge if the document is insecure.
html=(ROOT/'docs/index.html').read_text()
html=re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]*>', '', html)
html=html.replace('<link rel="stylesheet" href="assets/studio.css">','<style>'+ (ROOT/'docs/assets/studio.css').read_text()+'</style>')
html=html.replace('<script defer src="assets/studio.js"></script>','')
for asset in (ROOT/'docs/assets').glob('*.webp'):
    html=html.replace('src="assets/'+asset.name+'"','src="data:image/webp;base64,'+base64.b64encode(asset.read_bytes()).decode()+'"')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=['--no-sandbox'])
    ctx=b.new_context(viewport={'width':1440,'height':1050},accept_downloads=True)
    page=ctx.new_page(); errs=[]; unexpected=[]
    page.on('pageerror',lambda e:errs.append(str(e)))
    def route(r):
        unexpected.append(r.request.url);r.abort()
    ctx.route('**/*',route)
    page.set_content(html,wait_until='load')
    if not page.evaluate('!!globalThis.crypto?.subtle'):
        page.expose_function('_fixtureSHA256',lambda values:list(hashlib.sha256(bytes(values)).digest()))
        page.evaluate("Object.defineProperty(globalThis.crypto,'subtle',{value:{digest:async (alg,bytes)=>{if(alg!=='SHA-256')throw Error('bad algorithm');return new Uint8Array(await _fixtureSHA256(Array.from(new Uint8Array(bytes instanceof ArrayBuffer?bytes:bytes.buffer,bytes.byteOffset||0,bytes.byteLength)))).buffer;}}})")
        print('HASH_ENGINE: TEST-ONLY SHA256 BRIDGE (native secure context not tested)')
    page.evaluate((ROOT/'docs/assets/studio.js').read_text());assert page.locator('.tool').count()==3
    assert page.locator('img').evaluate_all('(a)=>a.every(i=>i.complete&&i.naturalWidth>0)')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    if os.environ.get('PREVIEW'):page.screenshot(path=os.environ['PREVIEW'],full_page=True)
    print('DESKTOP_LAYOUT_AND_LOGOS: PASS')
    page.locator('#sample').click();page.locator('#state').filter(has_text='Inspected').wait_for();assert 'Synthetic' in page.locator('#summary').inner_text()
    assert not page.locator('#export').is_disabled();print('SYNTHETIC_EXAMPLE: PASS')
    raw=b'{"example":false,"description":"<img src=x onerror=alert(1)>"}\n';sha=hashlib.sha256(raw).hexdigest()
    page.locator('#file').set_input_files({'name':'private-name.json','mimeType':'application/json','buffer':raw});page.locator('#pin').fill(sha);page.locator('#check').click();page.locator('#state').filter(has_text='Digest matches').wait_for();assert sha in page.locator('#summary').inner_text();assert page.locator('#preview').locator('img').count()==0
    with page.expect_download() as d:page.locator('#export').click()
    report=Path(d.value.path()).read_text();assert sha in report and 'private-name' not in report and '<img' not in report and 'not native verification' in report
    print('DIGEST_MATCH_SAFE_PREVIEW_AND_EXPORT: PASS')
    page.locator('#pin').fill('0'*64);assert page.locator('#export').is_disabled();page.locator('#check').click();page.locator('#state').filter(has_text='Digest mismatch').wait_for();print('DIGEST_MISMATCH_AND_STALE_EXPORT: PASS')
    page.locator('#pin').fill('INVALID');page.locator('#check').click();page.locator('#state').filter(has_text='64 lowercase').wait_for();assert page.locator('#export').is_disabled();print('INVALID_PIN: PASS')
    page.locator('#pin').fill('');page.locator('#file').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'not json'});page.locator('#check').click();page.locator('#state').filter(has_text='Invalid JSON').wait_for();assert page.locator('#export').is_disabled();print('MALFORMED_JSON: PASS')
    page.locator('#file').set_input_files({'name':'big.json','mimeType':'application/json','buffer':b' '* (2*1024*1024+1)});page.locator('#check').click();page.locator('#state').filter(has_text='2 MiB').wait_for();assert page.locator('#export').is_disabled();print('OVERSIZED_FILE: PASS')
    page.locator('#clear').click();assert page.locator('#export').is_disabled() and page.locator('#check').is_disabled();print('CLEAR: PASS')
    page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');
    if os.environ.get('MOBILE_PREVIEW'):page.screenshot(path=os.environ['MOBILE_PREVIEW'],full_page=True)
    print('MOBILE_LAYOUT: PASS');assert not errs and not unexpected,(errs,unexpected);print('NO_PAGE_ERRORS_OR_EXTERNAL_REQUESTS: PASS');b.close()

