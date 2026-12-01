import React from 'react';
export default function Badge({children,tone}){const key=tone||String(children).toLowerCase().replaceAll(' ','-');return <span className={`badge badge-${key}`}>{children}</span>}
