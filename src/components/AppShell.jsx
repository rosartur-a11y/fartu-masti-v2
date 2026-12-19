export function AppShell({ className='', children, navItems, active, onNavigate }) {
  return <div className={`app-shell ${className}`}>
    <div className="app-content">
      {children}
      <footer className="bottom-nav">
        {navItems.map(({id,label})=><button type="button" key={id} onClick={()=>onNavigate(id)} className={active===id?'active':''} aria-current={active===id?'page':undefined}><span>{label}</span></button>)}
      </footer>
    </div>
  </div>;
}
