'use strict'
const one=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s))
const chapters=all('.chapter'),links=all('[data-go]'),menu=one('.menu'),header=one('header'),next=one('#next')
const last=chapters.length-1
const media=matchMedia('(prefers-reduced-motion: reduce)'),dialog=one('dialog'),canvas=one('#scene')
const compact=()=>matchMedia('(max-aspect-ratio:11/10), (max-width:800px) and (min-height:576px), (max-width:575px) and (orientation:portrait)').matches
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
let active=-1,mx=0,my=0,px=0,py=0,travel=0,frameTime=performance.now(),elapsed=0,dirty=true,scrollTimer,scene
let destination=null,autoStart,from,span
const limit=()=>document.documentElement.scrollHeight-innerHeight
const target=()=>last*clamp(scrollY/Math.max(1,limit()))
const hashIndex=()=>chapters.findIndex(s=>'#'+s.id===location.hash)
history.scrollRestoration='manual'
function closeMenu(){
 header.classList.remove('open');menu.setAttribute('aria-expanded','false')
}
menu.onclick=()=>{const b=header.classList.toggle('open');menu.setAttribute('aria-expanded',String(b))}
function go(i,instantly=false){
 i=Math.max(0,Math.min(i,last));closeMenu();clearTimeout(scrollTimer)
 if(dialog.open)dialog.close()
 from=target();destination=i;span=Math.min(2300,570+Math.abs(i-from)*365);autoStart=performance.now()
 if(instantly||media.matches){
   scrollTo(0,i*limit()/last);travel=i;destination=null
 }
 dirty=true
}
let lastY=0,dir=0,touching=false
function cancel(){destination=null;clearTimeout(scrollTimer)}
links.forEach(a=>a.onclick=e=>{e.preventDefault();go(+a.dataset.go)})
next.onclick=()=>go(active===last?0:active+1)
addEventListener('hashchange',()=>go(Math.max(0,hashIndex())))
addEventListener('wheel',cancel,{passive:true})
addEventListener('touchstart',()=>{cancel();touching=true},{passive:true})
function settle(){
 clearTimeout(scrollTimer)
 if(destination!==null||dialog.open||touching||media.matches)return
 const k=target(),near=Math.round(k),part=k-Math.floor(k)
 if(Math.abs(k-near)<.025)return
 const index=dir>0&&part>.105?Math.ceil(k):dir<0&&part<.895?Math.floor(k):near
 scrollTimer=setTimeout(()=>{if(!dialog.open&&destination===null&&!touching)go(index)},420)
}
addEventListener('touchend',()=>{touching=false;settle()},{passive:true})
addEventListener('touchcancel',()=>{touching=false;settle()},{passive:true})
addEventListener('scroll',()=>{
 dirty=true;dir=Math.sign(scrollY-lastY);lastY=scrollY;settle()
},{passive:true})
addEventListener('keydown',e=>{
 if(dialog.open)return
 if(e.key==='Escape')closeMenu()
 if(e.altKey||e.metaKey||e.ctrlKey||header.classList.contains('open'))return
 const keys={ArrowDown:1,ArrowRight:1,PageDown:1,ArrowUp:-1,ArrowLeft:-1,PageUp:-1}
 if(e.key in keys){e.preventDefault();go((destination??active)+keys[e.key])}
 if(e.key==='Home'||e.key==='End'){e.preventDefault();go(e.key==='Home'?0:last)}
})
addEventListener('pointermove',e=>{
 if(e.pointerType==='touch')return
 px=e.clientX/innerWidth*2-1;py=1-e.clientY/innerHeight*2
})
function resize(){
 scene?.resize(compact());dirty=true
 if(active>=0&&destination===null)go(active,true)
}
addEventListener('resize',resize)
media.addEventListener('change',resize)
function fallback(){
 canvas.style.display='none'
 scene=null
 one('.world').classList.add('fallback')
 if(!one('.backup'))canvas.insertAdjacentHTML('afterend','<div class="backup"></div>')
}
try{scene=createScene(canvas);resize()}catch(err){console.warn('Using lightweight scene',err);fallback()}
canvas.addEventListener('webglcontextlost',fallback)
function select(i){
 active=i
 document.body.classList.toggle('dark',i>0&&i<last)
 one('meta[name=theme-color]').content=i===0||i===last?'#e9e9e9':'#101011'
 chapters.forEach((s,j)=>{s.inert=j!==i;s.classList.toggle('live',j===i)})
 links.forEach(a=>{const b=+a.dataset.go===(i===2?1:i);a.classList.toggle('active',b);if(b)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')})
 one('#counter').textContent='0'+(i+1)
 next.lastElementChild.textContent=i===last?'Back to top':i===0?'Scroll to explore':'Continue'
 if(i!==hashIndex()&&location.protocol!=='file:')history.replaceState(null,'',i===0?location.pathname+location.search:'#'+chapters[i].id)
}
const lake=one('.lake'),night=one('.night'),bar=one('.track i')
function animate(now){
 requestAnimationFrame(animate)
 if(document.hidden)return
 let dt=Math.min(.075,Math.max(.001,(now-frameTime)*.001));frameTime=now
 const calm=media.matches
 if(destination!==null){
   const amt=clamp((now-autoStart)/span)
   scrollTo(0,limit()*(from+(destination-from)*smooth(amt))/last)
   if(amt>=1)destination=null
   dirty=true
 }
 if(calm&&!dirty)return
 if(dialog.open&&!dirty)return
 dirty=false
 const damp=1-Math.exp(-dt*9)
 travel+=(target()-travel)*(calm?1:damp)
 if(Math.abs(target()-travel)<.0005)travel=target()
 if(!calm){mx+=(px-mx)*damp;my+=(py-my)*damp;elapsed+=dt}
 else mx=my=elapsed=0
 const nearest=Math.round(travel),frac=travel-nearest
 const p=calm?nearest:nearest+Math.sign(frac)*.5*smooth((Math.abs(frac)-.087)/.413)
 if(nearest!==active)select(nearest)
 let day=1-smooth((Math.min(p,last-p)-.14)/.47)
 lake.style.opacity=day
 lake.style.transform='translate('+(-mx*.54)+'%,'+my*.51+'%) scale('+(1+(1-day)*.4)+')'
 night.style.setProperty('--light',(50-23*Math.cos(p*Math.PI))+'%')
 bar.style.width=(100*(p+1)/chapters.length)+'%'
 chapters.forEach((s,i)=>{
   let a=p-i
   s.style.opacity=1-smooth((Math.abs(a)-.035)/.345)
   s.style.transform='translateY('+(i===0?0:-50)+'%) translateY('+(-a*13)+'vh) scale('+(1+Math.max(-1,a)*.24)+')'
 })
 if(scene)scene.draw(p,elapsed,mx,my,day,calm)
 else{
   const part=one('.backup')
   part.dataset.i=nearest
   part.style.opacity=1-smooth((Math.abs(p-nearest)-.28)/.22)
   part.style.transform='translate(-50%,-50%) scale('+Math.max(.02,1+2.3*(p-nearest))+') rotate('+((nearest===0||nearest===last?elapsed*1.9:Math.sin(elapsed*.55)*6)+(p-nearest)*90)+'deg)'
 }
}
go(Math.max(0,hashIndex()),true)
requestAnimationFrame(animate)

const details={
 bill:['Freelancer invoicing','DustBill',
 ['From contract to invoice','A freelancer can manage a client record, keep the contract with it and issue invoices in different currencies. I added transactional email and analytics so the same app handles delivery and reporting.'],
 ['Keeping accounts separate','I used PostgreSQL row-level security through Supabase to restrict which records each signed-in user can access. The database enforces that boundary on every query.'],
 ['Built with','React, Supabase and PostgreSQL.']],
 karya:['Productivity','Karya',
 ['A place for tasks and reminders','I built Karya around two everyday actions, writing down what needs doing and setting a reminder to return to it. OAuth handles sign-in.'],
 ['From code to deployment','I used the Next.js App Router for the application, Prisma to access a Neon PostgreSQL database and GitHub Actions to automate integration and deployment.'],
 ['Built with','Next.js, TypeScript, Prisma, Neon and GitHub Actions.']],
 skylent:['July – August 2026 · Hybrid','Skylent Global',
 ['Backend and DevOps Intern','I developed services for university learning and customer management platforms. The work covered admissions, academic records and administration throughout a student’s time at the university.'],
 ['API design and operations','I designed database structures and secure REST APIs, containerized deployments and built automated CI/CD pipelines for the university platforms.']],
 labs:['May 2026 – Present · Remote','LAFLABS',
 ['Full Stack Engineer Intern','I work on the backend of an AI app generator with over 100 active users. It turns natural-language prompts into full-stack applications.'],
 ['Search and identity','I designed centralized authentication, asynchronous data ingestion and retrieval-augmented semantic search across connected applications.'],
 ['Infrastructure','FastAPI, Node.js, BullMQ, ARQ, Redis, PostgreSQL, Cloudflare Workers, Docker and Nginx.']],
 sphinx:['Sphinx 2026 · MNIT Jaipur','1st runner-up',
 ['Our team won ₹45,000','Around 300 teams registered, 90 reached the hackathon and six presented to the final judging panel. We took second place with Sahay.'],
 ['Sahay','We built an AI agent for Indian direct-to-consumer stores. It answers product questions, checks order status and handles requests across chat, email, Telegram and phone in Hindi, Hinglish and English. Store owners decide which actions require verification or human approval.'],
 ['Team','Anant Singhal, Aaditya Singhal, Satvik Srivastava and Ujjwal Tyagi.']],
 intel:['Intel · Bengaluru','HedgeFlow',
 ['Representing KIET','I represented KIET Deemed to be University at the AI Next Gen Bootcamp at Intel’s Bengaluru office. The bootcamp was part of Project Pragati under the Intel Digital Readiness Programme.'],
 ['What changed for me','Presenting HedgeFlow to industry experts and talking with mentors and students changed how I start a project. I now ask who has the problem and what would make their day easier before deciding how to build it.'],
 ['Mentors','I’m grateful to Suresh Vasu and Manjula for helping us improve HedgeFlow through their feedback.']],
 lead:['Hackathons & leadership','Community',
 ['Three hackathon wins','I won the Best Beginners Award at HackOClock, built a winning AI tool at MindTheGapChallenge and received the Business Innovation Award at Mega Hackathon for Bidzy, a real-time logistics bidding platform.'],
 ['Portxfolio','I led an international hackathon for over 1,000 participants, coordinated technical operations and secured more than US$5,000 in sponsorships.'],
 ['Geek Room KIET','As PR and Sponsorship Lead, I manage outreach and partnerships. I also taught a hands-on bootcamp at KIET covering version control, GitHub, Node.js and backend fundamentals.']],
 architect:['AWS · SAA-C03','Solutions Architect',
 ['AWS Certified Solutions Architect – Associate','Amazon Web Services issued this certification in May 2026. It expires in May 2029.'],
 ['Focus','Designing secure, resilient AWS architectures and choosing services that balance performance and cost.']],
 cloud:['AWS · CLF-C02','Cloud Practitioner',
 ['AWS Certified Cloud Practitioner','Amazon Web Services issued this certification in December 2025. It expires in December 2028.'],
 ['Focus','Cloud concepts, core AWS services, shared security responsibilities, pricing and support.']],
 more:['Selected work','More projects',
 ['PlayReel','Swipe through games and play each one directly in the feed. WebAssembly runs the games in the browser. The backend uses microservices, PostgreSQL, Redis and RabbitMQ.'],
 ['TEA','A meeting assistant that transcribes calls in real time and uses a language model to turn the discussion into action items. Built with Next.js and TypeScript.']],
 bio:['Background','Skills & education',
 ['KIET, Ghaziabad','I’m pursuing a B.Tech in Computer Science and Engineering (Artificial Intelligence). I expect to graduate in 2028 and have a CGPA of 8.04/10.'],
 ['Web and backend','TypeScript, React, Next.js, JavaScript, Python, FastAPI, Java and Node.js. I build REST APIs and event-driven services.'],
 ['Data and infrastructure','PostgreSQL, MongoDB, Elasticsearch, Redis, RabbitMQ, AWS, Docker, Nginx, GitHub Actions and Cloudflare Workers.'],
 ['Further study','AI for Everyone with Andrew Ng and Full Stack Web Development with Hitesh Choudhary.'],
 ['Entrepreneurship','I founded an e-commerce store that reached over 1,000 monthly visitors. I managed SEO and ran Meta Ads campaigns with a 3.5× return on ad spend.']]
}
const repos={bill:['DustBill'],karya:['Karya'],more:['PlayReel','Tea']}
all('[data-read]').forEach(button=>button.onclick=()=>{
 const [tag,name,...sections]=details[button.dataset.read]
 one('#detail').innerHTML='<div class="kicker mono">'+tag+'</div><h2 id="detailTitle">'+name+'</h2>'+sections.map(([h,p])=>'<h3>'+h+'</h3><p>'+p+'</p>').join('')
 const names=repos[button.dataset.read]||[]
 names.forEach((repo,i)=>{
   const a=document.createElement('a')
   a.className='repository';a.target='_blank';a.rel='noopener'
   a.href='https://github.com/Anant-0705/'+repo
   a.textContent='View '+(repo==='Tea'?'TEA':repo)+' on GitHub'
   if(names.length>1)all('#detail p')[i].after(a)
   else one('#detail').append(a)
 })
 clearTimeout(scrollTimer);dialog.showModal();dialog.scrollTop=0
})
one('.close').onclick=()=>dialog.close()
dialog.onclick=e=>{if(e.target===dialog)dialog.close()}
one('#copy').onclick=async()=>{
 const txt=one('.email a').textContent
 try{await navigator.clipboard.writeText(txt);one('#feedback').textContent='Email copied'}
 catch{const r=document.createRange();r.selectNodeContents(one('.email a'));getSelection().removeAllRanges();getSelection().addRange(r);one('#feedback').textContent='Email selected. Use Copy to save it.'}
 setTimeout(()=>one('#feedback').textContent='',2500)
}
let context,bus,audible=false
const sound=one('#sound')
sound.onclick=async()=>{
 if(!context){
   context=new AudioContext();bus=context.createGain();bus.gain.value=0;bus.connect(context.destination)
   ;[65.406,98,130.81,131.15,196,293.66].forEach((hz,i)=>{
     const tone=context.createOscillator(),gain=context.createGain(),lfo=context.createOscillator(),amp=context.createGain()
     tone.frequency.value=hz;gain.gain.value=.13/(1+i*.45);lfo.frequency.value=.045+.023*i;amp.gain.value=gain.gain.value*.8
     lfo.connect(amp).connect(gain.gain);tone.connect(gain).connect(bus);lfo.start();tone.start()
   })
 }
 await context.resume();audible=!audible
 bus.gain.setTargetAtTime(audible?.35:0,context.currentTime,.18)
 sound.setAttribute('aria-pressed',String(audible));sound.lastChild.nodeValue=audible?'Sound on':'Sound off'
}
document.addEventListener('visibilitychange',()=>{if(context&&audible)document.hidden?context.suspend():context.resume()})
