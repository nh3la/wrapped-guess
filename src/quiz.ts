export type Kind = 'rank' | 'choice';
export type Category = { id: string; title: string; prompt: string; group: string; kind: Kind; hint?: string };
const rank = (id: string, title: string, prompt: string, hint?: string): Category => ({id,title,prompt,group:'Top lists',kind:'rank',hint});
const choice = (id: string, title: string, prompt: string, group = 'Listening stats', hint?: string): Category => ({id,title,prompt,group,kind:'choice',hint});
export const categories: Category[] = [
 rank('artists','Top artists','Rank my top artists.','Use the real ranking from Wrapped.'),
 rank('songs','Top songs','Rank my most-played songs.','Include artist names if songs have similar titles.'),
 rank('genres','Top genres','Rank my top music genres.'),
 rank('albums','Top albums','Rank my top albums.'),
 rank('playlists','Top playlists','Rank my most-played playlists.'),
 rank('podcasts','Top podcasts','Rank my favorite podcasts.'),
 rank('books','Top audiobooks (if available)','Rank my most-listened-to audiobooks.','Use your own listening records if Wrapped does not show a ranked list.'),
 choice('minutes','Total minutes','How many minutes did I listen?'),
 choice('age','Listening Age','What was my Listening Age?'),
 choice('genreCount','Genres explored','How many genres did I explore?'),
 choice('artistCount','Artists listened to','How many different artists did I listen to?','Listening stats','Use this only if you have the result.'),
 choice('songCount','Songs listened to','How many different songs did I listen to?','Listening stats','Use this only if you have the result.'),
 choice('songPlays','Top song plays','How many times did I play my #1 song?'),
 choice('artistMinutes','Top artist minutes','How many minutes did I spend listening to my #1 artist?'),
 choice('fan','Fan percentile / rank','Where did I rank among my top artist’s fans?','Listening stats','Example: Top 0.5% worldwide.'),
 choice('power','Listening Power','What was my #1 artist Listening Power score?'),
 choice('artistTracks','Artist tracks','How many distinct tracks by my #1 artist did I play?'),
 choice('artistDays','Artist listening days','On how many days did I listen to my #1 artist?'),
 choice('artistFirst','First artist stream','When did I first stream my #1 artist this year?','Listening stories'),
 choice('artistSong','Top artist’s top track','Which track by my #1 artist did I play most?','Listening stories'),
 choice('intro','Intro Track','What was the first song I streamed this year?','Listening stories'),
 choice('status','Sound Status','What was my Sound Status?','Listening stories','Copy the exact title from your Wrapped.'),
 choice('place','Listening Place','What place matched my music taste?','Listening stories'),
 choice('twin','Audio Twin country','Where was my Audio Twin from?','Listening stories'),
 choice('twinSong','Audio Twin song','What song did my Audio Twin recommend?','Listening stories'),
 choice('discovery','Top song discovery','When did I first discover my #1 song?','Listening stories'),
 choice('ageChange','Listening Age change','How did my Listening Age change since last year?','Listening stories'),
 choice('timeMachine','Time Machine','Which artist was my top artist in a past year?','Listening stories','Customize the question to specify the year.'),
 choice('bookTitle','Your Year as a Book','What book title described my year?','Audiobooks'),
 choice('bookCount','Audiobooks listened to','How many audiobooks did I listen to?','Audiobooks'),
 choice('pages','Audiobook pages','How many audiobook pages did I cover?','Audiobooks'),
 choice('bookGenre','Top audiobook genre','Which audiobook genre did I listen to most?','Audiobooks','Use this if available.'),
 choice('club','Listening club (past editions)','Which listening club did I belong to?','Past editions','For years with listening clubs.'),
 choice('biggestDay','Biggest listening day','When was my biggest listening day?','Past editions','If shown in your recap or available from your own records.'),
];
export type DraftQuestion = { id: string; title: string; prompt: string; kind: Kind; count: number; correct: string[]; decoys: string[] };
export type Question = { id: string; title: string; prompt: string; kind: Kind; options: string[]; answer: number[] };
export type Quiz = { v: 1; id: string; owner: string; year: number; questions: Question[] };
export type Draft = { owner: string; year: number; questions: DraftQuestion[] };
export const MAX_QUESTIONS = 40;
export const MAX_TEXT = 120;
export const newId = () => typeof globalThis.crypto?.randomUUID === 'function' ? globalThis.crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
export function makeDraft(c: Category): DraftQuestion {
 const count = c.kind === 'rank' ? 5 : 1;
 return {id:c.id,title:c.title,prompt:c.prompt,kind:c.kind,count,correct:Array(count).fill(''),decoys:Array(c.kind === 'rank' ? count : 3).fill('')};
}
export const DEFAULT_CATEGORY_IDS = ['artists','songs','genres','albums','minutes','age'] as const;
export function makeDefaultDraft(): Draft {
 return {owner:'',year:2026,questions:DEFAULT_CATEGORY_IDS.map(id=>makeDraft(categories.find(c=>c.id===id)!))};
}
export function resize(q: DraftQuestion, count: number): DraftQuestion {
 const n = q.kind === 'rank' ? Math.min(5,Math.max(1,count)) : 1;
 return {...q,count:n,correct:Array.from({length:n},(_,i)=>q.correct[i]??''),decoys:Array.from({length:q.kind==='rank'?n:3},(_,i)=>q.decoys[i]??'')};
}
const normalize = (s:string) => s.trim().normalize('NFKC').toLowerCase();
export function questionError(q: DraftQuestion): string | null {
 if (!q.title.trim() || !q.prompt.trim()) return 'Enter a title and question.';
 const all = [...q.correct,...q.decoys];
 if (all.some(x=>!x.trim())) return 'Fill every answer and extra option.';
 if (new Set(all.map(normalize)).size !== all.length) return 'All choices must be different.';
 return null;
}
export function shuffle<T>(items: T[]): T[] {
 const out = [...items];
 for (let i=out.length-1;i>0;i--) {const j=Math.floor(Math.random()*(i+1)); [out[i],out[j]]=[out[j],out[i]];}
 return out;
}
export function publish(draft: Draft): Quiz {
 if (!draft.owner.trim() || !Number.isInteger(draft.year) || draft.year<2016 || draft.year>2100 || !draft.questions.length || draft.questions.length>MAX_QUESTIONS) throw new Error('Enter a name, year and at least one question.');
 const questions = draft.questions.map(q=>{
  const error=questionError(q); if(error) throw new Error(`${q.title}: ${error}`);
  const answers=q.correct.map(s=>s.trim()); const options=shuffle([...answers,...q.decoys.map(s=>s.trim())]);
  return {id:q.id,title:q.title.trim(),prompt:q.prompt.trim(),kind:q.kind,options,answer:answers.map(s=>options.indexOf(s))};
 });
 const quiz: Quiz = {v:1,id:newId(),owner:draft.owner.trim(),year:draft.year,questions};
 if(!isQuiz(quiz)) throw new Error('Some quiz fields exceed their limits.');
 return quiz;
}
export function toDraft(q: Quiz): Draft {
 return {owner:q.owner,year:q.year,questions:q.questions.map(x=>({id:x.id,title:x.title,prompt:x.prompt,kind:x.kind,count:x.answer.length,correct:x.answer.map(i=>x.options[i]),decoys:x.options.filter((_,i)=>!x.answer.includes(i))}))};
}
export function score(q: Question, guess: number[]) {
 const exact=q.answer.filter((a,i)=>guess[i]===a).length;
 const included=q.answer.filter(a=>guess.includes(a)).length;
 const partial=q.kind==='rank'?included-exact:0;
 return {exact,partial,points:exact*2+partial,max:q.answer.length*2};
}
export function complete(q: Question, guess: number[]) {return guess.length===q.answer.length && new Set(guess).size===guess.length && guess.every(i=>Number.isInteger(i)&&i>=0&&i<q.options.length);}
export function isQuiz(value: unknown): value is Quiz {
 if(!value || typeof value!=='object') return false;
 const q=value as Quiz;
 const str=(x:unknown,max:number)=>typeof x==='string' && x.trim().length>0 && x.length<=max;
 if(q.v!==1 || !str(q.id,80) || !str(q.owner,50) || !Number.isInteger(q.year) || q.year<2016 || q.year>2100 || !Array.isArray(q.questions) || !q.questions.length || q.questions.length>MAX_QUESTIONS) return false;
 return q.questions.every(x=>{
  if(!x || !str(x.id,80) || !str(x.title,80) || !str(x.prompt,200) || !['rank','choice'].includes(x.kind) || !Array.isArray(x.options) || !Array.isArray(x.answer)) return false;
  const n=x.answer.length;
  if(x.kind==='rank'?(n<1||n>5||x.options.length!==2*n):(n!==1||x.options.length!==4)) return false;
  return x.options.every(o=>str(o,MAX_TEXT)) && new Set(x.options.map(normalize)).size===x.options.length && complete(x,x.answer);
 }) && new Set(q.questions.map(x=>x.id)).size===q.questions.length;
}
const LIMIT=250_000;
function base64(bytes: Uint8Array) {let raw=''; for(const byte of bytes) raw+=String.fromCharCode(byte); return btoa(raw).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
function unbase64(s:string) {return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),x=>x.charCodeAt(0));}
async function bounded(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
 const reader=stream.getReader(); const chunks:Uint8Array[]=[]; let size=0;
 try {while(true){const {done,value}=await reader.read(); if(done) break; size+=value.length;if(size>LIMIT){await reader.cancel();throw new Error('Quiz too large.');}chunks.push(value);}} finally {reader.releaseLock();}
 const data=new Uint8Array(size); let offset=0; for(const c of chunks){data.set(c,offset);offset+=c.length;} return data;
}
export async function encodeQuiz(quiz:Quiz):Promise<string> {
 if(!isQuiz(quiz)) throw new Error('Invalid quiz.');
 const bytes=new TextEncoder().encode(JSON.stringify(quiz));
 const plain='j.'+base64(bytes);
 if(typeof CompressionStream==='undefined') return plain;
 try {const zipped=await bounded(new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'))); const packed='g.'+base64(zipped); return packed.length<plain.length?packed:plain;}catch{return plain;}
}
export async function decodeQuiz(token:string):Promise<Quiz> {
 if(token.length>LIMIT || !/^[jg]\.[A-Za-z0-9_-]+$/.test(token)) throw new Error('Invalid quiz link.');
 let bytes=unbase64(token.slice(2));
 if(token.startsWith('g.')) bytes=await bounded(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')));
 const q:unknown=JSON.parse(new TextDecoder().decode(bytes)); if(!isQuiz(q)) throw new Error('Invalid quiz data.');return q;
}
export function makeLink(token:string) {return `${location.origin}${location.pathname}#quiz=${token}`;}
export function readLocal<T>(key:string,fallback:T):T {try{const value=localStorage.getItem(key);return value?JSON.parse(value) as T:fallback;}catch{return fallback;}}
export function writeLocal(key:string,value:unknown) {try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
