import {useContext,useMemo,useRef,type ReactNode} from 'react';
import {UNSAFE_NavigationContext,useLocation,type Navigator} from 'react-router-dom';
import {sweepPage} from './liquid-glass/glass-sweep';

export default function PageTransitions({children}:{children:ReactNode}) {
  const context=useContext(UNSAFE_NavigationContext);
  const location=useLocation();
  const current=useRef(location);
  current.current=location;
  const generation=useRef(0);
  const value=useMemo(()=>{
    const navigator=context.navigator;
    const push:Navigator['push']=(to,state,options)=>{
      const start=current.current;
      const id=++generation.current;
      const change=()=>{
        if(id===generation.current && current.current.key===start.key) navigator.push(to,state,options);
      };
      const destination=new URL(typeof to==='string'?to:(to.pathname || start.pathname)+(to.search || ''), window.location.origin+start.pathname);
      const samePage=destination.pathname===start.pathname;
      const changedVideo=samePage && start.pathname==='/watch' && destination.searchParams.has('v') &&
        destination.searchParams.get('v')!==new URLSearchParams(start.search).get('v');
      if((samePage && !changedVideo) || document.documentElement.dataset.prefReduceMotion==='true' || matchMedia('(prefers-reduced-motion: reduce)').matches) return change();
      const rect=document.activeElement?.getBoundingClientRect();
      const at=rect?.width && document.activeElement!==document.body ? {x:rect.left+rect.width/2,y:rect.top+rect.height/2} : {x:innerWidth/2,y:innerHeight/2};
      if(!sweepPage({at,work:Promise.resolve(),change})) change();
    };
    return {...context,navigator:{...navigator,push}};
  },[context]);
  return <UNSAFE_NavigationContext.Provider value={value}>{children}</UNSAFE_NavigationContext.Provider>;
}
