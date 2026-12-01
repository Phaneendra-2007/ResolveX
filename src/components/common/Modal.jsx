import React from 'react';import {X} from 'lucide-react';
export default function Modal({title,children,onClose}){return <div className="modal-backdrop" onClick={onClose}><section className="modal" onClick={e=>e.stopPropagation()}><header><h2>{title}</h2><button className="icon-button" onClick={onClose}><X size={19}/></button></header>{children}</section></div>}
