import type { Locale } from './main';
export function App({locale}:{locale:Locale}) {return <main><h1>Mirror</h1><p>{locale==='en'?'Meet your future self.':'Encontre seu eu do futuro.'}</p></main>}
