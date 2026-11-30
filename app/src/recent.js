let dbPromise;
function database() {
  return dbPromise??=new Promise((resolve,reject)=>{
    const req=indexedDB.open('pocketplasmid-library',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('recent',{keyPath:'key'});
    req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
  });
}
export async function recentFiles() {
  const db=await database();
  return new Promise((resolve,reject)=>{
    const req=db.transaction('recent').objectStore('recent').getAll();
    req.onsuccess=()=>resolve(req.result.sort((a,b)=>b.time-a.time));
    req.onerror=()=>reject(req.error);
  });
}
export async function remember(record,bytes,paste) {
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('recent','readwrite'), store=tx.objectStore('recent');
    store.put({key:record.source_sha256+'|'+record.source_filename,name:record.source_filename,title:record.name,length:record.sequence_length,format:record.source_format,time:Date.now(),bytes,paste});
    const req=store.getAll(); req.onsuccess=()=>req.result.sort((a,b)=>b.time-a.time).slice(5).forEach(x=>store.delete(x.key));
    tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error); tx.onabort=()=>reject(tx.error);
  });
}

export async function clearRecentFiles(){
  const db=await database();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction('recent','readwrite');
    tx.objectStore('recent').clear();
    tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
}
