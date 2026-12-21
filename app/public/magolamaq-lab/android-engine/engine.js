(() => {
  const bootStatus=document.getElementById('imageStatus');
  if(bootStatus)bootStatus.textContent='JS BOOT OK · INITIALIZING';
  window.addEventListener('error',e=>{
    if(bootStatus)bootStatus.textContent='JS ERROR · '+(e.message||'UNKNOWN');
    const rs=document.getElementById('runStatus');
    if(rs)rs.textContent='SCRIPT ERROR · '+(e.message||'UNKNOWN');
  });
  window.addEventListener('unhandledrejection',e=>{
    if(bootStatus)bootStatus.textContent='JS PROMISE ERROR';
    const rs=document.getElementById('runStatus');
    if(rs)rs.textContent='PROMISE ERROR · '+(e.reason&&e.reason.message||String(e.reason||'UNKNOWN'));
  });
  const $ = id => document.getElementById(id);
  const MODEL_URL = 'https://github.com/danielgatis/rembg/releases/download/v0.0.0/u2netp.onnx';
  const DB_NAME = 'magolamaq-local-models-v1';
  let ort = null, session = null, modelBytes = null, sourceImage = null, sourceBitmap = null, maskCanvas = null, outputCanvas = null, sourceName = 'image';
  const setStatus = (id, text, good=false) => { $(id).textContent=text; $(id).classList.toggle('good',good); };
  const progress = (id, value) => { $(id).style.width = Math.max(0,Math.min(100,value))+'%'; };
  function openDb(){return new Promise((resolve,reject)=>{const r=indexedDB.open(DB_NAME,1);r.onupgradeneeded=()=>r.result.createObjectStore('models');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
  async function dbGet(key){const db=await openDb();return new Promise((resolve,reject)=>{const r=db.transaction('models').objectStore('models').get(key);r.onsuccess=()=>resolve(r.result||null);r.onerror=()=>reject(r.error);});}
  async function dbPut(key,value){const db=await openDb();return new Promise((resolve,reject)=>{const tx=db.transaction('models','readwrite');tx.objectStore('models').put(value,key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
  async function dbDelete(key){const db=await openDb();return new Promise((resolve,reject)=>{const tx=db.transaction('models','readwrite');tx.objectStore('models').delete(key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);});}
  async function loadRuntime(){if(ort)return ort;await new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/ort.min.js';s.onload=resolve;s.onerror=()=>reject(new Error('ONNX Runtime CDN недоступен'));document.head.appendChild(s);});ort=window.ort;ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/';ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;return ort;}
  async function activateModel(bytes,label){setStatus('modelStatus','INITIALIZING…');progress('modelProgress',70);const runtime=await loadRuntime();const copy=bytes.slice(0);session=await runtime.InferenceSession.create(copy,{executionProviders:['wasm'],graphOptimizationLevel:'all'});modelBytes=bytes;setStatus('modelStatus','MODEL READY · '+label,true);$('modelInfo').textContent='Модель загружена в локальную ONNX-сессию. Исходные изображения не покидают браузер.';progress('modelProgress',100);$('run').disabled=!sourceImage;}
  $('loadModel').addEventListener('click',async()=>{const b=$('loadModel');b.disabled=true;setStatus('modelStatus','CHECKING LOCAL CACHE…');progress('modelProgress',3);try{let bytes=await dbGet('u2netp');if(bytes){await activateModel(bytes,'CACHED');return;}setStatus('modelStatus','DOWNLOADING MODEL…');const response=await fetch(MODEL_URL);if(!response.ok)throw new Error('Не удалось получить модель: HTTP '+response.status);const total=Number(response.headers.get('content-length'))||0;const reader=response.body.getReader();const chunks=[];let received=0;while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);received+=value.length;progress('modelProgress',total?Math.min(65,received/total*65):35);}const bytes=new Uint8Array(received);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.length;}await dbPut('u2netp',bytes);await activateModel(bytes,'DOWNLOADED + CACHED');}catch(e){setStatus('modelStatus','LOAD FAILED');$('modelInfo').textContent=e.message+' · Можно выбрать ONNX-файл вручную.';progress('modelProgress',0);}finally{b.disabled=false;}});
  $('modelFile').addEventListener('change',async e=>{const f=e.target.files[0];if(!f)return;try{const bytes=new Uint8Array(await f.arrayBuffer());await dbPut('u2netp',bytes);await activateModel(bytes,'USER FILE');}catch(err){setStatus('modelStatus','MODEL FILE ERROR');$('modelInfo').textContent=err.message;}});
  $('clearModel').addEventListener('click',async()=>{session=null;modelBytes=null;await dbDelete('u2netp');setStatus('modelStatus','LOCAL COPY CLEARED');progress('modelProgress',0);$('run').disabled=true;$('modelInfo').textContent='Локальная копия модели удалена из IndexedDB.';});
  async function handleImageSelection(e){
    const input=$('imageFile');
    const f=input.files&&input.files[0];
    if(!f)return;
    if(input.dataset.processing==='1')return;
    input.dataset.processing='1';
    setStatus('imageStatus','FILE SELECTED · '+f.name);
    $('runStatus').textContent='FILE EVENT: '+e.type.toUpperCase()+' · '+f.name;
    try{
      if(sourceBitmap)sourceBitmap.close?.();
      sourceName=f.name.replace(/\.[^.]+$/,'')||'image';
      let decoded=null;
      if(typeof createImageBitmap==='function'){try{decoded=await createImageBitmap(f);}catch(err){$('runStatus').textContent='BITMAP DECODE FALLBACK · '+err.message;}}
      if(!decoded){
        const objectUrl=URL.createObjectURL(f);
        try{
          decoded=await new Promise((resolve,reject)=>{
            const im=new Image();
            im.onload=()=>resolve(im);
            im.onerror=()=>reject(new Error('Браузер не смог декодировать файл. Попробуй JPG или PNG.'));
            im.src=objectUrl;
          });
        } finally { URL.revokeObjectURL(objectUrl); }
      }
      sourceBitmap=decoded;
      sourceImage=f;
      const wrap=$('sourcePreview');
      wrap.innerHTML='<span class="cap">SOURCE / LOCAL</span>';
      const previewCanvas=document.createElement('canvas');
      previewCanvas.width=decoded.width;
      previewCanvas.height=decoded.height;
      const previewContext=previewCanvas.getContext('2d');
      if(!previewContext)throw new Error('Не удалось создать область предпросмотра на этом устройстве.');
      previewContext.drawImage(decoded,0,0,decoded.width,decoded.height);
      wrap.appendChild(previewCanvas);
      $('resultPreview').innerHTML='<div class="empty">Ожидает сегментации</div><span class="cap">FOREGROUND / ALPHA</span>';
      setStatus('imageStatus',decoded.width+' × '+decoded.height,true);
      $('runStatus').textContent='IMAGE READY · '+(f.type||'FILE TYPE UNKNOWN');
      $('run').disabled=!session;
      $('reset').disabled=false;
      maskCanvas=null;outputCanvas=null;
      $('downloadPng').disabled=true;$('downloadMask').disabled=true;
      setStatus('maskStatus','NO MASK');
    }catch(err){
      setStatus('imageStatus','IMAGE ERROR');
      $('runStatus').textContent=(err.name||'ERROR')+': '+(err.message||'Не удалось открыть изображение');
    }finally{
      input.value='';
      delete input.dataset.processing;
    }
  }
  const imageInput=$('imageFile');
  // Android Chrome dispatches both input and change for file selection.
  // Use change only to prevent duplicate decode/render runs.
  imageInput.addEventListener('change',handleImageSelection);
  setStatus('imageStatus','SCRIPT READY · WAITING FILE',true);
  window.addEventListener('error',e=>{
    $('runStatus').textContent='JAVASCRIPT ERROR · '+(e.message||'UNKNOWN');
  });
  window.addEventListener('unhandledrejection',e=>{
    const reason=e.reason;
    $('runStatus').textContent='UNHANDLED PROMISE · '+(reason&&reason.message||String(reason||'UNKNOWN'));
  });
  function renderResult(){if(!maskCanvas||!sourceBitmap)return;const w=sourceBitmap.width,h=sourceBitmap.height;const mctx=maskCanvas.getContext('2d',{willReadFrequently:true});const md=mctx.getImageData(0,0,w,h);const threshold=Number($('threshold').value)/100;const softness=Number($('softness').value)/100;const edge=Math.max(.001,softness*.22);const out=document.createElement('canvas');out.width=w;out.height=h;const ctx=out.getContext('2d',{willReadFrequently:true});ctx.drawImage(sourceBitmap,0,0);const id=ctx.getImageData(0,0,w,h);for(let i=0;i<id.data.length;i+=4){const v=md.data[i]/255;let a=Math.max(0,Math.min(1,(v-threshold+edge)/(edge*2)));if(softness===0)a=v>=threshold?1:0;id.data[i+3]=Math.round(id.data[i+3]*a);}ctx.putImageData(id,0,0);outputCanvas=out;const wrap=$('resultPreview');wrap.innerHTML='<span class="cap">FOREGROUND / ALPHA</span>';const preview=document.createElement('canvas');preview.width=w;preview.height=h;preview.style.backgroundImage='linear-gradient(45deg,#26313b 25%,transparent 25%),linear-gradient(-45deg,#26313b 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#26313b 75%),linear-gradient(-45deg,transparent 75%,#26313b 75%)';preview.style.backgroundSize='18px 18px';preview.style.backgroundPosition='0 0,0 9px,9px -9px,-9px 0';preview.getContext('2d').drawImage(out,0,0);wrap.appendChild(preview);$('downloadPng').disabled=false;$('downloadMask').disabled=false;}
  async function run(){if(!session||!sourceBitmap)return;const button=$('run');button.disabled=true;setStatus('runStatus','PREPROCESSING');progress('runProgress',5);const started=performance.now();try{const size=320,c=document.createElement('canvas');c.width=size;c.height=size;const cx=c.getContext('2d',{willReadFrequently:true});cx.drawImage(sourceBitmap,0,0,size,size);const pixels=cx.getImageData(0,0,size,size).data;const mean=[.485,.456,.406],std=[.229,.224,.225],input=new Float32Array(3*size*size);for(let y=0;y<size;y++){for(let x=0;x<size;x++){const p=(y*size+x)*4;for(let ch=0;ch<3;ch++){input[ch*size*size+y*size+x]=((pixels[p+ch]/255)-mean[ch])/std[ch];}}}progress('runProgress',22);setStatus('runStatus','RUNNING ON DEVICE · WASM');const inputName=session.inputNames[0];const tensor=new ort.Tensor('float32',input,[1,3,size,size]);const feeds={[inputName]:tensor};const results=await session.run(feeds);progress('runProgress',78);const output=results[session.outputNames[0]];const raw=output.data;let min=Infinity,max=-Infinity;for(let i=0;i<raw.length;i++){const v=raw[i];if(v<min)min=v;if(v>max)max=v;}const range=max-min||1;const low=document.createElement('canvas');low.width=output.dims[3]||size;low.height=output.dims[2]||size;const lctx=low.getContext('2d');const im=lctx.createImageData(low.width,low.height);for(let i=0;i<raw.length&&i<low.width*low.height;i++){const v=Math.round(((raw[i]-min)/range)*255);const p=i*4;im.data[p]=im.data[p+1]=im.data[p+2]=v;im.data[p+3]=255;}lctx.putImageData(im,0,0);maskCanvas=document.createElement('canvas');maskCanvas.width=sourceBitmap.width;maskCanvas.height=sourceBitmap.height;const mx=maskCanvas.getContext('2d',{willReadFrequently:true});mx.drawImage(low,0,0,maskCanvas.width,maskCanvas.height);progress('runProgress',90);renderResult();const elapsed=((performance.now()-started)/1000).toFixed(1);$('timing').textContent='INFERENCE + COMPOSITE: '+elapsed+' s';setStatus('runStatus','INFERENCE COMPLETE',true);setStatus('maskStatus','MASK GENERATED',true);progress('runProgress',100);}catch(e){setStatus('runStatus','INFERENCE FAILED');$('timing').textContent=e.message;progress('runProgress',0);}finally{button.disabled=!session;}}
  $('run').addEventListener('click',run);$('threshold').addEventListener('input',()=>{$('thresholdValue').textContent=$('threshold').value;renderResult();});$('softness').addEventListener('input',()=>{$('softnessValue').textContent=$('softness').value;renderResult();});
  function save(canvas,name){if(!canvas)return;canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);},'image/png');}
  $('downloadPng').addEventListener('click',()=>save(outputCanvas,sourceName+'-foreground.png'));$('downloadMask').addEventListener('click',()=>save(maskCanvas,sourceName+'-mask.png'));
  $('reset').addEventListener('click',()=>{$('imageFile').value='';sourceImage=null;sourceBitmap?.close?.();sourceBitmap=null;maskCanvas=null;outputCanvas=null;$('sourcePreview').innerHTML='<div class="empty">Здесь появится исходное изображение</div><span class="cap">SOURCE / LOCAL</span>';$('resultPreview').innerHTML='<div class="empty">Здесь появится прозрачный PNG</div><span class="cap">FOREGROUND / ALPHA</span>';setStatus('imageStatus','NO IMAGE');setStatus('runStatus','INFERENCE NOT STARTED');setStatus('maskStatus','NO MASK');$('run').disabled=true;$('reset').disabled=true;$('downloadPng').disabled=true;$('downloadMask').disabled=true;progress('runProgress',0);});
})();
