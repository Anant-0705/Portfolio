function createScene(canvas){
 const T=THREE,renderer=new T.WebGLRenderer({canvas,antialias:false,alpha:true,powerPreference:'high-performance'})
 const world=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.055,40)
 const target=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 const plane=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const uniforms={frame:{value:target.texture},clock:{value:0},lake:{value:1},level:{value:.72},size:{value:new T.Vector2(1,1)},gateX:{value:.5}}
 const film=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,transparent:true,
 vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 varying vec2 vUv;
 uniform sampler2D frame;
 uniform float clock,lake,level,gateX;
 uniform vec2 size;
 float hash(vec2 p){return fract(sin(dot(p,vec2(23.47,91.21)))*487.829);}
 vec4 renderScene(vec2 uv){
    vec4 c=texture2D(frame,uv);
    vec4 a=texture2D(frame,uv,3.3);
    vec4 b=texture2D(frame,uv,5.4);
    vec4 e=texture2D(frame,uv,6.7);
    float light=dot(vec3(.5,1.,.84),max(vec3(0.),vec3(a.r-a.g,b.r-b.g,e.r-e.g)));
    vec3 rgb=pow(max(c.rgb,vec3(0.)),vec3(.48));
    vec3 add=vec3(1.,.125,.018)*light;
    float alpha=min(1.,c.a+light*.83);
    return vec4((rgb+add)/max(alpha,.001),alpha);
 }
 void main(){
    vec2 uv=vUv;
    vec4 c=renderScene(uv);
    float d=1.-level-uv.y;
    if(lake>.001&&d>0.){
      float row=floor(uv.y*size.y*.75);
      float h=hash(vec2(row,3.));
      float ripple=sin(uv.y*290.+sin(uv.y*169.)+clock*1.5+uv.x*23.)*.22+sin(uv.y*743.-clock+uv.x*43.)*.32+h-.5;
      vec2 ref=vec2(uv.x+(ripple*.14+.045*sin(clock+row))*d,1.-level+d*.96+(h-.5)*.015+ripple*(.01+d*.125));
      vec4 r=renderScene(ref);
      float mixAmt=lake*(1.-c.a);
      float shadow=exp(-pow(abs((uv.x-gateX)*size.x/size.y)*6.,2.)-d*24.);
      float amount=clamp(r.a*(.62+.25*ripple)+shadow*.3,0.,.9)*mixAmt;
      vec3 reflected=mix(vec3(.05,.038,.035),r.rgb,r.a);
      c=vec4(mix(c.rgb,reflected,mixAmt),max(c.a,amount));
    }
    gl_FragColor=c;
 }`})
 plane.add(new T.Mesh(new T.PlaneGeometry(2,2),film))
 world.add(new T.HemisphereLight(0xf8faff,0x695f5a,1.17))
 function key(col,strength,x,y,z){const l=new T.DirectionalLight(col,strength);l.position.set(x,y,z);world.add(l)}
 key(0xffffff,3.35,-3,6,2);key(0xffede6,4.5,3,2,-3);key(0xff3e13,1.3,0,-2,.5)
 const ring=Art.gate(),pieces=[ring,Art.invoice(),Art.timepiece(),Art.lattice(),Art.cup(),Art.crest(),Art.globe()]
 const stands=pieces.map(obj=>{const parent=new T.Group();parent.add(obj);world.add(parent);return parent})
 const dustGeo=new T.BufferGeometry(),v=[],c=[]
 for(let i=0;i<2700;i++){
   v.push((Art.rand()-.5)*16,(Art.rand()-.5)*11,6-Art.rand()*74)
   c.push(...(Art.rand()>.7?[1,.074,.009]:[.43,.43,.43]))
 }
 dustGeo.setAttribute('position',new T.Float32BufferAttribute(v,3));dustGeo.setAttribute('color',new T.Float32BufferAttribute(c,3))
 const motes=new T.Points(dustGeo,new T.PointsMaterial({size:.021,transparent:true,vertexColors:true,depthWrite:false}))
 world.add(motes)
 const height=12*Math.tan(Math.PI*42/360)
 let width,mobile,pixelRatio
 function resize(compact){
   mobile=compact;const w=innerWidth,h=innerHeight
   camera.aspect=w/h;camera.updateProjectionMatrix();width=height*w/h
   pixelRatio=Math.min(devicePixelRatio,Math.sqrt(2450000/(w*h)),2)
   renderer.setPixelRatio(pixelRatio);renderer.setSize(w,h,false)
   target.setSize(Math.floor(w*pixelRatio),Math.floor(h*pixelRatio))
   uniforms.size.value.set(w*pixelRatio,h*pixelRatio)
 }
 const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)}
 function draw(p,t,mx,my,day,reduce){
   const end=p>stands.length-.5
   const ringIndex=end?stands.length:0,delta=p-ringIndex
   const gate=stands[0]
   gate.visible=Math.abs(delta)<.77
   const x=end&&!mobile?.235:0,baseY=mobile?(end?.59:.502):(end?.42:.435)
   const r=mobile?Math.min(width*.228,height*(end?.098:.119)):Math.min(width*.102,height*.175)
   gate.scale.setScalar(r*ease((delta+.5)*3.3))
   gate.position.set(x*width,height*(.5-baseY)*(1-ease(delta*2.15))+.021*Math.sin(t*1.15),-10*ringIndex)
   ring.rotation.set(.11+.09*my+.044*Math.sin(t*.6)+delta*.13,-.32+.16*mx+.10*Math.sin(t*.45)+delta*.55,.13+delta*1.8)
   ring.update(t)
   for(let i=1;i<stands.length;i++){
      let s=stands[i],offset=p-i,d=Math.abs(offset),side=i%2?1:-1
      s.visible=offset>-.72&&offset<.62
      if(!s.visible)continue
      const k=ease(d*1.48),size=mobile?Math.min(height*.103,width*.196):Math.min(height*.197,width*.119)
      s.scale.setScalar(size*(mobile&&i>=3?.86:1)*ease((offset+.72)*2.5))
      s.position.set(mobile?0:width*side*(.218+.064*k),mobile?height*((i>=3?.225:.198)+k*.1)+.025*Math.sin(t):.057*Math.sin(t*1.2),-10*i)
      s.rotation.set(.14*my+offset*.52,.2*mx+side*offset*1.95,offset*.47)
      pieces[i].update(t+2*i)
   }
   motes.visible=day<.995;motes.material.opacity=(1-day)*.8;motes.rotation.z=t*.023
   camera.position.set(mx*(mobile?.035:.081)+Math.sin(p*Math.PI*2)*.13,my*.065,6-10*p)
   camera.rotation.z=reduce?0:Math.sin(p*Math.PI*2)*.04
   uniforms.clock.value=t;uniforms.lake.value=day*day;uniforms.gateX.value=.5+x
   uniforms.level.value=mobile?.728:.718
   renderer.setRenderTarget(target);renderer.render(world,camera)
   renderer.setRenderTarget(null);renderer.render(plane,eye)
 }
 return {resize,draw}
}
