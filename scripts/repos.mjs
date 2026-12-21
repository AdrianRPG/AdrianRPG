import {writeFile,readFile} from 'node:fs/promises';
const data=[];
if(process.argv[2]){
  data.push(...JSON.parse((await readFile(process.argv[2],'utf8')).replace(/^\uFEFF/,'')));
}else{
  for(let page=1;;page++){
    const response=await fetch('https://api.github.com/users/AdrianRPG/repos?per_page=100&type=owner&page='+page,{headers:{Accept:'application/vnd.github+json','User-Agent':'AdrianRPG-profile'}});
    if(!response.ok) throw Error('GitHub API '+response.status);
    const items=await response.json();
    data.push(...items);
    if(items.length<100) break;
  }
}
const repos=data.filter(r=>!r.private&&!r.fork&&r.name!=='AdrianRPG'&&r.owner.login==='AdrianRPG');
if(!repos.length) throw Error('No public repositories found');
const totals=new Map();
for(const r of repos){
 const lang=r.language||'Unclassified';
 totals.set(lang,1+(totals.get(lang)||0));
}
const colors=['#67edcd','#ffaf73','#91bcff','#ccadfc','#91a9bb'];
const sorted=[...totals].sort(([a,x],[b,y])=>x===y?a.localeCompare(b):y-x);
const list=sorted.filter(([k])=>k!=='Unclassified');
let rows=list.slice(0,4);
if(list.length>4)rows.push(['Other',list.slice(4).reduce((x,t)=>x+t[1],0)]);
if(totals.has('Unclassified'))rows.push(['Unclassified',totals.get('Unclassified')]);
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const stamp=new Date().toISOString().slice(0,10);
const height=108+Math.ceil(rows.length/3)*40;
let x=32;
let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 '+height+'" width="1000" height="'+height+'"><title>Public non-fork repositories excluding profile, grouped by GitHub primary language</title><rect width="100%" height="100%" rx="18" fill="#0a2031"/><g font-family="Arial, sans-serif" fill="#e9f7ff" font-size="22"><text x="32" y="42" font-weight="bold">'+repos.length+' public repos by primary language</text><text x="967" y="42" text-anchor="end" fill="#b4d5e5" font-size="18">'+stamp+' UTC</text>';
rows.forEach(([key,n],i)=>{
 const color=key==='Unclassified'?'#7897ad':colors[i],w=936*n/repos.length;
 const left=33+(i%3)*314,top=110+Math.floor(i/3)*40;
 svg+='<rect x="'+x+'" y="63" width="'+(w-3)+'" height="12" rx="4" fill="'+color+'"/><circle cx="'+(left+7)+'" cy="'+(top-6)+'" r="6" fill="'+color+'"/><text x="'+(left+25)+'" y="'+top+'">'+escape(key)+' · '+n+'</text>';
 x+=w;
});
await writeFile('assets/repositories.svg',svg+'</g></svg>\n');
console.log(repos.length,rows);
