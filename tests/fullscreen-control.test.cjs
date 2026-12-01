const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function fixture({legacy=false,unsupported=false,lockFailure=false}={}){
 const events={},props={},nodes={},calls=[],jobs=new Map(),windowEvents={},visualEvents={};let timer=0;
 const root={clientWidth:844,classList:{toggle(k,v){props[k]=v;}},style:{getPropertyValue(k){return props[k];},setProperty(k,v){props[k]=v;}}};
 const document={documentElement:root,body:{},addEventListener(k,f){events[k]=f;},getElementById(k){return nodes[k]||=( {hidden:true,attrs:{},getBoundingClientRect(){return this.rect||{left:792,right:836,top:8,bottom:52};},addEventListener(){},setAttribute(k,v){this.attrs[k]=v;}});}};
 const orientation={async lock(dir){calls.push(dir);if(lockFailure)throw Error('unsupported');},unlock(){calls.push('unlock');}};
 const window={innerWidth:844,innerHeight:390,screen:{orientation},visualViewport:{width:844,height:390,offsetLeft:0,offsetTop:0,addEventListener(k,f){visualEvents[k]=f;}},addEventListener(k,f){windowEvents[k]=f;}};
 if(!unsupported){root[legacy?'webkitRequestFullscreen':'requestFullscreen']=async()=>{document[legacy?'webkitFullscreenElement':'fullscreenElement']=root;events[legacy?'webkitfullscreenchange':'fullscreenchange']();};document[legacy?'webkitExitFullscreen':'exitFullscreen']=async()=>{document.fullscreenElement=null;document.webkitFullscreenElement=null;events.fullscreenchange();};}
 vm.runInNewContext(fs.readFileSync('js/core/FullscreenControl.js','utf8'),{window,document,getComputedStyle:()=>({paddingLeft:'0',paddingTop:'0',paddingBottom:'0',right:'8'}),clearTimeout(id){jobs.delete(id);},setTimeout(fn){jobs.set(++timer,fn);return timer;}});
 document.getElementById('game-wrapper').rect={left:75,right:769,top:0,bottom:390};const c=window.FullscreenControl;c.init();return{c,window,root,document,events,props,calls,nodes,jobs,windowEvents,visualEvents,expire:()=>jobs.get(c.noticeTimer)()};
}
test('fullscreen enters on document root, locks landscape and restores expand icon after exit',async()=>{
 const f=fixture();await f.c.toggle();assert.equal(f.document.fullscreenElement,f.root);assert.deepEqual(f.calls,['landscape']);assert.equal(f.c.button.attrs['aria-pressed'],'true');await f.c.toggle();assert.equal(f.c.button.attrs['aria-pressed'],'false');assert.ok(f.calls.includes('unlock'));assert.equal(f.c.button.disabled,false);
});
test('system fullscreen exit synchronizes button and releases orientation',async()=>{
 const f=fixture({legacy:true});await f.c.toggle();assert.equal(f.c.button.attrs['aria-pressed'],'true');f.document.webkitFullscreenElement=null;f.events.webkitfullscreenchange();assert.equal(f.c.button.attrs['aria-pressed'],'false');assert.equal(f.calls.at(-1),'unlock');
});
test('unsupported fullscreen reports a fallback without pretending fullscreen or locking orientation',async()=>{
 const f=fixture({unsupported:true});await f.c.toggle();assert.equal(f.c.button.attrs['aria-pressed'],'false');assert.match(f.c.notice.textContent,/不支援/);assert.equal(f.c.notice.hidden,false);assert.deepEqual(f.calls,[]);f.expire();assert.equal(f.c.notice.hidden,true);
});
test('orientation rejection keeps fullscreen usable and requests manual rotation only in portrait',async()=>{
 const f=fixture({lockFailure:true});f.window.innerHeight=844;f.window.innerWidth=390;await f.c.toggle();await Promise.resolve();assert.equal(f.c.button.attrs['aria-pressed'],'true');assert.match(f.c.notice.textContent,/橫放/);await f.c.toggle();assert.equal(f.c.button.attrs['aria-pressed'],'false');
});
test('rejected fullscreen can retry and repeated taps do not create duplicate requests',async()=>{
 const f=fixture();let reject,requests=0;f.root.requestFullscreen=()=>{requests++;return new Promise((_,r)=>reject=r);};const pending=f.c.toggle();await f.c.toggle();assert.equal(requests,1);reject(Error('denied'));await pending;assert.equal(f.c.busy,false);assert.equal(f.c.button.disabled,false);assert.match(f.c.notice.textContent,/無法進入/);
});
test('overlay layout leaves stage size unchanged and shifts only corner information when needed',()=>{
 const f=fixture(),stage=f.nodes['game-wrapper'];assert.equal(f.props['fullscreen-over-stage'],false);
 stage.rect={left:0,right:844,top:0,bottom:475};const before=JSON.stringify(stage.rect);f.c.layout();assert.equal(f.props['fullscreen-over-stage'],true);assert.equal(JSON.stringify(stage.rect),before);assert.equal(f.props['--screen-control-space'],undefined);
 stage.rect={left:0,right:390,top:312,bottom:532};f.c.layout();assert.equal(f.props['fullscreen-over-stage'],false);
});
test('late orientation completion after system exit cannot leave the screen locked',async()=>{
 const f=fixture();let resolve;f.window.screen.orientation.lock=()=>new Promise(r=>resolve=r);await f.c.toggle();f.document.fullscreenElement=null;f.events.fullscreenchange();resolve();await Promise.resolve();assert.equal(f.c.button.attrs['aria-pressed'],'false');assert.equal(f.c.orientationOwned,false);assert.ok(f.calls.includes('unlock'));
});
test('asynchronous prefixed fullscreen event locks orientation after entry, not before',async()=>{
 const f=fixture({legacy:true});f.root.webkitRequestFullscreen=()=>{};await f.c.toggle();assert.deepEqual(f.calls,[]);f.document.webkitFullscreenElement=f.root;f.events.webkitfullscreenchange();await Promise.resolve();assert.deepEqual(f.calls,['landscape']);assert.equal(f.c.button.attrs['aria-pressed'],'true');
});

