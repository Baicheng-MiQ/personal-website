import bpy,sys,math,time
from mathutils import Vector
a=dict(x.split('=') for x in sys.argv[1:])
night=a.get('t')=='night'; tv=a.get('tv','1')=='1'; port=a.get('p','0')=='1'; pct=int(a.get('pct','30')); spp=int(a.get('spp','32')); out=a['out']
bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; D=bpy.data
S.render.engine='CYCLES'; C=S.cycles; C.device='CPU'; C.samples=spp; C.use_denoising=True; C.use_adaptive_sampling=True; C.adaptive_threshold=.03
C.max_bounces=12; C.volume_bounces=9; C.transparent_max_bounces=6
for k,v in(('volume_step_rate',1.0),('volume_max_steps',512),('volume_biased',a.get('bi','0')=='1')):
    try:setattr(C,k,v)
    except Exception as e:print(k,e)
S.render.resolution_x,S.render.resolution_y=(1200,2100) if port else (2400,1500); S.render.resolution_percentage=pct
S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Punchy'; S.view_settings.exposure=float(a.get('ev','0'))
def mat(n,f):
    m=D.materials.new(n); m.use_nodes=True; t=m.node_tree; t.nodes.clear(); o=t.nodes.new('ShaderNodeOutputMaterial'); f(t,o); return m
def N(t,k,inp={},**p):
    n=t.nodes.new(k)
    for x,y in p.items():setattr(n,x,y)
    for x,y in inp.items():
        if hasattr(y,'node'):t.links.new(y,n.inputs[x])
        else:n.inputs[x].default_value=y
    return n
def M(t,op,x,y=0.0,z=None):
    n=N(t,'ShaderNodeMath',{0:x,1:y},operation=op)
    if z is not None:n.inputs[2].default_value=z
    return n.outputs[0]
def plastic(col,r=.4,coat=0):
    def f(t,o):
        b=N(t,'ShaderNodeBsdfPrincipled',{'Base Color':(*col,1),'Roughness':r,'Coat Weight':coat}); t.links.new(b.outputs[0],o.inputs[0])
    return mat('p',f)
def box(n,c,s,m,bev=.02,seg=6):
    bpy.ops.mesh.primitive_cube_add(location=c); o=bpy.context.object; o.name=n; o.scale=[x/2 for x in s]; bpy.ops.object.transform_apply(scale=True)
    if bev:
        b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=seg; b.limit_method='ANGLE'
        for p in o.data.polygons:p.use_smooth=True
        w=o.modifiers.new('w','WEIGHTED_NORMAL')
    o.data.materials.append(m); return o
# camera: dead level and square-on, so the screen stays a true rectangle
cam=D.cameras.new('c'); co=D.objects.new('c',cam); S.collection.objects.link(co); S.camera=co
cam.sensor_fit='VERTICAL' if port else 'HORIZONTAL'; cam.lens=34 if port else 32; cam.sensor_width=36; cam.sensor_height=36; cam.clip_end=5000
co.location=(0,0,1.75); co.rotation_euler=(math.pi/2,0,0); cam.shift_y=.02 if port else .035
# floor
def fl(t,o):
    g=N(t,'ShaderNodeNewGeometry'); sep=N(t,'ShaderNodeSeparateXYZ',{0:g.outputs['Position']}); T=1.5
    x=M(t,'DIVIDE',M(t,'ADD',sep.outputs[0],.75),T); y=M(t,'DIVIDE',sep.outputs[1],T)
    ch=M(t,'MODULO',M(t,'ADD',M(t,'FLOOR',x),M(t,'FLOOR',y)),2.0); ch=M(t,'ABSOLUTE',ch)
    e=lambda v:M(t,'ABSOLUTE',M(t,'SUBTRACT',M(t,'FRACT',v),.5))
    gr=M(t,'GREATER_THAN',M(t,'MAXIMUM',e(x),e(y)),.4955)
    v=N(t,'ShaderNodeTexWhiteNoise',{0:N(t,'ShaderNodeCombineXYZ',{0:M(t,'FLOOR',x),1:M(t,'FLOOR',y)}).outputs[0]},noise_dimensions='3D').outputs[0]
    c1=N(t,'ShaderNodeMix',{0:ch,6:(.78,.83,.86,1),7:(.075,.24,.45,1)},data_type='RGBA').outputs[2]
    c2=N(t,'ShaderNodeMix',{0:M(t,'MULTIPLY',v,.16),6:c1,7:(.35,.5,.62,1)},data_type='RGBA').outputs[2]
    c3=N(t,'ShaderNodeMix',{0:gr,6:c2,7:(.5,.58,.63,1)},data_type='RGBA').outputs[2]
    r=N(t,'ShaderNodeMapRange',{0:N(t,'ShaderNodeTexNoise',{'Scale':.6,'Detail':4,'Vector':g.outputs['Position']}).outputs[0],3:.06,4:.2}).outputs[0]
    b=N(t,'ShaderNodeBsdfPrincipled',{'Base Color':c3,'Roughness':r,'IOR':1.5}); t.links.new(b.outputs[0],o.inputs[0])
