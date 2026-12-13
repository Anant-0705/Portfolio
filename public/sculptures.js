/* Original parametric sculptures. All coordinates are local to each exhibit. */
const Art = (() => {
 const T=THREE, tau=Math.PI*2, {sin,cos,pow,abs,sqrt,floor}=Math
 let seed=92026
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const group=()=>new T.Group()
 function add(g,geo,mat,x=0,y=0,z=0){
   const m=new T.Mesh(geo,mat);m.position.set(x,y,z);g.add(m);return m
 }
 const flat=c=>new T.MeshBasicMaterial({color:c})
 const alloy=(c,opts={})=>new T.MeshStandardMaterial({color:c,roughness:.38,metalness:.43,...opts})
 const fire=flat(0xff3c09),ice=flat(0xffbea2),coal=alloy(0x29282b),metal=alloy(0x908e8e)
 function hoop(g,r,t,mat,z=0){return add(g,new T.TorusGeometry(r,t,8,144),mat,0,0,z)}
 function cloud(g,n,rad,mat){
   const v=[]
   for(let i=0;i<n;i++){
     const u=rand()*tau,w=rand()*2-1,s=sqrt(1-w*w),r=rad*(.82+rand()*.37)
     v.push(cos(u)*s*r,sin(u)*s*r,w*r)
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(v,3))
   const p=new T.Points(geo,mat);g.add(p);return p
 }
 const noiseGrid=Float32Array.from({length:65536},()=>rand()-.5)
 function noise(x,y,z){
    const i=floor(x),j=floor(y),k=floor(z),a=x-i,b=y-j,c=z-k
    const base=i+j*157+k*3181
    let s=0
    for(let l=0;l<2;l++)for(let m=0;m<2;m++){
      const idx=base+l*157+m*3181
      s+=(noiseGrid[idx&65535]*(1-a)+noiseGrid[(idx+1)&65535]*a)*(l?b:1-b)*(m?c:1-c)
    }
    return s
 }
 function rock(u,v,z=0){
   return noise(u*4,v*4,z*4)*.14+noise(u*10,v*10,z*10)*.07+noise(u*23,v*23,z*23)*.036+noise(u*59,v*59,z*59)*.018+noise(u*145,v*145,z*145)*.009
 }
 function mineral(){
   const geo=new T.IcosahedronGeometry(1,2),p=geo.attributes.position
   for(let i=0;i<p.count;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=1+3.6*rock(x,y,z)
     p.setXYZ(i,x*r,y*r,z*r)
   }
   geo.computeVertexNormals()
   return geo
 }
 function fragments(g,count,rad,outer){
   const pieces=new T.InstancedMesh(mineral(),alloy(0x353537,{flatShading:true}),count)
   const o=new T.Object3D()
   for(let i=0;i<count;i++){
     const a=rand()*tau,r=rad+pow(rand(),1.8)*outer,k=.005+pow(rand(),4)*.075
     o.scale.set(k,k*(.46+rand()*.86),k*.65)
     o.position.set(cos(a)*r,sin(a)*r,(rand()-.5)*1.27)
     o.rotation.set(rand()*6,rand()*6,rand()*6)
     o.updateMatrix();pieces.setMatrixAt(i,o.matrix)
   }
   g.add(pieces)
   return pieces
 }
 // Each arcuate block has two irregular fracture planes and its own capped cross-section.
 function gate(){
   const g=group(),volume=group();g.add(volume)
   const positions=[],colors=[],indices=[],edges=[0],n=36
   for(let i=1;i<n;i++)edges.push((i+rand()*.7-.35)*tau/n)
   edges.push(tau)
   const steps=30,around=84
   for(let part=0;part<n;part++){
     const size=rand()*.05,shift=(rand()-.5)*.09,delta=(rand()-.5)*.09
     const gap=.0012+pow(rand(),3)*.019
     let start=positions.length/3
     for(let i=0;i<=steps;i++){
       let s=i/steps,ang=edges[part]*(1-s)+edges[part+1]*s+gap*(1-2*s)
       for(let j=0;j<around;j++){
         const b=j/around*tau
         let u=ang+.062*cos(b+sin(3*ang)*3)+.032*sin(7*ang+b)+.012*sin(17*ang+5*b)+.006*sin(51*ang-11*b)
         let x=cos(u),y=sin(u),v=cos(b),w=sin(b)
         let rough=rock(x*(1+v*.24),y*(1+v*.24),w*.27)
         let d=(.196+size+.032*sin(5*u)+.013*sin(13*u+3*b)+rough*1.23)
         let r=1+v*d+shift, depth=w*d*1.13+delta+.06*sin(3*u)
         positions.push(x*r,y*r,depth)
         let f=.033+Math.max(0,rough)*.95+rand()*.013
         colors.push(f,f*.99,f*1.02)
         if(i<steps){
           let a=start+i*around+j,h=start+i*around+(j+1)%around
           indices.push(a,a+around,h,h,a+around,h+around)
         }
       }
     }
     for(let l=0;l<=1;l++){
       const center=positions.length/3,u=edges[part+l]
       positions.push(cos(u),sin(u),delta);colors.push(.37,.04,.005)
       for(let j=0;j<around;j++){
         let a=start+l*steps*around+j,h=start+l*steps*around+(j+1)%around
         indices.push(center,l?h:a,l?a:h)
       }
     }
   }
   let geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices)
   geo.computeVertexNormals()
   const mat=alloy(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.49,metalness:.23,flatShading:true})
   add(volume,geo,mat)
   hoop(volume,1,.136,fire)
   hoop(volume,.725,.017,fire)
   hoop(volume,.707,.004,ice)
   const halo=hoop(volume,.721,.047,new T.MeshBasicMaterial({color:0xff2800,opacity:.18,transparent:true,depthWrite:false}))
   const dust=fragments(g,130,1.245,.36)
   const sparks=cloud(g,800,1.38,new T.PointsMaterial({size:.008,color:0x322b28}))
   const lamp=new T.PointLight(0xff3007,3.6,1.9,1.45);lamp.position.set(0,0,.09);g.add(lamp)
   g.update=t=>{volume.rotation.z=t*.048; dust.rotation.z=-t*.036;sparks.rotation.z=t*.07;halo.material.opacity=.19+.06*sin(2*t)}
   return g
 }
 function invoice(){
   const g=group(),layers=[]
   for(let i=0;i<5;i++){
     const layer=group();g.add(layer);layers.push(layer)
     const panel=add(layer,new T.BoxGeometry(1.85,2.45,.095),i===3?fire:alloy(i===4?0x242427:0x393839))
     layer.add(new T.LineSegments(new T.EdgesGeometry(panel.geometry),new T.LineBasicMaterial({color:i===3?0xffbe93:0x787779})))
     if(i!==4)continue
     function line(x,y,w,h,m){add(layer,new T.BoxGeometry(w,h,.016),m,x,y,.055)}
     line(-.56,.88,.28,.28,fire)
     for(let j=0;j<3;j++)line(.43,.95-.073*j,.51,.021,metal)
     line(0,.55,1.44,.01,metal)
     for(let j=0;j<6;j++){
       line(-.45,.33-.17*j,.54,.034,j===0?fire:metal)
       line(.18,.33-.17*j,.15,.034,metal);line(.595,.33-.17*j,.24,.034,metal)
     }
     line(0,-.75,1.44,.01,metal);line(.44,-.95,.54,.067,fire)
   }
   g.update=t=>{layers.forEach((l,i)=>{l.position.z=(i-2)*(.29+.055*sin(t));l.rotation.z=(i-2)*.046});g.rotation.set(-.28+.12*cos(t*.4),-.54+.23*sin(t*.55),-.18)}
   return g
 }
 function timepiece(){
   const g=group(),face=group();g.add(face)
   hoop(face,1.28,.087,coal);hoop(face,1.23,.016,fire,.035)
   hoop(face,1.38,.006,metal);hoop(face,1.16,.012,metal,-.18)
   for(let j=0;j<60;j++){
     const a=j*tau/60,r=j%5?1.1:1.04
     add(face,new T.BoxGeometry(j%5?.012:.044,j%5?.088:.19,.065),j%5?metal:ice,cos(a)*r,sin(a)*r,0).rotation.z=a-Math.PI/2
   }
   const hands=[group(),group(),group()]
   hands.forEach((h,i)=>{face.add(h);const l=[.58,.9,1.19][i];add(h,new T.BoxGeometry(i===2?.018:.074,l,.05),i===2?fire:ice,0,l*.38,i*.083)})
   add(face,new T.SphereGeometry(.116,36,24),fire,0,0,.19)
   const orbit=hoop(g,1.59,.011,fire)
   orbit.rotation.x=1.05
   g.update=t=>{g.rotation.set(.29,.47+.22*cos(t*.65),.1);orbit.rotation.y=.45*sin(t*.6);hands[2].rotation.z=-t*1.17;hands[0].rotation.z=.83-t*.003;hands[1].rotation.z=-1.14-t*.04}
   return g
 }
 function lattice(){
   const g=group(),parts=[]
   const geo=new T.BoxGeometry(.39,.39,.39)
   for(let i=-2;i<3;i++)for(let j=-2;j<3;j++)for(let k=-2;k<3;k++){
     let m=add(g,geo,Math.max(abs(i),abs(j),abs(k))===1?fire:alloy((i+k+j)%2===0?0x414143:0x29292c))
     parts.push({m,i,j,k})
   }
   g.update=t=>{
     g.rotation.set(.48+.18*sin(t*.65),t*.28,.39)
     parts.forEach(({m,i,j,k})=>{const s=.485+.075*sin(t*1.45+j*.8);m.position.set(i*s,j*s,k*s)})
   }
   return g
 }
 function globe(){
   const g=group(),core=group();g.add(core)
   const coords=[]
   for(let j=0;j<112;j++){
     const y=cos(Math.PI*j/112),r=sqrt(1-y*y)
     for(let i=0;i<210*r;i++){
       const a=i*tau/(210*r),x=r*cos(a),z=r*sin(a),d=1.2+.1*noise(x*3,y*3,z*3)
       if(noise(x*3,y*3,z*3)+.22*noise(x*10,y*10,z*10)>-.1)coords.push(x*d,y*d,z*d)
     }
   }
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
   core.add(new T.Points(geo,new T.PointsMaterial({color:0xe4e2df,size:.014})))
   add(core,new T.SphereGeometry(1.14,56,40),flat(0x101011))
   const band=hoop(g,1.63,.009,fire);band.rotation.set(1.22,-.43,0)
   const orb=add(band,new T.SphereGeometry(.08,36,24),fire,1.63)
   const band2=hoop(g,1.48,.003,metal);band2.rotation.set(-.43,1.26,0)
   g.update=t=>{core.rotation.y=t*.22;band.rotation.z=t*.59;g.rotation.z=.24*sin(.4*t)}
   return g
 }
 function cup(){
   const g=group(),body=group();g.add(body)
   const silver=alloy(0xdad7d4,{metalness:.55,roughness:.29,flatShading:true})
   const rim=alloy(0xb2b2ba,{metalness:.28,roughness:.22})
   function turn(profile,mat,steps=64){
     return add(body,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),steps),mat)
   }
   function stripe(r,y,thickness,mat){
     const ring=hoop(body,r,thickness,mat);ring.rotation.x=Math.PI/2;ring.position.y=y
   }
   turn([[.001,-1.35],[.63,-1.35],[.63,-1.23],[.55,-1.15],[.55,-1.03],[.001,-1.03]],coal,12)
   stripe(.55,-1.075,.024,fire)
   turn([[.44,-1.03],[.38,-.96],[.22,-.85],[.12,-.66],[.12,-.46],[.25,-.32],[.4,-.24],[.55,-.1],[.69,.16],[.79,.56],[.85,1.05],[.9,1.17],[.86,1.2],[.82,1.16],[.76,.72],[.57,.1],[.001,-.19]],silver,32)
   stripe(.874,1.18,.042,rim);stripe(.847,1.02,.026,fire)
   stripe(.126,-.57,.028,fire);stripe(.185,-.401,.032,coal)
   for(let side of [-1,1]){
     const path=new T.CatmullRomCurve3([[.81,.89],[1.19,.99],[1.33,.86],[1.23,.45],[.97,.16],[.58,-.06]].map(([x,y])=>new T.Vector3(side*x,y,0)))
     add(body,new T.TubeGeometry(path,60,.074,10,false),rim)
   }
   const star=new T.Shape()
   for(let i=0;i<=10;i++){
     let a=i*Math.PI/5,r=i%2?.142:.29
     star[i?'lineTo':'moveTo'](sin(a)*r,cos(a)*r)
   }
   let emblem=add(body,new T.ExtrudeGeometry(star,{depth:.024,bevelSize:.009,bevelThickness:.01,bevelSegments:2}),fire,0,.51,.795)
   emblem.rotation.x=.2
   const sparks=cloud(g,240,1.44,new T.PointsMaterial({color:0xff7440,size:.013}))
   g.update=t=>{body.rotation.set(.18+.063*sin(.7*t),.54*sin(t*.57),-.11);sparks.rotation.y=-t*.16}
   return g
 }
 function crest(){
   const g=group(),badge=group();g.add(badge)
   const edge=alloy(0x97989b,{metalness:.32,roughness:.3})
   function hex(r,z,depth,mat){
     const face=add(badge,new T.CylinderGeometry(r,r,depth,6),mat,0,0,z)
     face.rotation.x=Math.PI/2
     return face
   }
   hex(1.4,-.18,.2,edge);hex(1.35,0,.18,fire);hex(1.4,.18,.18,coal)
   hex(1.29,.28,.04,edge);hex(1.22,.31,.035,coal)
   const ring=hoop(badge,.743,.022,fire,.38)
   for(let k=0;k<36;k++){
     let a=k*tau/36
     const hash=add(badge,new T.BoxGeometry(.023,k%3?.06:.13,.05),k%3?edge:ice,.9*sin(a),.9*cos(a),.36)
     hash.rotation.z=-a
   }
   const check=new T.Shape()
   check.moveTo(-.49,-.045);check.lineTo(-.36,.09);check.lineTo(-.117,-.15);check.lineTo(.37,.35)
   check.lineTo(.5,.215);check.lineTo(-.117,-.39);check.closePath()
   add(badge,new T.ExtrudeGeometry(check,{depth:.06,bevelSize:.017,bevelThickness:.02,bevelSegments:3}),ice,0,.036,.4)
   const arc=hoop(g,1.65,.009,fire)
   arc.rotation.x=1.14;arc.rotation.y=-.45
   g.update=t=>{badge.rotation.set(.14*sin(t*.9),-.21+.41*sin(t*.78),.1*sin(t*.43));arc.rotation.y=-.35+.23*cos(t*.6);ring.scale.setScalar(1+.036*sin(t*2))}
   return g
 }
 return {gate,invoice,timepiece,lattice,globe,cup,crest,rand,mineral}
})()
