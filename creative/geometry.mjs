import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Import only triangle geometry and UVs. Never resolve external dependencies.
// Reuse the current material and keep the physical dimensions unchanged.
export async function importShape(bytes,kind){
  if(bytes.byteLength>8*1024*1024)throw Error('Mô hình tối đa 8 MB.');
  let json;
  const view=new DataView(bytes);
  const binary=view.getUint32(0,true)===0x46546c67;
  const text=new TextDecoder().decode(binary?new Uint8Array(bytes,20,view.getUint32(12,true)):bytes);
  json=JSON.parse(text);
  if(json.asset?.version!=='2.0'||!json.meshes?.length||json.extensionsRequired?.length||json.skins?.length)
    throw Error('Cần mô hình tĩnh glTF 2.0, không dùng nén hoặc skin.');
  for(const buf of json.buffers||[]){
    if((buf.uri!==undefined&&!/^data:application\/(octet-stream|gltf-buffer);base64,/.test(buf.uri))||(!binary&&!buf.uri))throw Error('Hãy nhúng dữ liệu hình học trong một tệp.');
  }
  if((json.accessors||[]).some(a=>a.count>300000||a.sparse))throw Error('Mô hình quá phức tạp.');
  const loader=new GLTFLoader(new T.LoadingManager().setURLModifier(url=>{
    if(!url.startsWith('data:'))throw Error('Chỉ hỗ trợ dữ liệu nội bộ.');
    return url;
  }));
  // A loader plugin strips unused image references before materials are loaded.
  loader.register(parser=>({name:'StudioGeometry',beforeRoot(){
    const doc=parser.json;
    doc.materials=[];doc.textures=[];doc.images=[];doc.animations=[];
    for(const mesh of doc.meshes)for(const p of mesh.primitives)delete p.material;
  }}));
  const {scene}=await loader.parseAsync(bytes,'');
  scene.updateMatrixWorld(true);
  const parts=[];let vertices=0;
  scene.traverse(o=>{
    if(!o.isMesh)return;
    const original=o.geometry;
    vertices+=original.index?.count??original.attributes.position.count;
    if(vertices>(kind==='keys'?24000:180000))throw Error('Giảm số tam giác của mô hình.');
    const g=original.index?original.toNonIndexed():original.clone();
    g.applyMatrix4(o.matrixWorld);
    for(const a of Object.keys(g.attributes))if(!['position','normal','uv'].includes(a))g.deleteAttribute(a);
    if(!g.attributes.normal)g.computeVertexNormals();
    if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
    parts.push(g);
  });
  if(!parts.length)throw Error('Tệp không chứa lưới tam giác.');
  const g=mergeGeometries(parts);
  if(!g)throw Error('Các lưới có định dạng không tương thích.');
  g.center();g.computeBoundingSphere();g.computeBoundingBox();
  const size=g.boundingBox.getSize(new T.Vector3());
  if(!Number.isFinite(g.boundingSphere.radius)||Math.min(size.x,size.y,size.z)<1e-8)throw Error('Mô hình phải có đủ ba chiều.');
  if(kind==='ball'){
    const scale=.12/g.boundingSphere.radius;g.scale(scale,scale,scale);
  }else g.scale(1/size.x,1/size.y,1/size.z);
  return g;
}