bpy.ops.mesh.primitive_plane_add(size=2400); bpy.context.object.data.materials.append(mat('floor',fl))
# clouds: one bank of real volume, standing on the floor beyond the tiles
def cl(t,o):
    g=N(t,'ShaderNodeNewGeometry'); p=g.outputs['Position']; sep=N(t,'ShaderNodeSeparateXYZ',{0:p}); z=sep.outputs[2]
    big=N(t,'ShaderNodeTexNoise',{'Scale':.013,'Detail':2,'Roughness':.5,'Vector':p}).outputs[0]
    n=N(t,'ShaderNodeTexNoise',{'Scale':.06,'Detail':8,'Roughness':.55,'Distortion':.1,'Vector':p}).outputs[0]
    top=M(t,'ADD',M(t,'MULTIPLY',M(t,'SUBTRACT',big,.42),105.0),6.0)
    h=M(t,'DIVIDE',M(t,'SUBTRACT',top,z),10.0)
    d=M(t,'ADD',h,M(t,'MULTIPLY',M(t,'SUBTRACT',n,.50),7.0))
    d=N(t,'ShaderNodeClamp',{0:M(t,'MULTIPLY',d,1.2)}).outputs[0]
    near=N(t,'ShaderNodeMapRange',{0:sep.outputs[1],1:150.0,2:175.0}).outputs[0]
    v=N(t,'ShaderNodeVolumePrincipled',{'Color':(.97,.98,1,1),'Density':M(t,'MULTIPLY',M(t,'MULTIPLY',d,near),.5),'Anisotropy':.35}); t.links.new(v.outputs[0],o.inputs['Volume'])
bpy.ops.mesh.primitive_cube_add(location=(0,270,27)); c=bpy.context.object; c.scale=(420,125,27.05); c.data.materials.append(mat('cloud',cl))
# sky
W=D.worlds.new('w'); S.world=W; W.use_nodes=True; t=W.node_tree; t.nodes.clear()
z=N(t,'ShaderNodeSeparateXYZ',{0:N(t,'ShaderNodeTexCoord').outputs['Generated']}).outputs[2]
r=N(t,'ShaderNodeValToRGB',{0:z}); cr=r.color_ramp
stops=[(0,(.30,.34,.52)),(.12,(.055,.085,.22)),(.45,(.008,.016,.06)),(1,(.003,.006,.026))] if night else [(0,(.88,.90,.90)),(.10,(.45,.70,.90)),(.34,(.10,.36,.74)),(1,(.02,.12,.42))]
cr.elements[0].position=0; cr.elements[0].color=(*stops[0][1],1); cr.elements[1].position=1; cr.elements[1].color=(*stops[-1][1],1)
for q,k in stops[1:-1]:
    e=cr.elements.new(q); e.color=(*k,1)
bg=N(t,'ShaderNodeBackground',{0:r.outputs[0],1:.5 if night else 1.0}); wo=t.nodes.new('ShaderNodeOutputWorld'); t.links.new(bg.outputs[0],wo.inputs[0])
sun=D.lights.new('s','SUN'); so=D.objects.new('s',sun); S.collection.objects.link(so); sun.angle=.02
sun.energy=.55 if night else 6.0; sun.color=(.6,.7,1) if night else (1,.93,.82); so.rotation_euler=(math.radians(58),0,math.radians(-52))
# the screen
if tv:
    w=1.72; h=w*.75; cx=0 if port else .80; cz=2.537 if port else 2.0; y=4.05 if port else 4.1
    cream=plastic((.82,.78,.70),.42); dark=plastic((.018,.019,.022),.38); metal=mat('m',lambda t,o:t.links.new(N(t,'ShaderNodeBsdfPrincipled',{'Base Color':(.62,.61,.58,1),'Metallic':1,'Roughness':.28}).outputs[0],o.inputs[0]))
    bz=.045; ch=.10; box('case',(cx,y+.05,cz-(ch-bz)/2),(w+2*bz,.1,h+bz+ch),dark,.022,8)
    top=cz+h/2+bz; ceil=top+.13
    for s in(-1,1): 
        bpy.ops.mesh.primitive_cylinder_add(radius=.011,depth=6,location=(cx+s*w*.32,y+.05,top+2.99),vertices=48); o=bpy.context.object; o.data.materials.append(metal); [setattr(p,'use_smooth',True) for p in o.data.polygons if len(p.vertices)==4]
    led=mat('led',lambda t,o:t.links.new(N(t,'ShaderNodeEmission',{0:(.1,1,.35,1),1:3}).outputs[0],o.inputs[0])); box('led',(cx+w*.47,y-.002,cz-h/2-ch*.55),(.011,.006,.011),led,0)
    def sc(t,o):
        im=N(t,'ShaderNodeTexImage'); im.image=D.images.load('/home/claude/render/host.png') if not night else None
        col=im.outputs[0] if not night else N(t,'ShaderNodeRGB').outputs[0]
        if night: col.node.outputs[0].default_value=(.62,.70,.9,1)
        t.links.new(N(t,'ShaderNodeEmission',{0:col,1:3.0 if night else 1.0}).outputs[0],o.inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1,location=(cx,y-.004,cz),rotation=(math.pi/2,0,0)); s=bpy.context.object; s.scale=(w,h,1); s.data.materials.append(mat('scr',sc))
    bpy.context.view_layer.update()
    from bpy_extras.object_utils import world_to_camera_view as wc
    p=[wc(S,co,Vector((cx+i*w/2,y-.004,cz+j*h/2))) for i,j in((-1,1),(1,-1))]; print('RECT',[round(v,5) for v in(p[0].x,1-p[0].y,p[1].x,1-p[1].y)])

if tv:
    for o in D.objects:
        if o.type=='MESH' and (o.name.startswith(('case','Cylinder','Plane.'))): o.visible_shadow=False
if 'bx' in a:
    S.render.use_border=True; S.render.use_crop_to_border=False; S.render.film_transparent=False
    S.render.border_min_x=.72; S.render.border_max_x=1; S.render.border_min_y=0; S.render.border_max_y=.16
S.render.image_settings.file_format='PNG'; S.render.filepath=out; T0=time.time(); bpy.ops.render.render(write_still=True); print('TIME',round(time.time()-T0,1))
