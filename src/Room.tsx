import {useCallback,useEffect,useRef,useState} from 'react';
import {db} from './backend';
import {opening,type State} from '../supabase/functions/_shared/engine';
import type {Locale} from './main';
export function Room({locale}:{locale:Locale}){
 const en=locale==='en';
 const [row,show]=useState<{state:State;revision:number}|null>(null),[text,edit]=useState(''),[busy,wait]=useState(false),[error,report]=useState('');
 const pending=useRef<{signature:string;id:string}|null>(null);
 const load=useCallback(async()=>{
 if(!db){location.replace('/enter');return}
 const {data:{session}}=await db.auth.getSession();
 if(!session){location.replace('/enter');return}
 const {data,error}=await db.from('mirror_profiles').select('state,revision').maybeSingle();
 if(error){report('load');return}
 if(!data){location.replace('/enter');return}show(data);
 },[]);
 useEffect(()=>{void load()},[load]);
 async function send(action:string,value=text,target?:string){
 if(!db||!row||busy)return;
 const signature=JSON.stringify([action,value,target,row.revision,locale]);
 if(pending.current?.signature!==signature)pending.current={signature,id:crypto.randomUUID()};
 wait(true);report('');
 try{
 const {data,error}=await db.functions.invoke('mirror',{body:{action,text:value,target,id:pending.current.id,revision:row.revision,locale}});
 if(error){const body=await error.context?.json?.().catch(()=>null);if(body?.error==='revision')await load();throw Error(body?.error??'network')}
 show(data);edit('');pending.current=null;
 }catch(e){report(e instanceof Error?e.message:'network')}finally{wait(false)}
 }
 const state=row?.state;
 const [horizon,choose]=useState('medium');
 const [portrait,revise]=useState('');
 useEffect(()=>{revise(state?.portrait??'')},[state?.portrait]);
 useEffect(()=>{if(state?.phase==='chat'&&location.pathname==='/mirror')history.replaceState(null,'','/chat')},[state?.phase]);
 return <main className="paper"><h1>{en?'The mirror':'O espelho'}</h1>
 {error&&<p role="alert">{error==='provider-unconfigured'?(en?'The server still needs its Z.ai key.':'O servidor ainda precisa da chave Z.ai.'):(en?'Could not complete. Your draft is here. Try again.':'Não foi possível concluir. Seu rascunho está aqui. Tente novamente.')} {!row&&<button onClick={load}>↻</button>}</p>}
 {!row&&!error&&<p role="status">{en?'Opening…':'Abrindo…'}</p>}
 {state?.phase==='interview'&&<><div className="prompt"><span>✧</span><p>{state.question??opening(locale)}</p></div><form onSubmit={e=>{e.preventDefault();void send('answer')}}><label>{en?'Your answer':'Sua resposta'}<textarea required maxLength={6000} value={text} onChange={e=>edit(e.target.value)}/></label><button disabled={busy||!text.trim()}>{en?'Answer':'Responder'}</button></form><div className="actions"><button disabled={busy} onClick={()=>send('skip','')}>{en?'Skip':'Pular'}</button><button disabled={busy||!state.answers.some(a=>!a.skipped)} onClick={()=>send('review','')}>{en?'Review my portrait':'Revisar meu retrato'}</button><a href="/">{en?'Pause':'Pausar'}</a></div></>}
 {state?.phase==='review'&&<section><h2>{en?'Your portrait':'Seu retrato'}</h2><label>{en?'What did the mirror miss? Edit your portrait.':'O que o espelho deixou de fora? Edite seu retrato.'}<textarea maxLength={6000} value={portrait} onChange={e=>revise(e.target.value)}/></label><label>{en?'Which future?':'Qual futuro?'} <select value={horizon} onChange={e=>choose(e.target.value)}>{['short','medium','long'].map((v,i)=><option key={v} value={v}>{(en?['Near future','Medium term','Long term']:['Curto prazo','Médio prazo','Longo prazo'])[i]}</option>)}</select></label><div className="actions"><button disabled={busy||!portrait.trim()} onClick={()=>send('synchronize',portrait,horizon)}>{en?'Synchronize':'Sincronizar'}</button><button disabled={busy} onClick={()=>send('resume','')}>{en?'Keep exploring':'Continuar entrevista'}</button></div></section>}
 {state?.phase==='chat'&&<section>{state.messages.map((m,i)=><p key={i}>{m.text}</p>)}</section>}
 {busy&&<p role="status">{en?'The mist stirs…':'A névoa se move…'}</p>}
 {row&&<button disabled={busy} onClick={async()=>{await db?.auth.signOut();location.assign('/')}}>{en?'Sign out':'Sair da conta'}</button>}</main>
}
