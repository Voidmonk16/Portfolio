
const BASE=new URL('../content/',import.meta.url);
let data=null,loading=null;

async function getJson(path){
  const r=await fetch(new URL(path,BASE));
  if(!r.ok)throw new Error(`content: could not load ${path} (${r.status})`);
  return r.json();
}
const optional=path=>getJson(path).catch(e=>{console.warn(e.message);return null});

export function loadContent(){
  if(data)return Promise.resolve(data);
  if(loading)return loading;
  loading=(async()=>{
    const index=await getJson('index.json');
    const names=index.folders.flatMap(f=>f.items).filter(i=>i.page!==false).map(i=>i.name);
    const items={};
    const [about,skills,contact]=await Promise.all([
      optional('about.json'),
      optional('skills.json'),
      optional('contact.json'),
      Promise.all(names.map(async n=>{items[n]=await getJson(`items/${n}.json`)}))
    ]);
    data={index,items,about,skills,contact};
    return data;
  })().catch(e=>{loading=null;throw e});
  return loading;
}

export const isLoaded=()=>!!data;
export const getIndex=()=>data?data.index:null;
export const getItem=name=>data?data.items[name]:undefined;
export const hasItem=name=>!!getItem(name);
export const getAbout=()=>data?data.about:null;
export const getSkills=()=>data?data.skills:null;
export const getContact=()=>data?data.contact:null;
