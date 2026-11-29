/** Match complete authored lines first, then the longest authored fragments around live values. */
interface PhraseNode { children:Map<string,PhraseNode>; english?:string }
const newNode=():PhraseNode=>({children:new Map()});
const words=/[\p{L}\p{M}\p{N}_]+|[^\s]/gu;
export function englishTranslator(catalog:Record<string,string>){
  const phrases=newNode(),exact=new Map<string,string>(),cache=new Map<string,string>();
  for(const [key,value] of Object.entries(catalog)){
    const normalized=key.toLowerCase().replace(/\s+/gu,' ').trim();
    exact.set(normalized,value);
    let node=phrases;
    for(const token of normalized.match(words)??[]){
      let child=node.children.get(token);
      if(!child){child=newNode();node.children.set(token,child);}
      node=child;
    }
    node.english=value;
  }
  function casing(source:string,result:string){
    return source.length>1&&/[A-Z]/.test(source)&&source===source.toUpperCase()?result.toUpperCase():result;
  }
  function line(input:string):string{
    const raw=input.trim(),single=exact.get(raw.toLowerCase().replace(/\s+/gu,' '));
    if(single!==undefined)return input.replace(raw,()=>casing(raw,single));
    // A live HUD prefix can sit next to a complete, edited sentence. Keep a
    // short fragment such as "· tanda terima" from swallowing its first words.
    const sections=input.split(/(\s+·\s+)/u);
    if(sections.length>1&&sections.some((s,i)=>i%2===0&&exact.has(s.trim().toLowerCase())&&s.trim().split(/\s+/u).length>=3)){
      return sections.map((s,i)=>i%2?s:line(s)).join('');
    }
    const tokens=[...input.matchAll(words)];
    let output='',end=0;
    for(let i=0;i<tokens.length;i++){
      const start=tokens[i].index!;
      let node:PhraseNode|undefined=phrases,best=-1,en='';
      for(let j=i;j<tokens.length;j++){
        node=node.children.get(tokens[j][0].toLowerCase());
        if(!node)break;
        if(node.english!==undefined){best=j;en=node.english;}
      }
      if(best<0)continue;
      const until=tokens[best].index!+tokens[best][0].length;
      output+=input.slice(end,start)+casing(input.slice(start,until),en);
      end=until;i=best;
    }
    return output+input.slice(end);
  }
  return function translate(input:string):string{
    if(!input||!/[A-Za-z]/.test(input))return input;
    const known=cache.get(input);if(known!==undefined)return known;
    const result=input.split('\n').map(line).join('\n')
      .replace(/\bRp\s*(\d{1,3}(?:\.\d{3})+)(?!\d|[.,]\d)/gi,(_,amount:string)=>'Rp '+amount.replace(/\./g,','));
    if(cache.size>=3000)cache.clear();
    cache.set(input,result);return result;
  };
}

const attributes=['aria-label','aria-description','aria-valuetext','placeholder','title','alt'];
const skip='script,style,code,kbd,svg defs,[translate="no"],[contenteditable="true"]';
/** Keep the source locale in saves, puzzle logic, action IDs and player input. */
export function translateInterface(translate:(value:string)=>string){
  const rendered=new WeakMap<Text,string>();
  const renderedAttributes=new WeakMap<Element,Map<string,string>>();
  function attribute(el:Element,key:string){
    const original=el.getAttribute(key);if(!original)return;
    let known=renderedAttributes.get(el);
    if(known?.get(key)===original)return;
    if(!known){known=new Map();renderedAttributes.set(el,known);}
    const result=translate(original);known.set(key,result);
    if(result!==original)el.setAttribute(key,result);
  }
  function text(node:Text){
    if(rendered.get(node)===node.data||!node.data.trim())return;
    const result=translate(node.data);
    if(result!==node.data){
      const p=node.parentElement;
      if(p instanceof HTMLOptionElement&&!p.hasAttribute('value'))p.value=p.text;
      node.data=result;
    }
    rendered.set(node,result);
  }
  function scan(node:Node){
    const parent=node instanceof Element?node:node.parentElement;
    if(!parent||parent.closest(skip))return;
    if(node instanceof Text){if(!parent.closest('textarea'))text(node);return;}
    if(node instanceof Element){
      for(const key of attributes)attribute(node,key);
      if(!(node instanceof HTMLTextAreaElement))for(const child of node.childNodes)scan(child);
    }
  }
  scan(document.body);
  const observer=new MutationObserver(records=>{
    const roots=new Set<Node>(),changed=new Map<Element,Set<string>>();
    for(const record of records){
      if(record.type==='childList'){for(const node of record.addedNodes)roots.add(node);}
      else if(record.type==='characterData')roots.add(record.target);
      else if(record.target instanceof Element&&record.attributeName){
        let keys=changed.get(record.target);if(!keys){keys=new Set();changed.set(record.target,keys);}
        keys.add(record.attributeName);
      }
    }
    for(const n of roots){
      if(!n.isConnected)continue;
      let p=n.parentNode;while(p&&!roots.has(p))p=p.parentNode;
      if(!p)scan(n);
    }
    for(const [el,keys] of changed)if(el.isConnected&&!el.closest(skip))for(const k of keys)attribute(el,k);
  });
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes});
}
