import test from 'node:test';
import assert from 'node:assert/strict';
import { categories, makeDraft, makeDefaultDraft, publish, score, complete, encodeQuiz, decodeQuiz, toDraft, questionError, resize, isQuiz } from '../src/quiz.ts';
const rank={...makeDraft(categories[0]),correct:['SZA','藤井 風','Beyoncé','Drake','Djo'],decoys:['A','B','C','D','E']};
const choice={...makeDraft(categories.find(c=>c.id==='minutes')!),correct:['42,500'],decoys:['10,000','20,000','80,000']};
const quiz=publish({owner:'音楽 🎶',year:2026,questions:[rank,choice]});
test('rank has ten distinct shuffled choices and correct order',()=>{const q=quiz.questions[0];assert.equal(q.options.length,10);assert.deepEqual(q.answer.map(i=>q.options[i]),rank.correct);assert.equal(new Set(q.options).size,10);});
test('exact, partial, and wrong guesses are scored correctly',()=>{const q=quiz.questions[0];assert.equal(score(q,q.answer).points,10);const [a,b,c,d,e]=q.answer;assert.equal(score(q,[b,a,c,d,e]).points,8);assert.equal(score(q,q.options.map((_,i)=>i).filter(i=>!q.answer.includes(i))).points,0);assert.equal(score(quiz.questions[1],quiz.questions[1].answer).points,2);});
test('duplicate answers and incomplete selections are rejected',()=>{assert.ok(questionError({...rank,decoys:['sza','B','C','D','E']}));assert.equal(complete(quiz.questions[0],[1,1,2,3,4]),false);assert.equal(complete(quiz.questions[0],quiz.questions[0].answer),true);assert.equal(isQuiz({...quiz,questions:[quiz.questions[0],quiz.questions[0]]}),false);});
test('share link preserves Unicode and correct answers',async()=>{const token=await encodeQuiz(quiz);assert.deepEqual(await decodeQuiz(token),quiz);await assert.rejects(decodeQuiz('bad'));});
test('reopening creator draft keeps real answers and decoys',()=>{const draft=toDraft(quiz);assert.deepEqual(draft.questions[0].correct,rank.correct);assert.deepEqual([...draft.questions[0].decoys].sort(),[...rank.decoys].sort());assert.equal(resize(rank,3).decoys.length,3);});

test('new quizzes start with the six common categories, independent of other drafts',()=>{const d=makeDefaultDraft();assert.deepEqual(d.questions.map(q=>q.id),['artists','songs','genres','albums','minutes','age']);assert.deepEqual(d.questions.map(q=>q.correct.length),[5,5,5,5,1,1]);assert.deepEqual(d.questions.map(q=>q.decoys.length),[5,5,5,5,3,3]);d.questions[0].correct[0]='SZA';assert.equal(makeDefaultDraft().questions[0].correct[0],'');});
