export function ControlIcon({name}:{name:'plus'|'minus'|'close'|'back'}){
  return <svg className="control-icon" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {name==='back'?<path d="M20 12H4m7-7-7 7 7 7" />:name==='close'?<path d="m6 6 12 12M6 18 18 6" />:<><path d="M4 12h16" />{name==='plus'&&<path className="icon-vertical" d="M12 4v16" />}</>}
  </svg>;
}
