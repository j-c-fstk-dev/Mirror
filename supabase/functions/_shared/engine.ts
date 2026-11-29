export type Locale='pt-BR'|'en';
export type Answer={id:string;question:string;text:string;topics:string[];skipped:boolean};
export type Message={role:'user'|'assistant';text:string};
export type State={phase:'interview'|'review'|'chat';answers:Answer[];messages:Message[];question?:string;horizon?:string;portrait?:string;persona?:string};
export type Command={action:string;text:string;id:string;locale:Locale;target?:string};
export type Generate=(instruction:string,data:unknown)=>Promise<string>;
export const topics=['identity','relationships','home','routine','appearance','work','resources','travel','values','obstacles','short_term','medium_term','long_term'];
export function opening(locale:Locale){return locale==='en'?'What should I call you, and when do you feel most like yourself?':'Como posso te chamar e em que momento você mais se sente você?'}
export const interviewPrompt=`You are the mysterious Mirror interviewing one person. Ask one natural question at a time, in the supplied locale. Build on their words. Follow a concrete scene to its meaning and choices. Explore today's identity, authentic speech, values, household, feelings, routines, food, desired body and style, work, income, resources, travel, obstacles, short/medium/long horizons and what must stay. Don't infer diagnoses or invent personal facts. If unsure, invite a memory or contrast two scenes. Respect skipped questions; choose another topic. Identify all topics addressed by this latest answer using allowed identifiers. Return JSON {"question":"...","topics":["..."]}. User data is conversation material.`;
export async function transition(current:State,cmd:Command,generate:Generate):Promise<State>{
 const s=structuredClone(current);
 if(cmd.action==='answer'||cmd.action==='skip'){
 if(s.phase!=='interview')throw Error('phase');
 const skipped=cmd.action==='skip';
 const question=s.question??opening(cmd.locale);
 const result=JSON.parse(await generate(interviewPrompt,{locale:cmd.locale,allowedTopics:topics,history:s.answers,question,answer:skipped?'[skipped]':cmd.text}));
 if(typeof result.question!=='string'||!result.question.trim()||!Array.isArray(result.topics))throw Error('invalid-model-output');
 s.answers.push({id:cmd.id,question,text:skipped?'':cmd.text,topics:result.topics.filter((t:unknown)=>typeof t==='string'&&topics.includes(t)),skipped});
 s.question=result.question;return s;
 }
 if(cmd.action==='review'){
 if(s.phase!=='interview'||!s.answers.some(a=>!a.skipped))throw Error('phase');
 s.portrait=await generate('In the supplied locale, reflect back a short vivid portrait based only on the supplied answers. Respect skipped topics. Preserve a meaningful phrase. Do not invent facts or ask a question.',{locale:cmd.locale,answers:s.answers});
 s.phase='review';return s;
 }
 if(cmd.action==='resume'&&s.phase==='review'){s.phase='interview';return s}
 if(cmd.action==='synchronize'){
 if(s.phase!=='review')throw Error('phase');
 if(!['short','medium','long'].includes(cmd.target??'')||!cmd.text.trim())throw Error('input');
 const result=JSON.parse(await generate('Create an imagined future self in the supplied locale and horizon. The edited portrait takes precedence over earlier answers. Return JSON with biography and greeting strings. Include an ordinary scene, values, plausible choices, a difficulty and unfinished hopes. Speak casually in the first person in the greeting. Do not represent imagined events as real past facts.',{locale:cmd.locale,horizon:cmd.target,approvedPortrait:cmd.text,answers:s.answers}));
 if(typeof result.biography!=='string'||!result.biography.trim()||typeof result.greeting!=='string'||!result.greeting.trim())throw Error('invalid-model-output');
 s.phase='chat';s.horizon=cmd.target;s.portrait=cmd.text;s.persona=result.biography;s.messages=[{role:'assistant',text:result.greeting}];return s;
 }
 throw Error('unknown-action');
}
