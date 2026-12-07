'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const file=$('file'), pin=$('pin'), check=$('check'), sample=$('sample'), clear=$('clear'), summary=$('summary'), preview=$('preview'), state=$('state'), out=$('export');
  const MAX=2*1024*1024, HEX=/^[a-f0-9]{64}$/;
  const EXAMPLE=JSON.stringify({example:true,description:'Synthetic illustration, not a native verifier report',declared_inputs:2,declared_outputs:1,exit_status:0},null,2)+'\n';
  let data=null, result=null, generation=0;
  function status(text,kind=''){state.textContent=text;state.dataset.kind=kind;}
  function rows(entries){summary.replaceChildren();for(const [key,value] of entries){const div=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=key;dd.textContent=String(value);div.append(dt,dd);summary.append(div);}}
  function reset(message='No file selected'){generation++;data=null;result=null;out.disabled=true;preview.textContent='Select a file or load the synthetic example.';rows([['Type','—'],['Digest comparison','—']]);status(message);check.disabled=!file.files.length;}
  function invalidate(){generation++;result=null;out.disabled=true;status('Inspect again to apply the new pin','warn');}
  function boundedInt(v){return Number.isSafeInteger(v)&&v>=0&&v<=1000000000;}
  function identify(v){
    if(!v||typeof v!=='object'||Array.isArray(v)) return [['Type','JSON value (unclassified)']];
    if(v.scope==='declared_local_observations_only'&&v.schema_version===1&&v.execution&&typeof v.execution==='object'){
      const e=v.execution, fields=[['Type','AssertRun-like manifest (unverified)'],['Schema','1']];
      if(['completed','timeout','interrupted','launch_error','observation_error'].includes(e.status)) fields.push(['Reported status',e.status]);
      if(Number.isInteger(e.returncode)&&e.returncode>=-255&&e.returncode<=255) fields.push(['Reported exit code',e.returncode]);
      if(boundedInt(e.duration_ms)) fields.push(['Reported duration (ms)',e.duration_ms]);
      return fields;
    }
    if([1,2,3].includes(v.schema)&&Array.isArray(v.rows)&&v.counts&&typeof v.counts==='object'&&boundedInt(v.count)){
      const fields=[['Type','AssertReason-like report (unverified)'],['Schema',v.schema],['Reported count',v.count]];
      for(const k of ['correct','incorrect','invalid','timeout','truncated','inference_error']) if(boundedInt(v.counts[k])) fields.push(['Reported '+k.replace('_',' '),v.counts[k]]);
      return fields;
    }
    return [['Type',v.example===true?'Synthetic/example JSON (self-reported marker)':'JSON object (unclassified)']];
  }
  async function inspect(bytes,synthetic=false){
    const token=++generation;result=null;out.disabled=true;preview.textContent='';rows([]);status('Inspecting…');
    try{
      if(bytes.byteLength>MAX||bytes.byteLength===0)throw Error('File must contain 1 byte to 2 MiB.');
      const expected=pin.value.trim();if(expected&&!HEX.test(expected))throw Error('Expected digest must be 64 lowercase hexadecimal characters.');
      const raw=new TextDecoder('utf-8',{fatal:true}).decode(bytes);let value;try{value=JSON.parse(raw);}catch{throw Error('Invalid JSON.');}
      if(!globalThis.crypto?.subtle)throw Error('SHA-256 requires HTTPS or a supported secure local browser context.');
      const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
      if(token!==generation)return;
      const comparison=!expected?'Not checked — no expected pin':digest===expected?'MATCH — file bytes only':'MISMATCH — file bytes differ';
      const fields=[...identify(value),['Bytes',bytes.byteLength],['SHA-256',digest],['Digest comparison',comparison],['Source',synthetic?'Built-in synthetic example':'Locally selected file']];
      if(expected)fields.push(['Supplied expected pin',expected]);
      rows(fields);preview.textContent=raw.slice(0,6000)+(raw.length>6000?'\n[Preview truncated]':'');
      status(expected?(digest===expected?'Digest matches':'Digest mismatch'):'Inspected · no pin',expected?(digest===expected?'match':'error'):'warn');
      result=fields;out.disabled=false;
    }catch(e){if(token!==generation)return;rows([['Inspection','Not completed']]);preview.textContent='';status(e.message||'Inspection failed','error');}
  }
  file.addEventListener('change',()=>{reset(file.files.length?'File ready':'No file selected');});
  pin.addEventListener('input',()=>{invalidate();if(data)check.disabled=false;});
  check.addEventListener('click',async()=>{
    const f=file.files[0];if(!f&&!data)return;
    const ticket=++generation;out.disabled=true;result=null;status('Reading…');
    try{if(f){if(f.size>MAX||f.size===0)throw Error('File must contain 1 byte to 2 MiB.');const b=await f.arrayBuffer();if(ticket!==generation)return;data={bytes:b,synthetic:false};}if(ticket===generation)await inspect(data.bytes,data.synthetic);}catch(e){if(ticket!==generation)return;rows([['Inspection','Not completed']]);preview.textContent='';status(e.message||'Read failed','error');}
  });
  sample.addEventListener('click',()=>{file.value='';reset();pin.value='';data={bytes:new TextEncoder().encode(EXAMPLE),synthetic:true};check.disabled=false;inspect(data.bytes,true);});
  clear.addEventListener('click',()=>{file.value='';pin.value='';reset();});
  out.addEventListener('click',()=>{if(!result)return;const text='Assert Studio — browser inspection summary\nUnverified evidence metadata; not native verification or attestation.\n'+result.map(([k,v])=>`${k}: ${v}`).join('\n')+'\n';const url=URL.createObjectURL(new Blob([text],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='assert-studio-inspection.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);});
})();
