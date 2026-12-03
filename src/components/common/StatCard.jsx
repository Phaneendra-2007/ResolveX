import React from 'react';
export default function StatCard({label,value,change,icon:Icon,tint='orange'}){return <article className="stat-card"><div className={`stat-icon ${tint}`}>{Icon&&<Icon size={19}/>}</div><span className="stat-change">{change}</span><div className="stat-value">{value}</div><div className="stat-label">{label}</div></article>}
