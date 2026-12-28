'use strict';

(function () {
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

  function node(tag, text) {
    const el = document.createElement(tag);
    if (text !== undefined) el.textContent = text;
    return el;
  }

  for (const block of document.querySelectorAll('.language-mermaid')) {
    const diagram = sequence(block.textContent, node);
    if (diagram) (block.closest('pre') || block).replaceWith(diagram);
  }
})();
