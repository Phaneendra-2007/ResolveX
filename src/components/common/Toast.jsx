import React,{useEffect} from 'react';
import {CheckCircle2,X} from 'lucide-react';
export default function Toast({message,onClose}){useEffect(()=>{if(message){const t=setTimeout(onClose,3200);return()=>clearTimeout(t)}},[message,onClose]);return message?<div className="toast"><CheckCircle2 size={18}/><span>{message}</span><button onClick={onClose}><X size={16}/></button></div>:null}
