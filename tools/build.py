#!/usr/bin/env python3
"""Build chat-export-viewer.html (one self-contained file) and its identical copy index.html from src/.
Usage:  npm install   (fetches fflate once)   then   python3 tools/build.py
"""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'src'
VERSION = '1.1.0'

def rd(p):
    return p.read_text(encoding='utf-8')

fflate = rd(ROOT / 'node_modules/fflate/umd/index.js').replace('</script', '<\\/script')
lic = '/* fflate 0.8.2 (c) 2023 Arjun Barrett, MIT License - https://github.com/101arrowz/fflate */'
csp = ("default-src 'none'; script-src 'unsafe-inline' blob:; worker-src 'self' blob:; manifest-src 'self'; style-src 'unsafe-inline'; "
       "img-src 'self' blob: data:; media-src blob:; object-src blob:; frame-src blob:; connect-src blob: data:; "
       "font-src data:; form-action 'none'; base-uri 'none'")
html = f'''<!doctype html>
<!-- Chat Export Viewer v{VERSION} - view exported WhatsApp chats locally in your browser. MIT License (c) 2026 Rithik Krisna M. Includes fflate (MIT). -->
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{csp}">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#202c33">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" sizes="192x192" href="icons/icon-192.png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="color-scheme" content="dark light">
<title>Chat Export Viewer – view WhatsApp chat exports offline</title>
<meta name="description" content="Chat Export Viewer: view exported WhatsApp group chats (.zip / .txt with media) locally in your browser. Search, filters, stats. Nothing is uploaded.">
<meta name="application-name" content="Chat Export Viewer">
<meta name="apple-mobile-web-app-title" content="Chat Export Viewer">
<style>
{rd(SRC / 'style.css')}
</style>
</head>
<body>
{rd(SRC / 'body.html')}
<script>{lic}
{fflate}</script>
<script id="cev-formats">
{rd(SRC / 'parser.js')}
{rd(SRC / 'formats.js')}
</script>
<script>
{rd(SRC / 'zip.js')}
</script>
<script>
{rd(SRC / 'app.js')}
</script>
<script>
{rd(SRC / 'pwa.js')}
</script>
</body>
</html>
'''
# sw.js carries the same version in its cache name, so every release refreshes installed copies.
assert f"var VERSION = '{VERSION}';" in rd(ROOT / 'sw.js'), 'sw.js VERSION must match build.py VERSION'
# index.html (served by GitHub Pages) is a byte-identical copy of the downloadable single file.
for name in ('chat-export-viewer.html', 'index.html'):
    out = ROOT / name
    out.write_text(html, encoding='utf-8')
    print(f'wrote {out} ({len(html.encode()):,} bytes)')
