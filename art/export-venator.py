"""blender -b art/venator.blend -P art/export-venator.py"""
import bpy,json
from pathlib import Path
points,faces,engines=[],[],[]
materials=list(bpy.data.materials)
for obj in bpy.context.scene.objects:
    if obj.type!='MESH': continue
    mat=materials.index(obj.active_material)
    if max(obj.dimensions)<.42 and mat not in (0,1,4,7,12): continue
    mesh=obj.data
    if mat==0:
        ring=[obj.matrix_world@v.co for v in mesh.vertices[24:]]
        engines.append([round(sum(v[j] for v in ring)/24,3) for j in range(3)]+[round(obj.dimensions.x/2,3)])
        continue
    # Octagonal thrusters instead of the original 24-sided rings.
    start=len(points)
    ring=len(mesh.vertices)==48
    for v in mesh.vertices:
        if ring and v.index%3: continue
        points.append([round(n,3) for n in obj.matrix_world@v.co])
    if ring:
        for i in range(8):
            a,b=start+i,start+(i+1)%8
            faces.extend([[a,b,b+8,mat],[a,b+8,a+8,mat]])
    else:
        mesh.calc_loop_triangles()
        faces.extend([[start+i for i in tri.vertices]+[mat] for tri in mesh.loop_triangles])
        continue
    for poly in mesh.polygons:
        f=[start+(v//3 if ring else v) for v in poly.vertices if not ring or v%3==0]
        if len(f)<3:continue
        for i in range(1,len(f)-1):faces.append([f[0],f[i],f[i+1],mat])
Path('dist/venator.json').write_text(json.dumps([points,faces,engines],separators=(',',':')))
