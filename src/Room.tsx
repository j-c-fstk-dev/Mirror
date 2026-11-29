import {useEffect,useState} from 'react';
import {db} from './backend';
import type {Locale} from './main';
export function Room({locale}:{locale:Locale}){
 const [ready,setReady]=useState(false);
 useEffect(()=>{let live=true;async function load(){if(!db){location.replace('/enter');return}const {data,error}=await db.from('mirror_profiles').select('revision').maybeSingle();if(!live)return;if(error||!data){location.replace('/enter');return}setReady(true)}void load();return ()=>{live=false}},[]);
 return <main className="paper"><h1>Mirror</h1>{ready&&<button onClick={async()=>{await db?.auth.signOut();location.assign('/')}}>{locale==='en'?'Sign out':'Sair'}</button>}</main>
}
