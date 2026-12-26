// Project-local library. No background persistence of user photos.
export async function library(operation,key,value){
  const db=await new Promise((resolve,reject)=>{
    const r=indexedDB.open('music-ball-studio',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('themes');
    r.onerror=()=>reject(r.error);
    r.onsuccess=()=>resolve(r.result);
  });
  try{
    return await new Promise((resolve,reject)=>{
      const t=db.transaction('themes',['get','list'].includes(operation)?'readonly':'readwrite');
      const store=t.objectStore('themes');
      const r=operation==='list'?store.getAllKeys():operation==='put'?store.put(value,key):operation==='get'?store.get(key):store.delete(key);
      t.oncomplete=()=>resolve(r.result);
      t.onabort=()=>reject(t.error||new Error('Thư viện bị gián đoạn.'));
    });
  }finally{db.close()}
}
