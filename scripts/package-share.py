"""Package the current local source without credentials or request databases."""
from pathlib import Path
import hashlib
import json
import zipfile

root = Path(__file__).resolve().parent.parent
destination = root / 'outputs' / 'Food-Solutions-Landing-actualizada-20261109.zip'
folders = {'app', 'build', 'components', 'db', 'drizzle', 'examples', 'hooks', 'lib', 'public', 'scripts', 'tests', 'vendor', 'worker'}
excluded = {'node_modules', '__pycache__', '.git', '.wrangler', 'outputs'}
manifest = []
with zipfile.ZipFile(destination, 'w', zipfile.ZIP_DEFLATED) as archive:
    for source in sorted(root.rglob('*')):
        rel = source.relative_to(root)
        if len(rel.parts) > 1 and rel.parts[0] not in folders:
            continue
        if any(p in excluded for p in rel.parts) or not source.is_file() or source.is_symlink():
            continue
        if source.name.startswith(('.env', '.dev.vars')) or source.suffix in {'.log', '.tsbuildinfo', '.pem', '.key', '.sqlite', '.db', '.zip', '.pyc'}:
            continue
        data = source.read_bytes()
        archive.writestr('Food-Solutions/' + rel.as_posix(), data)
        manifest.append({'path': rel.as_posix(), 'sha256': hashlib.sha256(data).hexdigest()})
    archive.writestr('Food-Solutions/.openai/hosting.json', json.dumps({'project_id':None,'d1':'DB','r2':None},indent=2))
    archive.writestr('Food-Solutions/LEEME_PRIMERO.txt', '''FOOD SOLUTIONS - VERSION LOCAL ACTUALIZADA 09/11/2026

Incluye landing, escena 3D, formulario, backend local, administracion,
catalogo, contenidos, seguimiento y reportes CSV / impresion a PDF.

1. Extraer todo el ZIP en una carpeta nueva.
2. Abrir Food-Solutions.code-workspace con Visual Studio Code.
3. Instalar Node.js 22.13 o posterior si no esta instalado.
4. En la terminal del proyecto ejecutar, en este orden:
   npm install --legacy-peer-deps
   node scripts/setup-local.mjs
   npm run build
   npm run db:local
   npm run dev
5. Abrir http://localhost:5173/ y mantener la terminal abierta.
6. Administracion: http://localhost:5173/admin
   La contrasena generada esta en LOCAL_ADMIN_PASSWORD dentro de .dev.vars.

La base se crea vacia. No se incluyen solicitudes, sesiones ni contrasenas
del equipo original. Tampoco node_modules: se instala con el comando indicado.
Este paquete es local y no esta vinculado a una publicacion alojada.
La orientacion es preliminar y requiere evaluacion del equipo tecnico.
Los reportes reflejan los registros que se creen en esta instalacion.
''')
    archive.writestr('Food-Solutions/MANIFEST-SOURCE.json', json.dumps(manifest,indent=2))
with zipfile.ZipFile(destination) as archive:
    assert archive.testzip() is None
    for item in manifest:
        assert hashlib.sha256(archive.read('Food-Solutions/' + item['path'])).hexdigest() == item['sha256']
    for required in ['app/api/reports/route.ts','components/admin/reports-panel.tsx','scripts/migrate-local.mjs','package-lock.json']:
        assert 'Food-Solutions/' + required in archive.namelist()
print(json.dumps({'path':str(destination),'files':len(manifest)+3,'bytes':destination.stat().st_size,'verified':True}))
