(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const toast = (message) => { const el = $('#toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 2200); };
  const views = ['home','assistant','scripts','bookmarklets','weblab','games','utilities','settings'];
  const titles = {home:'Overview',assistant:'AI Assistant',scripts:'Script Studio',bookmarklets:'Bookmarklets',weblab:'Web Lab',games:'Games',utilities:'Utilities',settings:'Settings'};
  function showView(name) {
    if (!views.includes(name)) return;
    $$('.view').forEach(v => v.classList.toggle('active', v.id === `view-${name}`));
    $$('.nav-item[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === name));
    $('#crumb').textContent = titles[name]; $('#sidebar').classList.remove('open');
    window.scrollTo({top:0,behavior:'smooth'});
  }
  $$('[data-view]').forEach(b => b.addEventListener('click', () => showView(b.dataset.view)));
  $$('[data-go]').forEach(b => b.addEventListener('click', () => showView(b.dataset.go)));
  $('#menuBtn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));
  function setTheme(light) { document.body.classList.toggle('light', light); localStorage.setItem('bt-theme', light ? 'light' : 'dark'); }
  setTheme(localStorage.getItem('bt-theme') === 'light');
  $('#themeBtn').addEventListener('click', () => setTheme(!document.body.classList.contains('light')));
  $('#settingsTheme').addEventListener('click', () => { setTheme(!document.body.classList.contains('light')); toast('Appearance updated'); });
  $('#todayChip').textContent = new Intl.DateTimeFormat(undefined,{weekday:'short',month:'short',day:'numeric'}).format(new Date()).toUpperCase();

  // AI panel is deliberately local-only until a private backend is configured.
  $$('.prompt-chips button').forEach(b => b.addEventListener('click', () => { $('#assistantInput').value = b.dataset.prompt; $('#assistantInput').focus(); }));
  $('#organizeIdea').addEventListener('click', () => {
    const idea = $('#assistantInput').value.trim(); const out = $('#ideaOutput');
    if (!idea) { toast('Write an idea first'); return; }
    out.classList.remove('hidden'); out.textContent = `PROJECT IDEA\n${idea}\n\nSUGGESTED NEXT STEPS\n1. Define the smallest useful version.\n2. List the pages or components needed.\n3. Build one working feature at a time.\n4. Test on your target device.\n5. Improve based on what breaks.\n\nThis outline was generated locally; no AI service was contacted.`;
  });

  // Local snippet storage; code is never evaluated by this page.
  const storageKey = 'bt-snippets-v2';
  const getSnippets = () => { try { return JSON.parse(localStorage.getItem(storageKey) || '[]'); } catch { return []; } };
  function renderSnippets() {
    const list = $('#snippetList'), items = getSnippets(); $('#snippetCount').textContent = items.length;
    if (!items.length) { list.innerHTML = '<div class="empty-state">No saved snippets yet.<br>Save your first script to see it here.</div>'; return; }
    list.replaceChildren();
    items.forEach((item,index) => {
      const row = document.createElement('div'); row.className = 'snippet-item';
      const info = document.createElement('div'); const name = document.createElement('strong'); name.textContent = item.name; const date = document.createElement('small'); date.textContent = new Date(item.updated).toLocaleString(); info.append(name,date);
      const load = document.createElement('button'); load.textContent = 'Load'; load.addEventListener('click', () => { $('#snippetName').value=item.name; $('#codeEditor').value=item.code; $('#saveState').textContent='Loaded from saved snippets'; toast('Snippet loaded'); });
      const del = document.createElement('button'); del.textContent='Delete'; del.addEventListener('click', () => { const next=getSnippets(); next.splice(index,1); localStorage.setItem(storageKey,JSON.stringify(next)); renderSnippets(); toast('Snippet deleted'); });
      row.append(info,load,del); list.append(row);
    });
  }
  $('#saveCode').addEventListener('click', () => {
    const name=$('#snippetName').value.trim() || 'Untitled snippet'; const code=$('#codeEditor').value; const items=getSnippets();
    const existing=items.findIndex(x=>x.name===name); const item={name,code,updated:Date.now()}; if(existing>=0) items[existing]=item; else items.unshift(item);
    try { localStorage.setItem(storageKey,JSON.stringify(items)); $('#saveState').textContent='Saved just now'; renderSnippets(); toast('Snippet saved locally'); } catch { toast('Storage is full — delete older snippets'); }
  });
  $('#copyCode').addEventListener('click', async () => { try { await navigator.clipboard.writeText($('#codeEditor').value); toast('Code copied'); } catch { toast('Clipboard unavailable — select and copy the code'); } });
  renderSnippets();

  const bookmarklets = {
    page: "javascript:(()=>{const d={title:document.title,url:location.href,characters:document.body.innerText.length};alert('Page: '+d.title+'\\nURL: '+d.url+'\\nText characters: '+d.characters)})()",
    links: "javascript:(()=>{document.querySelectorAll('a').forEach(a=>{a.style.outline='2px solid #ff9d45';a.style.outlineOffset='2px'});alert('Outlined '+document.querySelectorAll('a').length+' links. Reload the page to reset.')})()",
    reading: "javascript:(()=>{document.querySelectorAll('p,li,article').forEach(e=>{e.style.fontSize='1.12em';e.style.lineHeight='1.8'});document.body.style.maxWidth='1100px';document.body.style.margin='auto'})()"
  };
  $$('.copy-bookmarklet').forEach(b => b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(bookmarklets[b.dataset.tool]); toast('Bookmarklet code copied'); } catch { toast('Clipboard unavailable'); } }));

  // Public, unauthenticated GET-only API tester. No arbitrary headers or credentials.
  $('#sendRequest').addEventListener('click', async () => {
    const urlText=$('#apiUrl').value.trim(), output=$('#apiResponse'), status=$('#requestStatus'), time=$('#requestTime');
    let url; try { url=new URL(urlText); if(url.protocol!=='https:') throw new Error('Use an HTTPS URL.'); } catch(e) { status.textContent='Invalid URL'; output.textContent=e.message || 'Enter a valid HTTPS URL.'; return; }
    if (url.username || url.password) { status.textContent='URL rejected'; output.textContent='URLs containing embedded usernames or passwords are not allowed.'; return; }
    status.textContent='Requesting…'; output.textContent='Waiting for server response…'; time.textContent=''; const start=performance.now();
    try {
      const response=await fetch(url.href,{method:'GET',mode:'cors',credentials:'omit',redirect:'follow',cache:'no-store'});
      const body=await response.text(); let formatted=body; try { formatted=JSON.stringify(JSON.parse(body),null,2); } catch {}
      output.textContent=formatted.slice(0,20000) + (formatted.length>20000?'\n… response truncated at 20,000 characters':'');
      status.textContent=`HTTP ${response.status} ${response.statusText}`; status.style.color=response.ok?'var(--green)':'var(--orange)'; time.textContent=`Completed in ${(performance.now()-start).toFixed(0)} ms · ${body.length} characters`;
    } catch (error) { output.textContent=`Request could not be read by this page.\n\n${error.message}\n\nPossible causes include CORS policy, network restrictions, DNS failure, or an unavailable endpoint. This message does not identify which cause occurred.`; status.textContent='Fetch failed'; status.style.color='var(--danger)'; time.textContent=`Stopped after ${(performance.now()-start).toFixed(0)} ms`; }
  });

  // Text counter.
  $('#textCounterInput').addEventListener('input', e => { const v=e.target.value; $('#charCount').textContent=v.length; $('#wordCount').textContent=(v.trim().match(/\S+/g)||[]).length; $('#lineCount').textContent=v.length?v.split(/\r\n|\r|\n/).length:0; });

  // Focus timer: interval exists only while running and is cleaned up on reset/end.
  let timerRemaining=300, timerId=null;
  const drawTimer=()=>$('#timerDisplay').textContent=`${String(Math.floor(timerRemaining/60)).padStart(2,'0')}:${String(timerRemaining%60).padStart(2,'0')}`;
  $('#timerStart').addEventListener('click', () => { if(timerId){clearInterval(timerId);timerId=null;$('#timerStart').textContent='Resume';$('#timerMessage').textContent='Paused.';return;} if(timerRemaining===0)timerRemaining=300; $('#timerStart').textContent='Pause';$('#timerMessage').textContent='Focus time.'; timerId=setInterval(()=>{timerRemaining--;drawTimer();if(timerRemaining<=0){clearInterval(timerId);timerId=null;$('#timerStart').textContent='Start again';$('#timerMessage').textContent='Session complete — nice work.';toast('Focus session complete');}},1000); });
  $('#timerReset').addEventListener('click',()=>{clearInterval(timerId);timerId=null;timerRemaining=300;drawTimer();$('#timerStart').textContent='Start';$('#timerMessage').textContent='Ready when you are.';});

  // Mini games.
  let gameCleanup=null;
  function openGame(title,content){if(gameCleanup){gameCleanup();gameCleanup=null;}$('#gameTitle').textContent=title;$('#gameContent').replaceChildren(content);$('#gameStage').classList.remove('hidden');$('#gameStage').scrollIntoView({behavior:'smooth',block:'nearest'});}
  $('#closeGame').addEventListener('click',()=>{if(gameCleanup){gameCleanup();gameCleanup=null;}$('#gameStage').classList.add('hidden');});
  $('#startMemory').addEventListener('click',()=>{
    const emojis=['✦','☾','◆','♣','●','▲','✿','⬟']; const deck=[...emojis,...emojis].sort(()=>Math.random()-.5); const board=document.createElement('div');board.className='memory-board';let first=null,lock=false,moves=0,matches=0;
    const counter=document.createElement('p');counter.className='muted';counter.style.textAlign='center';counter.textContent='Moves: 0 · Matches: 0';
    deck.forEach((symbol,index)=>{const tile=document.createElement('button');tile.className='memory-tile';tile.textContent='?';tile.setAttribute('aria-label','Hidden card');tile.addEventListener('click',()=>{if(lock||tile.classList.contains('revealed'))return;tile.textContent=symbol;tile.classList.add('revealed');tile.setAttribute('aria-label',symbol);if(!first){first={tile,symbol};return;}moves++;counter.textContent=`Moves: ${moves} · Matches: ${matches}`;if(first.symbol===symbol){matches++;first=null;counter.textContent=`Moves: ${moves} · Matches: ${matches}`;if(matches===8)counter.textContent+=` · Completed in ${moves} moves!`;}else{lock=true;const prior=first.tile;first=null;setTimeout(()=>{tile.textContent='?';prior.textContent='?';tile.classList.remove('revealed');prior.classList.remove('revealed');tile.setAttribute('aria-label','Hidden card');prior.setAttribute('aria-label','Hidden card');lock=false;},700);}});board.append(tile);});
    const wrap=document.createElement('div');wrap.append(counter,board);openGame('Memory Match',wrap);
  });
  $('#startClick').addEventListener('click',()=>{
    const wrap=document.createElement('div');wrap.className='click-area';const score=document.createElement('p');score.textContent='Score: 0';const info=document.createElement('p');info.className='muted';info.textContent='Press start, then click the target as many times as you can in 10 seconds.';const target=document.createElement('button');target.className='click-target';target.textContent='✧';target.disabled=true;const start=document.createElement('button');start.className='primary-btn';start.textContent='Start 10-second round';let count=0,remaining=10,interval=null;target.addEventListener('click',()=>{if(remaining>0){count++;score.textContent=`Score: ${count}`;target.style.transform=`rotate(${count*17%360}deg) scale(${1+(count%3)*.04})`;}});start.addEventListener('click',()=>{clearInterval(interval);count=0;remaining=10;score.textContent='Score: 0';info.textContent='Go!';target.disabled=false;start.disabled=true;interval=setInterval(()=>{remaining--;info.textContent=`Time remaining: ${remaining}s`;if(remaining<=0){clearInterval(interval);target.disabled=true;start.disabled=false;start.textContent='Play again';info.textContent=`Time! Final score: ${count}`;}},1000);});wrap.append(score,info,start,target);openGame('Quick Click',wrap);gameCleanup=()=>clearInterval(interval);
  });

  $('#clearData').addEventListener('click',()=>{if(confirm('Delete all locally saved snippets? This cannot be undone.')){localStorage.removeItem(storageKey);renderSnippets();toast('Saved snippets cleared');}});
})();
