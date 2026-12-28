'use strict';

// The shared views keep deep links readable even before JavaScript loads.
function createJournal({document,location,Markdown,entries,internal,main}) {
  const $=selector=>document.querySelector(selector);
  const offline=location.protocol==='file:';
  const sectionPath=section=>section==='blog'?'/posts':'/'+section;
  let intro;
  const sections={
    blog:{label:'글', empty:'아직 글이 없습니다.'},
    tags:{label:'태그',empty:'아직 태그가 없습니다.'},
    photo:{label:'사진', empty:'아직 사진이 없습니다.'},
    about:{label:'소개'}
  };
  function element(tag, text) {
    const node=document.createElement(tag);
    if (text!==undefined) node.textContent=text;
    return node;
  }

  function date(value) {
    const time=element('time',value.replaceAll('-','. ')+'.');
    time.dateTime=value;
    return time;
  }

  function photo(post, thumb=false) {
    const image=element('img');
    image.alt=thumb ? '' : post.title;
    if (thumb) image.loading='lazy';
    image.src=!offline && post.image.startsWith('./')?post.image.slice(1):post.image;
    return image;
  }

  const tagKey=value=>value.normalize('NFC').toLocaleLowerCase('ko');
  const tagSlug=name=>tagKey(name).replaceAll('~','~~').replaceAll('/','~s').replace(/^\.\.?$/,s=>'~d'.repeat(s.length));
  const tagPath=name=>'/tags/'+encodeURIComponent(tagSlug(name));
  const tags=new Map();
  for (const post of entries) if (post.section==='blog') {
    for (const name of post.tags||[]) {
      const key=tagKey(name);
      if (!tags.has(key)) tags.set(key,{name,posts:new Set()});
      tags.get(key).posts.add(post.id);
    }
  }
  const tagSlugs=new Map([...tags.values()].map(tag=>[tagSlug(tag.name),tag]));

  function tagLink(name,count) {
    const a=element('a','#'+name);
    internal(a,tagPath(name));
    if (count) a.append(element('small',' '+count+'편'));
    return a;
  }
  function tagIndex(tag,posts) {
    const list=element('div');
    list.className='tag-list';
    if (!tags.size) return index('tags',[]);
    const all=element('a','전체');
    internal(all,'/tags');
    if (!tag) all.setAttribute('aria-current','true');
    list.append(all);
    for (const item of [...tags.values()].sort((a,b)=>a.name.localeCompare(b.name,'ko'))) {
      const a=tagLink(item.name,item.posts.size);
      if (item===tag) a.setAttribute('aria-current','true');
      list.append(a);
    }
    main.append(list);
    index('blog',posts);
  }
  function excerpt(post) {
    const paragraphs=Markdown.parse(post.body).filter(p=>p.kind==='p').slice(0,2);
    const text=paragraphs.map(p=>p.texts[0]).join(' ')
      .replace(/!?\[([^\]]*)\]\([^)]+\)/g,'$1').replace(/[*~\x60]+/g,'').replace(/\s+/g,' ').trim();
    if(text.length<=165)return text;
    const start=text.slice(0,160);
    const sentence=start.match(/^(.{65,}[.!?])\s/);
    return sentence?sentence[1]:start.replace(/\s+\S*$/,'')+'…';
  }

  function index(section, posts) {
    if (!posts.length) {
      const empty=element('p',sections[section].empty);
      empty.className='empty';
      main.append(empty);
      return;
    }
    const gallery=section==='photo';
    const list=element('ul');
    list.className=gallery ? 'photos' : 'posts';
    for (const post of posts) {
      const row=element('li'), link=element('a');
      internal(link,sectionPath(section)+'/'+encodeURIComponent(post.id));
      const title=(post.draft?'[초안] ':'')+post.title;
      if (gallery) link.append(photo(post,true));
      link.append(element('span',title),date(post.date));
      const summary=gallery?'':excerpt(post);
      if (summary) link.append(element('p',summary));
      row.append(link);
      list.append(row);
    }
    main.append(list);
  }

  function detail(post,origin) {
    const tag=origin && findTag(origin.split('/')[2]);
    const article=element('article');
    const back=element('a',tag?'← #'+tag.name+' 글 목록':'← 목록');
    back.className='to-list';
    internal(back,origin || sectionPath(post.section));
    article.append(element('h1',(post.draft?'[초안] ':'')+post.title),date(post.date));
    if (post.section==='photo') article.append(photo(post));
    if (post.markdown) Markdown.render(article,post.body,post.assets,{document,location});
    else if (post.body) article.append(element('p',post.body));
    if (post.section==='blog'&&post.tags?.length) {
      const links=element('div');
      links.className='tag-list';
      for (const name of post.tags) links.append(tagLink(name));
      article.append(links);
    }
    article.append(back);
    main.append(article);
  }

  function about() {
    const block=element('section');
    block.className='about';
    const link=element('a');
    const picture=JSON.parse($('#profile-photo')?.textContent||'""');
    link.className='portrait';
    internal(link,'/desk');
    link.setAttribute('aria-label','jaegung94의 3D 책상 보기');
    link.title='책상 보기';
    if (picture==='./profile.jpeg' || /^data:image\/(?:jpeg|webp|png);base64,/i.test(picture)) {
      link.append(photo({title:'jaegung94의 프로필 사진',image:picture}));
    }
    const contact=element('p');
    contact.className='contact';
    const email=element('a','jaegung94@gmail.com');
    email.href='mailto:'+email.textContent;
    contact.append(element('span','궁금한 점은 '),email,element('span','으로 문의해 주세요.'));
    block.append(link,element('h1','안녕하세요 jaegung94입니다'),
      element('p','저는 직접 구축하고 테스트하는 것들을 좋아하며 새로운 기술과 기기를 써보는 것이 재미있는 사람입니다.'),
      contact);
    return block;
  }


  function findTag(part) {
    if (!part) return;
    try {
      const key=tagKey(decodeURIComponent(part));
      return tagSlugs.get(key)||tags.get(key);
    } catch { return; }
  }

  // Resolve legacy bookmarks and invalid paths before building any link.
  function resolvePath(raw) {
    const [name,part,legacyId]=raw.replace(/^\/+|\/+$/g,'').replace(/\/index\.html$/,'').split('/');
    if (name==='desk'||name==='about') return '/'+name;
    if (name==='tags') {
      const tag=findTag(part);
      if (legacyId && entries.some(p=>p.id===legacyId && p.section==='blog')) return '/posts/'+legacyId;
      return tag?tagPath(tag.name):'/tags';
    }
    const section=name==='photo'?'photo':'blog';
    const page=sectionPath(section);
    if (!['blog','posts','photo'].includes(name)) return '/posts';
    let id;
    try { id=decodeURIComponent(part||'').normalize('NFC'); } catch { return page; }
    return id && entries.some(p=>p.section===section && p.id===id)?page+'/'+encodeURIComponent(id):page;
  }

  function renderPage(section,id,origin){
    const tag=section==='tags'?findTag(id):undefined;
    const posts=entries.filter(post=>section==='tags'?post.section==='blog'&&(tag?tag.posts.has(post.id):post.tags?.length):
      post.section===section && (section==='blog'||section==='photo'))
      .sort((a,b)=>b.date.localeCompare(a.date));
    const post=section==='tags'||!id?null:posts.find(entry=>entry.id===decodeURIComponent(id));
    const label=sections[section].label;
    const title=post ? post.title : tag?'#'+tag.name:(section==='blog' ? '' : label);
    main.setAttribute('aria-label',label);
    main.replaceChildren();
    if (post) detail(post,section==='blog'?origin:undefined);
    else if (section==='tags') tagIndex(tag,posts);
    else if (section==='about') main.append(intro ??= about());
    else index(section,posts);
    return {title,label,description:post ? excerpt(post) : ''};
  }
  return {resolvePath,renderPage};
}

