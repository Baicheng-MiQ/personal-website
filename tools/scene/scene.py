# Renders the homepage scene with Blender as a module (pip install bpy):
#   python scene.py t=day|night p=0|1 tv=0|1 pct=80 spp=28 ev=.55 out=/abs/day.png
# p=1 is the tall version for phones, tv=0 leaves out the computer and seats. Prints RECT, the glass position.
import bpy,os,sys,math,time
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
co.location=(0,0,.95); co.rotation_euler=(math.pi/2,0,0); cam.shift_y=-.06 if port else .035
# floor
def fl(t,o):
    g=N(t,'ShaderNodeNewGeometry'); sep=N(t,'ShaderNodeSeparateXYZ',{0:g.outputs['Position']}); T=.9
    x=M(t,'DIVIDE',M(t,'ADD',sep.outputs[0],.45),T); y=M(t,'DIVIDE',sep.outputs[1],T)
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
# the computer: a beige 1998 desktop PC, square on to the camera
if tv:
    w=1.72; h=w*.75; cx=0 if port else .86; y=4.75 if port else 4.6; cz=1.56
    beige=plastic((.71,.60,.41),.46); beige2=plastic((.60,.50,.335),.5); dk=plastic((.03,.03,.028),.5); keyc=plastic((.78,.70,.53),.5)
    def cut(o,c):
        m=o.modifiers.new('x','BOOLEAN'); m.object=c; m.operation='DIFFERENCE'; m.solver='EXACT'; c.hide_render=True
    def frus(c,front,back,d,m,r=.03,seg=6):
        import bmesh
        x0,z0=front; x1,z1=back; me=D.meshes.new('f'); 
        me.from_pydata([(-x0,-d/2,-z0),(x0,-d/2,-z0),(x0,-d/2,z0),(-x0,-d/2,z0),(-x1,d/2,-z1),(x1,d/2,-z1),(x1,d/2,z1),(-x1,d/2,z1)],[],[(0,1,2,3),(5,4,7,6),(4,0,3,7),(1,5,6,2),(3,2,6,7),(4,5,1,0)])
        o=D.objects.new('f',me); S.collection.objects.link(o); o.location=c
        if r:
            b=o.modifiers.new('b','BEVEL'); b.width=r; b.segments=seg
            for p in me.polygons:p.use_smooth=True
            o.modifiers.new('w','WEIGHTED_NORMAL')
        me.materials.append(m); return o
    fy=y-.07                                            # front of the bezel; the glass sits at y
    bw,bt,bb=.17,.16,.25; oz=cz+(bt-bb)/2; OW=w+2*bw; OH=h+bt+bb
    head=box('head',(cx,fy+.15,oz),(OW,.3,OH),beige,.045,10)
    head.modifiers.remove(head.modifiers['w']); cut(head,frus((cx,fy+.034,cz),(w/2+.045,h/2+.045),(w/2-.004,h/2-.004),.08,dk,0))
    frus((cx,fy+.3+.45,oz+.02),(OW/2-.05,OH/2-.05),(OW/2-.38,OH/2-.30),.95,beige2,.06)
    bz=oz-OH/2
    box('groove',(cx,fy-.001,bz+.155),(OW-.09,.006,.007),dk,0)
    for k in range(4): box('btn',(cx+w*.5-.62+k*.085,fy-.006,bz+.08),(.055,.03,.03),beige2,.006,3)
    box('pwr',(cx+w*.5-.10,fy-.008,bz+.08),(.105,.035,.075),beige2,.012,4)
    led=mat('led',lambda t,o:t.links.new(N(t,'ShaderNodeEmission',{0:(.15,1,.3,1),1:3}).outputs[0],o.inputs[0])); box('led',(cx+w*.5-.225,fy-.004,bz+.08),(.032,.012,.014),led,0)
    def text(tx,x,z,sz,yy,m):
        c=D.curves.new('t','FONT'); c.body=tx; c.size=sz; c.extrude=.002; o=D.objects.new('t',c); S.collection.objects.link(o); o.location=(x,yy,z); o.rotation_euler=(math.pi/2,0,0); c.materials.append(m)
    text('BAICHENG 98',cx-w/2,bz+.062,.062,fy-.003,plastic((.16,.14,.11),.5))
    # foot and case
    CH=.50; case_top=CH
    box('neck',(cx,fy+.55,(bz+case_top)/2),(.9,.6,bz-case_top+.04),beige2,.02,4)
    box('foot',(cx,fy+.52,case_top+.02),(1.25,.95,.04),beige,.015,4)
    CW=2.16; cy=fy-.02; pc=box('pc',(cx,cy+.75,CH/2+.012),(CW,1.5,CH-.024),beige,.028,8)
    f=cy-.001; L=cx-CW/2; R=cx+CW/2
    box('g1',(cx+.02,f,CH*.5),(.006,.006,CH-.09),dk,0)
    for k,zz in((0,.355),(1,.165)):
        box('bay',(cx+.55,f,zz),(.90,.012,.145),beige2,.006,3)
    box('tray',(cx+.55,f-.008,.372),(.84,.014,.055),keyc,.008,3); box('ej',(cx+.90,f-.008,.313),(.07,.02,.022),keyc,.005,2); box('l1',(cx+.20,f-.007,.313),(.022,.01,.01),led,0)
    box('slot',(cx+.55,f-.006,.185),(.62,.01,.013),dk,0); box('dip',(cx+.55,f-.006,.185),(.20,.012,.05),dk,.004,2); box('ej2',(cx+.86,f-.009,.135),(.075,.022,.026),keyc,.005,2)
    bpy.ops.mesh.primitive_cylinder_add(radius=.058,depth=.05,location=(L+.20,f-.012,.30),rotation=(math.pi/2,0,0),vertices=64); o=bpy.context.object; o.data.materials.append(keyc); bb_=o.modifiers.new('b','BEVEL'); bb_.width=.008; bb_.segments=3
    for q in o.data.polygons:q.use_smooth=len(q.vertices)==4
    box('l2',(L+.345,f-.004,.315),(.035,.01,.012),led,0); box('l3',(L+.345,f-.004,.28),(.035,.01,.012),plastic((.5,.25,.05),.4),0)
    for k in range(9): box('vent',(L+.68,f-.002,.13+k*.034),(.46,.008,.011),dk,0)
    # keyboard and mouse on the floor in front
    ky=cy-.72; kb=box('kb',(cx-.12,ky,.042),(1.62,.58,.07),beige,.022,5)
    kr=D.objects.new('e',None)
    for row in range(6):
        ry=ky+.215-row*.083-(.02 if row else 0); rz=.090
        if row==5: ks=[(.0,.10),(.11,.10),(.22,.10),(.33,.44),(.78,.10),(.89,.10),(1.0,.10)]
        else: ks=[(k*.0747,.066) for k in range(15)]
        ks=[(a_,b_) for a_,b_ in ks]+[(1.17+k*.0747,.066) for k in range(4)]
        for a_,b_ in ks:
            if row==0 and a_>1.15: continue
            box('k',(cx-.12-.755+a_+b_/2,ry,rz),(b_,.066 if row else .05,.045),keyc if 1<=row<=4 and .07<a_<1.0 or row==5 and b_>.4 else beige2,.01,2)
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1,location=(cx+(9 if port else .98),ky-.02,.02),segments=48,ring_count=24); ms=bpy.context.object; ms.scale=(.098,.17,.085); ms.data.materials.append(beige)
    for q in ms.data.polygons:q.use_smooth=True
    box('mb',(cx+.98,ky-.115,.086),(.004,.10,.05),dk,0)
    if not port:
        from mathutils import Matrix
        def fabric(c1,c2):
            def f(t,o):
                p=N(t,'ShaderNodeTexCoord').outputs['Object']; n=N(t,'ShaderNodeTexNoise',{'Scale':160,'Detail':2,'Vector':p}).outputs[0]
                c=N(t,'ShaderNodeMix',{0:n,6:(*c1,1),7:(*c2,1)},data_type='RGBA').outputs[2]
                b=N(t,'ShaderNodeBsdfPrincipled',{'Base Color':c,'Roughness':.85,'Sheen Weight':.35}); bp=N(t,'ShaderNodeBump',{'Strength':.25,'Distance':.004,'Height':n}); t.links.new(bp.outputs[0],b.inputs['Normal']); t.links.new(b.outputs[0],o.inputs[0])
            return mat('fab',f)
        navy=fabric((.012,.035,.13),(.03,.075,.22)); linen=fabric((.80,.80,.78),(.92,.92,.90)); shell=plastic((.55,.57,.60),.4); arm=plastic((.10,.11,.13),.45); belt=plastic((.16,.17,.19),.6)
        metal=mat('m',lambda t,o:t.links.new(N(t,'ShaderNodeBsdfPrincipled',{'Base Color':(.62,.62,.62,1),'Metallic':1,'Roughness':.28}).outputs[0],o.inputs[0]))
        before=set(D.objects)
        def cushion(c,s,m,r=.05,tilt=0,puff=1.0):
            o=box('sq',(0,0,0),s,m,r,8); o.rotation_euler=(tilt,0,0); o.location=c; return o
        for k in(0,1):
            x=(k-.5)*.56
            cushion((x,-.02,.40),(.50,.52,.15),navy,.06,math.radians(4))
            cushion((x,.25,.80),(.50,.13,.76),navy,.06,math.radians(-9))
            for q in(-1,1): cushion((x+q*.205,.195,.76),(.085,.10,.60),navy,.04,math.radians(-9))
            cushion((x,.265,1.19),(.44,.145,.24),navy,.06,math.radians(-9))
            cushion((x,.258,1.215),(.36,.160,.20),linen,.045,math.radians(-9))
            cushion((x,.33,.78),(.50,.05,.84),shell,.03,math.radians(-9))
            cushion((x-.10,-.03,.487),(.24,.045,.012),belt,.004,math.radians(4)); cushion((x+.12,-.05,.487),(.20,.045,.012),belt,.004,math.radians(4))
            cushion((x+.015,-.04,.50),(.075,.06,.022),metal,.006,math.radians(4))
        for x in(-.56,0,.56):
            cushion((x,-.02,.63),(.055,.44,.05),arm,.02); cushion((x,.14,.50),(.045,.06,.24),arm,.015)
        for x in(-.36,.36):
            cushion((x,-.18,.16),(.045,.05,.33),metal,.012); cushion((x,.22,.16),(.045,.05,.33),metal,.012); cushion((x,.02,.02),(.06,.62,.035),metal,.012)
        cushion((0,-.18,.30),(1.02,.05,.05),metal,.015); cushion((0,.18,.30),(1.02,.05,.05),metal,.015)
        bpy.context.view_layer.update()
        T=Matrix.Translation((-1.50,4.55,0))@Matrix.Rotation(math.radians(float(a.get('rot','24'))),4,'Z')@Matrix.Scale(float(a.get('ss','.80')),4)
        for o in set(D.objects)-before: o.matrix_world=T@o.matrix_world
    def sc(t,o):
        im=N(t,'ShaderNodeTexImage'); im.image=D.images.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/scene/host.jpg')) if not night else None
        col=im.outputs[0] if not night else N(t,'ShaderNodeRGB').outputs[0]
        if night: col.node.outputs[0].default_value=(.62,.70,.9,1)
        t.links.new(N(t,'ShaderNodeEmission',{0:col,1:3.0 if night else 1.0}).outputs[0],o.inputs[0])
    bpy.ops.mesh.primitive_plane_add(size=1,location=(cx,y-.004,cz),rotation=(math.pi/2,0,0)); s=bpy.context.object; s.scale=(w,h,1); s.data.materials.append(mat('scr',sc))
    bpy.context.view_layer.update()
    from bpy_extras.object_utils import world_to_camera_view as wc
    p=[wc(S,co,Vector((cx+i*w/2,y-.004,cz+j*h/2))) for i,j in((-1,1),(1,-1))]; print('RECT',[round(v,5) for v in(p[0].x,1-p[0].y,p[1].x,1-p[1].y)])

if 'bx' in a:
    S.render.use_border=True; S.render.use_crop_to_border=False; S.render.film_transparent=False
    S.render.border_min_x=0; S.render.border_max_x=.49; S.render.border_min_y=0; S.render.border_max_y=.56
S.render.image_settings.file_format='PNG'; S.render.filepath=out; T0=time.time(); bpy.ops.render.render(write_still=True); print('TIME',round(time.time()-T0,1))