test('visible viewport bounds stale layout heights and updates after browser chrome settles',()=>{
 const f=fixture();f.window.innerWidth=1280;f.window.innerHeight=720;Object.assign(f.window.visualViewport,{width:1280,height:591});f.visualEvents.resize();assert.equal(f.props['--viewport-width'],'1280px');assert.equal(f.props['--viewport-height'],'591px');
 f.window.visualViewport.height=720;f.visualEvents.resize();assert.equal(f.props['--viewport-height'],'720px');
 f.window.innerHeight=591;f.visualEvents.resize();assert.equal(f.props['--viewport-height'],'591px');
});
test('rotation rechecks late dimensions without resize events, replacing older timers',()=>{
 const f=fixture();f.windowEvents.orientationchange();assert.equal(f.jobs.size,4);const callbacks=[...f.jobs.values()];f.window.innerWidth=1280;f.window.innerHeight=591;Object.assign(f.window.visualViewport,{width:1280,height:591});callbacks[3]();assert.equal(f.props['--viewport-height'],'591px');assert.equal(f.props['--viewport-width'],'1280px');f.windowEvents.orientationchange();assert.equal(f.jobs.size,4);
});
test('transient zero viewport values do not collapse stage and missing visual viewport uses window dimensions',()=>{
 const f=fixture();f.window.visualViewport.width=0;f.window.visualViewport.height=0;f.c.layout();assert.equal(f.props['--viewport-height'],'390px');delete f.window.visualViewport;f.window.innerWidth=640;f.window.innerHeight=360;f.c.layout();assert.equal(f.props['--viewport-width'],'640px');assert.equal(f.props['--viewport-height'],'360px');
});
test('visible viewport offsets keep stage and controls in the same visible coordinate space',()=>{
 const f=fixture();Object.assign(f.window.visualViewport,{offsetLeft:12,offsetTop:20});f.visualEvents.scroll();assert.equal(f.props['--viewport-left'],'12px');assert.equal(f.props['--viewport-top'],'20px');
});
