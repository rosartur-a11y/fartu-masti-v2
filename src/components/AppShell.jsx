export function AppShell({ children, navItems, active, onNavigate }) {
  return <div className="app-content">
    {children}
    <footer className="bottom-nav">
      {navItems.map(({id,label})=><button type="button" key={id} onClick={()=>onNavigate(id)} className={active===id?'active':''} aria-current={active===id?'page':undefined}><span>{label}</span></button>)}
    </footer>
  </div>;
}
