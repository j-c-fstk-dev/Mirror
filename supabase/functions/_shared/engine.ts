export type Locale='pt-BR'|'en';
export type Answer={id:string;question:string;text:string;topics:string[];skipped:boolean};
export type Message={role:'user'|'assistant';text:string};
export type State={phase:'interview'|'review'|'chat';answers:Answer[];messages:Message[];question?:string;horizon?:string;persona?:string};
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
 throw Error('unknown-action');
}
