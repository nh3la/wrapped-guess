import { useEffect, useState, type ReactNode } from 'react';
import { categories, makeDraft, makeDefaultDraft, DEFAULT_CATEGORY_IDS, resize, questionError, publish, toDraft, score, complete, encodeQuiz, decodeQuiz, makeLink, readLocal, writeLocal, newId, MAX_TEXT, MAX_QUESTIONS, type Draft, type DraftQuestion, type Quiz, type Question, type Kind } from './quiz';

type Screen = 'home' | 'editor' | 'share' | 'play' | 'results';
type Saved = { id:string; token:string };
const DRAFT_KEY='wrapped-guess-draft-v2', SAVED_KEY='wrapped-guess-links-v1';
function initialDraft():Draft {
 const current=readLocal<Draft|null>(DRAFT_KEY,null);
 if(current)return current;
 const previous=readLocal<Draft|null>('wrapped-guess-draft-v1',null);
 return previous&&(previous.owner.trim()||previous.questions.length||previous.year!==2026)?previous:makeDefaultDraft();
}
const scrollTop=()=>window.scrollTo({top:0,behavior:'auto'});
function Button({children,onClick,secondary=false,disabled=false}:{children:ReactNode;onClick:()=>void;secondary?:boolean;disabled?:boolean}) {return <button type="button" className={`button ${secondary?'secondary':''}`} onClick={onClick} disabled={disabled}>{children}</button>}
async function copyText(value:string) {if(navigator.clipboard?.writeText){try{await navigator.clipboard.writeText(value);return true;}catch{/* fallback */}}const el=document.createElement('textarea');el.value=value;el.style.position='fixed';el.style.opacity='0';document.body.append(el);el.select();let ok=false;try{ok=document.execCommand('copy');}catch{/* manual */}el.remove();return ok;}
function Progress({value,max}:{value:number;max:number}) {return <div className="progress" role="progressbar" aria-label="Quiz progress" aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}><span style={{width:`${value/max*100}%`}}/></div>}
function App(){
 const [screen,setScreen]=useState<Screen>('home');
 const [quiz,setQuiz]=useState<Quiz|null>(null);
 const [token,setToken]=useState('');
 const [loading,setLoading]=useState(true);
 const [linkError,setLinkError]=useState('');
 const [draft,setDraft]=useState<Draft>(initialDraft);
 const [saved,setSaved]=useState<Saved[]>(()=>readLocal(SAVED_KEY,[]));
 const [guesses,setGuesses]=useState<number[][]>([]);
 const [step,setStep]=useState(0);
 const [player,setPlayer]=useState('');
 const [notice,setNotice]=useState('');
 const [busy,setBusy]=useState(false);
 const own=!!quiz&&saved.some(s=>s.id===quiz.id&&s.token===token);
 function go(next:Screen){setScreen(next);setNotice('');scrollTop();}
 useEffect(()=>{let version=0;async function load(){const current=++version;setLoading(true);setLinkError('');setScreen('home');const hash=location.hash;const raw=hash.startsWith('#quiz=')?hash.slice(6):'';try{const q=raw?await decodeQuiz(raw):null;if(current!==version)return;setQuiz(q);setToken(raw);}catch{if(current!==version)return;setQuiz(null);setToken('');setLinkError('This quiz link is invalid, incomplete or unsupported. Ask your friend to send the full link.');}finally{if(current===version)setLoading(false);}}void load();window.addEventListener('hashchange',load);return()=>{version++;window.removeEventListener('hashchange',load);};},[]);
 useEffect(()=>{writeLocal(DRAFT_KEY,draft);},[draft]);
 function startOwn(fresh=false){if(fresh){setDraft(makeDefaultDraft());}else if(quiz&&own){setDraft(toDraft(quiz));}go('editor');}
 function clearLink(){history.replaceState(null,'',location.pathname+location.search);setQuiz(null);setToken('');setLinkError('');go('home');}
 async function openSaved(item:Saved){try{const q=await decodeQuiz(item.token);history.replaceState(null,'',makeLink(item.token));setQuiz(q);setToken(item.token);go('share');}catch{setNotice('Could not open this saved quiz.');}}
 async function create(){if(busy)return;setBusy(true);setNotice('');try{const q=publish(draft);const t=await encodeQuiz(q);const next=[{id:q.id,token:t},...saved].slice(0,12);setSaved(next);const stored=writeLocal(SAVED_KEY,next);history.replaceState(null,'',makeLink(t));setQuiz(q);setToken(t);go('share');if(!stored)setNotice('Browser storage is unavailable. Keep a copy of your link.');}catch(e){setNotice(e instanceof Error?e.message:'Could not create quiz.');}finally{setBusy(false);}}
 function play(q:Quiz){setGuesses(q.questions.map(()=>[]));setStep(0);setPlayer('');go('play');}
 async function demo(){setBusy(true);try{const q=publish({owner:'Alex (demo)',year:2026,questions:[{...makeDraft(categories[0]),correct:['SZA','Drake','The Weeknd','Bad Bunny','Billie Eilish'],decoys:['Kendrick Lamar','Ariana Grande','Frank Ocean','Djo','Taylor Swift']},{...makeDraft(categories.find(c=>c.id==='minutes')!),correct:['42,500'],decoys:['19,000','31,200','70,000']}]});const t=await encodeQuiz(q);setQuiz(q);setToken(t);history.replaceState(null,'',makeLink(t));go('home');}finally{setBusy(false);}}
 const shareUrl=token?makeLink(token):'';
 const copy=async(text:string,msg:string)=>setNotice(await copyText(text)?msg:'Copy failed. Select and copy the text manually.');
 return <div className="shell"><header className="header"><button className="brand" onClick={()=>go('home')} aria-label="Wrapped Guess homepage"><span className="brand-icon">↗</span><span>wrapped<span className="brand-accent">guess.</span></span></button><span className="tag">THE YEAR IN MUSIC / {quiz?.year??draft.year}</span></header>
 <main>
 {loading?<section className="panel"><p>Opening your quiz…</p></section>:null}
 {!loading&&screen==='home'&&<>
 <section className="hero"><div className="hero-content"><span className="eyebrow">{quiz?'YOU’VE GOT A CHALLENGE':'THE ANNUAL FRIEND CHECK'}</span><h1>{quiz?<>{quiz.owner}’s<br/><em>{quiz.year} Wrapped.</em></>:<>Know my<br/><em>music taste?</em></>}</h1><p>{quiz?'Think you know what I had on repeat? Prove it.':'Turn your Spotify Wrapped into a quiz and see which friend really knows your taste.'}</p>{quiz&&<div className="chips"><span>{quiz.questions.length} questions</span><span>{quiz.questions.reduce((s,q)=>s+q.answer.length*2,0)} possible points</span></div>}</div><div className="record-art" aria-hidden="true"><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="disc"><div className="disc-label"><b>W</b><span>REPLAY<br/>THE YEAR</span></div></div><span className="spark">✳</span><span className="art-caption">SIDE A / SIDE B</span></div></section>
 {linkError&&<p className="notice error" role="alert">{linkError}</p>}
 <h2 className="section-heading">Who are you?</h2><div className="role-grid"><button className="role creator" onClick={()=>quiz&&own?go('share'):startOwn(!!quiz)}><span className="role-top">01 <span>✎</span></span><strong>I'm the creator</strong><span>{quiz&&own?'Manage and share your quiz.':'Enter my Wrapped results and create my link.'}</span><span className="role-arrow">Get started ↗</span></button><button className="role friend" disabled={!quiz} onClick={()=>quiz&&play(quiz)}><span className="role-top">02 <span>♫</span></span><strong>I'm a friend</strong><span>{quiz?'Guess the answers and find out your score.':'Open a friend’s personal quiz link to play.'}</span><span className="role-arrow">{quiz?'Let’s play ↗':'Quiz link required'}</span></button></div>
 {!quiz&&<div className="home-extras"><Button secondary disabled={busy} onClick={()=>void demo()}>Try a demo quiz</Button>{saved[0]&&<Button secondary onClick={()=>void openSaved(saved[0])}>Open my latest quiz</Button>}</div>}
 {quiz&&!own&&<p className="muted small">Creating your own quiz will not change your friend’s original link.</p>}
 </>}
 {!loading&&screen==='editor'&&<Editor draft={draft} setDraft={setDraft} busy={busy} notice={notice} onPublish={()=>void create()} onBack={()=>go('home')}/>}
 {!loading&&screen==='share'&&quiz&&<section className="panel share-panel"><div className="eyebrow">READY TO PLAY</div><h1>Your link is live<span className="accent">.</span></h1><p>Send this same link to all your friends. No account or app needed.</p><div className="chips"><span>{quiz.owner}</span><span>{quiz.year}</span><span>{quiz.questions.length} questions</span></div><label htmlFor="share-url">Your personal quiz link</label><textarea id="share-url" className="share-url" readOnly value={shareUrl} onFocus={e=>e.currentTarget.select()}/>{shareUrl.length>2000&&<p className="muted small">This link is long ({shareUrl.length.toLocaleString()} characters). Some messaging apps may truncate it; use a service that preserves the full link, or make a shorter quiz.</p>}<div className="actions"><Button onClick={()=>void copy(shareUrl,'Link copied!')}>Copy link ↗</Button><Button secondary onClick={()=>go('home')}>Open quiz homepage</Button></div><div className="actions"><Button secondary onClick={()=>startOwn()}>Edit quiz / create updated link</Button><Button secondary onClick={()=>play(quiz)}>Preview as a friend</Button><Button secondary onClick={clearLink}>New homepage</Button></div><p className="muted small">Edits create a new link; the old link still works with the old answers. Your link contains the quiz data, including answers, so only share information you are comfortable sharing.</p></section>}
 {!loading&&screen==='play'&&quiz&&<section className="panel play-panel"><div className="topline"><span className="eyebrow">{quiz.owner} / {quiz.year}</span><span className="muted">{step+1} / {quiz.questions.length}</span></div><Progress value={step+1} max={quiz.questions.length}/>{step===0&&<label className="player-field">Your name (optional)<input value={player} maxLength={50} placeholder="What should we call you?" onChange={e=>setPlayer(e.target.value)}/></label>}
 <PlayQuestion key={`${quiz.id}-${step}`} q={quiz.questions[step]} guess={guesses[step]??[]} onChange={g=>setGuesses(prev=>prev.map((x,i)=>i===step?g:x))}/><div className="actions between"><Button secondary onClick={()=>step?setStep(s=>s-1):go('home')}>← Back</Button><Button disabled={!complete(quiz.questions[step],guesses[step]??[])} onClick={()=>{if(step+1<quiz.questions.length){setStep(s=>s+1);scrollTop();}else go('results');}}>{step+1===quiz.questions.length?'Reveal my score ↗':'Next question →'}</Button></div></section>}
 {!loading&&screen==='results'&&quiz&&<Results quiz={quiz} guesses={guesses} player={player} onCopy={s=>void copy(s,'Score copied! Send it to your friend.')} onRetry={()=>play(quiz)} onNew={()=>{clearLink();startOwn(true);}}/>}
 {notice&&screen!=='editor'&&<p className="notice" role="status">{notice}</p>}
 </main><footer><span>WRAPPED GUESS / INDEPENDENT FAN PROJECT</span><span>Not affiliated with Spotify.</span></footer></div>
}
function Editor({draft,setDraft,busy,notice,onPublish,onBack}:{draft:Draft;setDraft:(d:Draft)=>void;busy:boolean;notice:string;onPublish:()=>void;onBack:()=>void}){
 const [picker,setPicker]=useState('');
 const [filter,setFilter]=useState('All');
 const [expanded,setExpanded]=useState<string|null>(()=>draft.questions[0]?.id??null);
 const update=(q:DraftQuestion)=>setDraft({...draft,questions:draft.questions.map(x=>x.id===q.id?q:x)});
 function add(q:DraftQuestion){if(draft.questions.length>=MAX_QUESTIONS)return;setDraft({...draft,questions:[...draft.questions,q]});setExpanded(q.id);setPicker('');}
 function addCustom(kind:Kind){add(makeDraft({id:newId(),title:'Custom question',prompt:'',group:'Custom',kind}));}
 const available=categories.filter(c=>!draft.questions.some(q=>q.id===c.id));
 const invalid=draft.questions.filter(q=>questionError(q)).length;
 const groups=['All',...new Set(categories.map(c=>c.group))];
 return <section className="editor"><div className="panel intro"><button className="text-button" onClick={onBack}>← Homepage</button><span className="eyebrow">SIDE A / CREATE</span><h1>Make your quiz<span className="accent">.</span></h1><p>Enter your real Wrapped results and believable wrong answers. We’ll shuffle the options for your friends.</p><div className="field-grid"><label>Your display name<input value={draft.owner} maxLength={50} onChange={e=>setDraft({...draft,owner:e.target.value})} placeholder="e.g. Alex"/></label><label>Wrapped year<input type="number" min={2016} max={2100} value={draft.year||''} onChange={e=>setDraft({...draft,year:Number(e.target.value)})}/></label></div></div>
 <section className="panel"><div className="topline"><h2>Choose your categories</h2><span className="muted small">{draft.questions.length}/{MAX_QUESTIONS}</span></div><p className="muted">Six popular categories are included in new quizzes. Remove any category you don’t want using its × Remove button, or add more below. Ranked lists use 5 real answers and 5 decoys by default.</p><div className="filters">{groups.map(g=><button className={filter===g?'active':''} key={g} onClick={()=>{setFilter(g);setPicker('');}}>{g}</button>)}</div><div className="add-row"><select aria-label="Choose a category" value={picker} onChange={e=>setPicker(e.target.value)}><option value="">Select a question…</option>{available.filter(c=>filter==='All'||c.group===filter).map(c=><option key={c.id} value={c.id}>{c.title} · {c.kind==='rank'?'Ranking':'Multiple choice'}</option>)}</select><Button disabled={!picker||draft.questions.length>=MAX_QUESTIONS} onClick={()=>{const c=available.find(c=>c.id===picker);if(c)add(makeDraft(c));}}>+ Add</Button></div><div className="quick-add">{available.filter(c=>DEFAULT_CATEGORY_IDS.some(id=>id===c.id)).map(c=><button key={c.id} onClick={()=>add(makeDraft(c))} disabled={draft.questions.length>=MAX_QUESTIONS}>+ {c.title}</button>)}</div><div className="actions"><Button secondary disabled={draft.questions.length>=MAX_QUESTIONS} onClick={()=>addCustom('choice')}>+ Custom multiple choice</Button><Button secondary disabled={draft.questions.length>=MAX_QUESTIONS} onClick={()=>addCustom('rank')}>+ Custom ranking</Button></div></section>
 {draft.questions.map((q,i)=>{const err=questionError(q);const opened=expanded===q.id;return <section className="panel question-editor" key={q.id}><div className="question-head"><button className="accordion" aria-expanded={opened} onClick={()=>setExpanded(opened?null:q.id)}><span className="question-number">{String(i+1).padStart(2,'0')}</span><span><strong>{q.title||'Untitled question'}</strong><small>{q.kind==='rank'?`Rank ${q.count} of ${2*q.count}`:'Choose 1 of 4'} · {err?'Needs answers':'Ready'}</small></span><span className="chevron">{opened?'−':'+'}</span></button><button className="remove" type="button" title={`Remove ${q.title}`} aria-label={`Remove ${q.title}`} onClick={()=>{setDraft({...draft,questions:draft.questions.filter(x=>x.id!==q.id)});if(opened)setExpanded(null);}}><span aria-hidden="true" className="remove-x">×</span><span>Remove</span></button></div>{opened&&<div className="question-fields"><label>Category title<input maxLength={80} value={q.title} onChange={e=>update({...q,title:e.target.value})}/></label><label>Question shown to friends<input maxLength={200} value={q.prompt} onChange={e=>update({...q,prompt:e.target.value})} placeholder="What should your friends guess?"/></label>{categories.find(c=>c.id===q.id)?.hint&&<p className="muted small">{categories.find(c=>c.id===q.id)?.hint}</p>}{q.kind==='rank'&&<label>Number of ranked results<select value={q.count} onChange={e=>update(resize(q,Number(e.target.value)))}>{[1,2,3,4,5].map(n=><option key={n} value={n}>Top {n} · {n*2} choices</option>)}</select></label>}<div className="answer-columns"><div><h3 className="correct-heading">✓ Real answers {q.kind==='rank'?'(in order)':''}</h3>{q.correct.map((v,j)=><label className="option-field" key={j}><span>{q.kind==='rank'?`#${j+1}`:'✓'}</span><input aria-label={`Correct answer ${j+1}`} maxLength={MAX_TEXT} placeholder={q.kind==='rank'?`Actual #${j+1}`:'Actual result'} value={v} onChange={e=>update({...q,correct:q.correct.map((x,k)=>k===j?e.target.value:x)})}/></label>)}</div><div><h3 className="decoy-heading">+ Wrong answers</h3>{q.decoys.map((v,j)=><label className="option-field" key={j}><span>{j+1}</span><input aria-label={`Wrong answer ${j+1}`} maxLength={MAX_TEXT} placeholder={`Decoy ${j+1}`} value={v} onChange={e=>update({...q,decoys:q.decoys.map((x,k)=>k===j?e.target.value:x)})}/></label>)}</div></div>{err&&<p className="small muted">{err}</p>}</div>}</section>})}
 <section className="panel publish"><div><h2>Ready to share?</h2><p className="muted">{draft.questions.length-invalid} of {draft.questions.length} questions ready. Draft saves on this browser.</p></div>{notice&&<p className="notice error" role="alert">{notice}</p>}<Button disabled={busy||!draft.owner.trim()||!draft.questions.length||!!invalid||!Number.isInteger(draft.year)||draft.year<2016||draft.year>2100} onClick={onPublish}>{busy?'Creating link…':'Create my personal link ↗'}</Button></section></section>
}
function PlayQuestion({q,guess,onChange}:{q:Question;guess:number[];onChange:(a:number[])=>void}){
 const ranked=q.kind==='rank';const n=q.answer.length;
 function select(i:number){if(!ranked){onChange([i]);return;}if(guess.includes(i)){onChange(guess.filter(x=>x!==i));return;}if(guess.length<n)onChange([...guess,i]);}
 function move(i:number,delta:number){const next=[...guess];[next[i],next[i+delta]]=[next[i+delta],next[i]];onChange(next);}
 return <div className="play-question"><span className="eyebrow">{q.title}</span><h1>{q.prompt}</h1><p className="muted">{ranked?`Tap ${n} options in your predicted order. Tap again to remove or use the arrows to rearrange.`:'Choose one answer.'}</p>{ranked&&<div className="rank-list" aria-label="Your ranking">{Array.from({length:n},(_,i)=><div key={i} className={`rank-slot ${guess[i]!==undefined?'filled':''}`}><span className="rank-num">#{i+1}</span><strong>{guess[i]===undefined?'Choose an option':q.options[guess[i]]}</strong>{guess[i]!==undefined&&<div className="rank-controls"><button aria-label={`Move rank ${i+1} up`} disabled={i===0} onClick={()=>move(i,-1)}>↑</button><button aria-label={`Move rank ${i+1} down`} disabled={i===guess.length-1} onClick={()=>move(i,1)}>↓</button><button aria-label={`Remove rank ${i+1}`} onClick={()=>onChange(guess.filter((_,j)=>i!==j))}>×</button></div>}</div>)}</div>}<div className="option-grid">{q.options.map((v,i)=>{const pos=guess.indexOf(i);return <button className={`choice ${pos>=0?'selected':''}`} key={i} aria-pressed={pos>=0} disabled={ranked&&guess.length===n&&pos<0} onClick={()=>select(i)}><span>{v}</span><span className="choice-mark">{pos>=0?(ranked?`#${pos+1}`:'✓'):'+'}</span></button>})}</div>{ranked&&<p className="muted small">{guess.length}/{n} selected · 2 points for an exact rank, 1 for a correct item in the wrong rank.</p>}</div>
}
function Results({quiz,guesses,player,onCopy,onRetry,onNew}:{quiz:Quiz;guesses:number[][];player:string;onCopy:(s:string)=>void;onRetry:()=>void;onNew:()=>void}){
 const [showAnswers,setShowAnswers]=useState(false);
 const [showFeedback,setShowFeedback]=useState(false);
 const scores=quiz.questions.map((q,i)=>score(q,guesses[i]??[]));
 const total=scores.reduce((a,s)=>a+s.points,0);
 const max=scores.reduce((a,s)=>a+s.max,0);
 const percent=Math.round(total/max*100);
 const verdict=percent===100?'Music soulmate':percent>=80?'Certified superfan':percent>=60?'On the same wavelength':percent>=40?'Getting warmer':'Time for a listening session';
 const message=`${player.trim()||'I'} scored ${total}/${max} (${percent}%) on ${quiz.owner}’s ${quiz.year} Wrapped Guess! ${verdict}.\n${location.href}`;
 return <>
  <section className="result-hero">
   <span className="eyebrow">SIDE B / THE REVEAL</span><h1>{verdict}<span className="accent">.</span></h1>
   <div className="score-ring" style={{background:`conic-gradient(var(--lime) ${percent}%, #393348 0)`}}><div><strong>{percent}%</strong><span>{total} / {max} points</span></div></div>
   <p>{player.trim()?`${player.trim()}, you`:'You'} know {quiz.owner}’s music taste {percent>=80?'really well!':'a little better now.'}</p>
   <div className="actions center"><Button onClick={()=>onCopy(message)}>Copy score to share ↗</Button><Button secondary onClick={onRetry}>Play again</Button></div>
  </section>
  <section className="panel result-reveal">
   <h2>Review your quiz</h2>
   <p className="muted">Reveal the real answers or check how your guesses did. You can turn each view on or off separately.</p>
   <div className="actions reveal-actions">
    <button type="button" className={`button ${showAnswers?'reveal-active':'secondary'}`} aria-pressed={showAnswers} onClick={()=>setShowAnswers(v=>!v)}>{showAnswers?'Hide answers':'Show answers'}</button>
    <button type="button" className={`button ${showFeedback?'reveal-active':'secondary'}`} aria-pressed={showFeedback} onClick={()=>setShowFeedback(v=>!v)}>{showFeedback?'Hide right / wrong':'Show right / wrong'}</button>
   </div>
   {showFeedback&&<div className="feedback-legend"><span className="feedback-right">✓ Correct</span><span className="feedback-partial">≈ Correct item, wrong rank</span><span className="feedback-wrong">× Incorrect</span></div>}
  </section>
  {(showAnswers||showFeedback)&&<div className="review-details">
   {quiz.questions.map((q,i)=><section className="panel result-question" key={q.id}>
    <div className="topline"><h2>{q.title}</h2>{showFeedback&&<span className="score-chip">{scores[i].points}/{scores[i].max} pts</span>}</div>
    <div className={`result-columns ${showAnswers&&showFeedback?'':'single-column'}`}>
     {showAnswers&&<div><h3>Correct answers</h3>{q.answer.map((a,j)=><div className="result-line" key={a}><span>{q.kind==='rank'?`#${j+1}`:'•'}</span>{q.options[a]}</div>)}</div>}
     {showFeedback&&<div><h3>Your guesses</h3>{(guesses[i]??[]).map((a,j)=>{
      const status=a===q.answer[j]?'right':q.kind==='rank'&&q.answer.includes(a)?'partial':'wrong';
      const label=status==='right'?'Correct':status==='partial'?'Correct item, wrong rank':'Incorrect';
      return <div className={`result-line feedback-line ${status}`} key={a}><span aria-hidden="true">{status==='right'?'✓':status==='partial'?'≈':'×'}</span><div><div>{q.kind==='rank'?`#${j+1} `:''}{q.options[a]}</div><small className="feedback-label">{label}</small></div></div>;
     })}</div>}
    </div>
   </section>)}
  </div>}
  <div className="panel"><h2>Your turn.</h2><p>Make your own Wrapped quiz and challenge your friends.</p><Button onClick={onNew}>Create my quiz ↗</Button></div>
 </>
}
export default App;
