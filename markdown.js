'use strict';

// Build and browser use the same tokenizer. Only text and explicit DOM nodes are
// rendered, never raw HTML from an article.
const Markdown = (() => {
  const fence=/^ {0,3}(`{3,}|~{3,})\s*([\w.+#-]*)\s*$/;
  const heading=/^ {0,3}(#{1,6})\s+(.+)/;
  const bullet=/^\s*([-*+]|\d+\.)\s+(.+)/;
  const quote=/^>\s?(.*)/;
  const divider=/^ {0,3}(?:-{3,}|\*{3,})\s*$/;
  const separator=/^\|?\s*:?-{3,}:?\s*(?:\|\s*:?-{3,}:?\s*)+\|?$/;
  const cells=line=>line.trim().replace(/^\||\|$/g,'').split('|').map(c=>c.trim());
  const token=/(!?\[([^\]\n]*)\]\(([^)\n]+)\)|`([^`\n]+)`|\*\*([^*\n]+)\*\*|\*([^*\n]+)\*|~~([^~\n]+)~~)/g;

  // The local export embeds only referenced images. Explicitly reject paths
  // outside content/images and unsupported formats.
  function imagePath(value) {
    const name=value.trim().replace(/^(?:\.\.\/images\/|\.?\/?images\/)/,'').normalize('NFC');
    if (!/^[\p{L}\p{N}_-][\p{L}\p{N}_. -]*\.(?:jpe?g|png|webp|gif)$/iu.test(name)) return null;
    return name;
  }

  function parse(body) {
    const lines=body.replace(/\r\n?/g,'\n').split('\n');
    const blocks=[];
    let i=0;
    while(i<lines.length){
      const line=lines[i++];
      if(!line.trim()) continue;
      if (/^\s*<!--/.test(line)) {
        while(!lines[i-1].includes('-->') && i<lines.length) i++;
        continue;
      }
      let m=fence.exec(line);
      if(m){
        const end=new RegExp('^ {0,3}'+m[1][0]+'{'+m[1].length+',}\\s*$');
        const code=[];
        while(i<lines.length && !end.test(lines[i])) code.push(lines[i++]);
        i++;
        blocks.push({kind:'pre',code:code.join('\n'),language:m[2]});
      } else if ((m=heading.exec(line))) {
        blocks.push({kind:'h'+Math.max(2,m[1].length),texts:[m[2]]});
      } else if (divider.test(line)) {
        blocks.push({kind:'hr'});
      } else if ((m=bullet.exec(line))) {
        const ordered=/\d/.test(m[1]),texts=[m[2]];
        while(i<lines.length && (m=bullet.exec(lines[i])) && /\d/.test(m[1])===ordered){
          texts.push(m[2]); i++;
        }
        blocks.push({kind:ordered?'ol':'ul',texts});
      } else if (quote.test(line)) {
        const quoted=[line.replace(quote,'$1')];
        while(i<lines.length && quote.test(lines[i])) quoted.push(lines[i++].replace(quote,'$1'));
        blocks.push({kind:'blockquote',texts:[quoted.join('\n')]});
      } else if (line.includes('|') && separator.test(lines[i]||'')) {
        const rows=[cells(line)];
        const align=cells(lines[i++]).map(s=>s.endsWith(':')?(s.startsWith(':')?'center':'right'):'left');
        while(i<lines.length && lines[i].includes('|')) rows.push(cells(lines[i++]));
        blocks.push({kind:'table',rows,align,texts:rows.flat()});
      } else {
        const text=[line];
        while(i<lines.length && lines[i].trim() &&
          ![fence,heading,bullet,quote,divider,/^\s*<!--/].some(re=>re.test(lines[i]))) text.push(lines[i++]);
        blocks.push({kind:'p',texts:[text.join('\n')]});
      }
    }
    return blocks;
  }

  function images(body) {
    const files=new Set();
    for(const {texts} of parse(body)) for(const text of texts||[]) {
      for(const [raw,,,ref] of text.matchAll(token)) {
        if(!raw.startsWith('![')) continue;
        const name=imagePath(ref);
        if(!name) throw Error('본문 이미지 경로를 확인해 주세요. '+ref);
        files.add(name);
      }
    }
    return files;
  }

  // Show simple Mermaid sequences as a narrow, readable message flow.
  // Unsupported syntax falls back to the unmodified code block.
  function sequence(code,node) {
    const lines=code.trim().split('\n').map(s=>s.trim()).filter(Boolean);
    if(lines.shift()!=='sequenceDiagram')return;
    const names=new Map(), flow=node('figure');
    flow.className='sequence';
    let branch=false, messages=0;
    for(const line of lines){
      const actor=line.match(/^participant (\w+) as (.+)$/);
      if(actor){names.set(actor[1],actor[2]);continue}
      const condition=line.match(/^(alt|else) (.+)$/);
      if(condition){
        if((condition[1]==='else')!==branch)return;
        branch=true;
        flow.append(node('strong',condition[2]));
        continue;
      }
      if(line==='end'&&branch){branch=false;continue}
      const msg=line.match(/^(\w+)(--?>>)(\w+):\s*(.+)$/);
      if(!msg || !names.has(msg[1]) || !names.has(msg[3]))return;
      const row=node('div');
      const source=names.get(msg[1]), target=names.get(msg[3]);
      const direction=msg[1]===msg[3]?source+' ↻':source+' → '+target;
      row.append(node('span',direction),node('span',msg[4]));
      flow.append(row);
      messages++;
    }
    if(messages&&!branch)return flow;
  }

  function render(article,body,assets={},{document,location}=globalThis) {
    const node=(tag,text)=>{
      const el=document.createElement(tag);
      if(text!==undefined) el.textContent=text;
      return el;
    };
    function inline(parent,text){
      let pos=0;
      for(const m of text.matchAll(token)) {
        const [raw,,label,url,code,strong,em,del]=m;
        if(m.index>pos) parent.append(text.slice(pos,m.index));
        if(url && raw.startsWith('!')) {
          const name=imagePath(url), image=node('img');
          if(name && Object.hasOwn(assets,name)) {
            const source=assets[name];
            image.src=location.protocol!=='file:' && source.startsWith('./')?source.slice(1):source;
            image.alt=label; image.loading='lazy'; parent.append(image);
          } else parent.append(label);
        } else if(url) {
          if(/^(?:https?:\/\/|mailto:)/i.test(url.trim())) {
            const link=node('a',label);
            link.href=url.trim(); link.rel='noopener noreferrer'; parent.append(link);
          } else parent.append(label);
        } else {
          parent.append(node(code?'code':strong?'strong':em?'em':'del',code||strong||em||del));
        }
        pos=m.index+raw.length;
      }
      if(pos<text.length) parent.append(text.slice(pos));
    }
    const block=node('div');
    block.className='markdown';
    for(const part of parse(body)){
      if(part.kind==='pre' && part.language==='mermaid'){
        const flow=sequence(part.code,node);
        if(flow){block.append(flow);continue}
      }
      const el=node(part.kind);
      if(part.kind==='pre'){
        const code=node('code',part.code);
        if(part.language)code.className='language-'+part.language;
        el.append(code);
      } else if(part.kind==='table'){
        for(const [i,row] of part.rows.entries()){
          const tr=node('tr');
          for(const [j,text] of row.entries()){
            const cell=node(i===0?'th':'td');
            if(part.align[j] && part.align[j]!=='left')cell.className='align-'+part.align[j];
            inline(cell,text); tr.append(cell);
          }
          el.append(tr);
        }
      } else if(part.kind==='ul'||part.kind==='ol'){
        for(const text of part.texts){
          const li=node('li'); inline(li,text); el.append(li);
        }
      } else if(part.texts) inline(el,part.texts[0]);
      block.append(el);
    }
    article.append(block);
  }
  return {parse,render,images,imagePath};
})();
if(typeof module!=='undefined') module.exports=Markdown;
