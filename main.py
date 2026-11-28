import base64, os
src = os.path.join(os.path.dirname(__file__), 'entry.png.b64')
os.makedirs('/output', exist_ok=True)
with open(src, 'r', encoding='ascii') as f:
    data = base64.b64decode(f.read())
with open('/output/entry.png', 'wb') as out:
    out.write(data)