if(typeof module!=='undefined')module.exports=createJournal;
else (() => {
  const $=selector=>document.querySelector(selector);
  const journal=$('.journal'), desk=$('.desk-page'), main=$('.entries');
  const nav=$('.site-nav'), masthead=$('.masthead'), settings=$('.settings');
  const siteTitle='jaegung94.dev';
  const sectionPath=section=>section==='blog'?'/posts':'/'+section;
  const offline=location.protocol==='file:';
  const tree=offline && document.querySelector('base');
  const root=tree ? new URL('.',document.baseURI) : null;
  const localPage=offline && document.body.dataset.localPage;
  const entries=window.siteEntries||JSON.parse($('#blog-content').textContent);
  const positions=new Map();
  let controls, current, currentOrigin, returnTo, returnOrigin;

  // Regular anchors still work with middle-click, copying and "open in new tab".
  // Standalone downloaded HTML cannot change its own filesystem path.
  function href(path) {
    if (!offline) return path;
    if (localPage) return new URL(path.slice(1).replace('/','-')+'.html',root).href;
    if (tree) return new URL(path.slice(1)+'/index.html',root).href;
    return '?page='+path;
  }
  function internal(link,path) {
    link.dataset.path=path;
    link.href=href(path);
    return link;
  }
  for (const link of [$('.wordmark'),...nav.children]) internal(link,link.getAttribute('href'));

  const {resolvePath,renderPage}=createJournal({document,location,Markdown,entries,internal,main});

  function readLocation() {
    const start=sectionPath(document.body.dataset.start);
    if (location.hash) return location.hash.slice(1);
    if (localPage) return localPage;
    if (tree) return location.pathname.slice(root.pathname.length);
    if (offline) return location.search.match(/[?&]page=([^&]+)/)?.[1] || start;
    if (/^\/(?:index|jaegung94\.\w+|my-setup)\.html$/.test(location.pathname)) return start;
    return location.pathname;
  }

  function navigate(path,context={}) {
    if (path===current) return;
    if (offline) {
      // File browsers limit pushState to the same file. Carry return information
      // only when changing files, without exposing it in the hosted links.
      const url=new URL(href(path),location.href);
      for (const key of ['previous','origin']) {
        if (context[key]) url.search+=(url.search?'&':'?')+key+'='+encodeURIComponent(context[key]);
      }
      location.assign(url.href);
      return;
    }
    history.pushState(context,'',path);
    route();
  }

  function route() {
    const raw=readLocation();
    const path=resolvePath(raw);
    const [,key,id]=path.split('/');
    const section=key==='posts'?'blog':key;
    const isDesk=key==='desk';
    const context={...history.state};
    if (offline) {
      const query=new URLSearchParams(location.search);
      for (const key of ['previous','origin']) if (query.has(key)) context[key]=query.get(key);
    }
    const oldTag=location.hash && raw.match(/^\/?tags\/([^/]*)\/[^/]+$/);
    if (oldTag) context.origin=resolvePath('/tags/'+oldTag[1]);
    const origin=typeof context.origin==='string' && /^\/tags(?:\/|$)/.test(context.origin)
      ? resolvePath(context.origin) : undefined;
    if (offline && location.hash) {
      location.replace(href(path));
      return;
    }
    // Keep the return destination in this history entry after opening a local file.
    if (offline && /[?&](?:previous|origin)=/.test(location.search)) {
      try { history.replaceState(context,'',href(path)); }
      catch { /* File browsers that restrict URL changes still retain the return link. */ }
    }
    if (!offline && (location.pathname!==path || location.hash)) {
      history.replaceState(context,'',path+location.search);
    }
    const navFocus=nav.contains(document.activeElement) && document.activeElement;
    if (current) positions.set(current,window.scrollY);
    for (const link of nav.children) {
      if (link.dataset.path===sectionPath(section)) link.setAttribute('aria-current','page');
      else link.removeAttribute('aria-current');
    }
    journal.hidden=isDesk;
    desk.hidden=!isDesk;
    if (isDesk) {
      settings.before(nav);
      document.title='책상 · '+siteTitle;
      controls ??= initDesk(buildDesk(),()=>navigate(returnTo,{origin:returnOrigin}));
      const previous=typeof context.previous==='string'?resolvePath(context.previous):'/posts';
      returnTo=previous==='/desk'?'/posts':previous;
      returnOrigin=origin;
      controls.enter();
    } else {
      if (current==='/desk') controls.leave();
      if (nav.parentNode!==masthead) masthead.append(nav);
      document.documentElement.dataset.theme='day';
      $('meta[name=theme-color]').content='#fff';
      const {title}=renderPage(section,id,origin);
      document.title=title ? title+' · '+siteTitle : siteTitle;
    }
    current=path;
    currentOrigin=origin;
    if (navFocus && document.activeElement!==navFocus) navFocus.focus({preventScroll:true});
    window.scrollTo(0,positions.get(current)||0);
  }

  document.addEventListener('click',event=>{
    if (event.defaultPrevented || event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link=event.target.closest('a[data-path]');
    if (!link || link.target || link.hasAttribute('download')) return;
    event.preventDefault();
    const path=link.dataset.path;
    const context={};
    if (path==='/desk') {
      if (current!=='/posts') context.previous=current;
      if (currentOrigin) context.origin=currentOrigin;
    } else if (path.startsWith('/posts/') && /^\/tags(?:\/|$)/.test(current)) {
      context.origin=current;
    }
    navigate(path,context);
  });
  if (!offline) {
    history.scrollRestoration='manual';
    window.addEventListener('popstate',route);
  }
  window.addEventListener('hashchange',()=>{if(location.hash) route()});
  route();
})();
