import React,{createContext,useContext,useState} from 'react';
import {credentials} from '../data/mockData';
const Ctx=createContext(null);
export function AuthProvider({children}){const [user,setUser]=useState(()=>{try{return JSON.parse(localStorage.getItem('rx_user'))}catch{return null}});const login=(email,password)=>{const u=credentials.find(x=>x.email.toLowerCase()===email.toLowerCase()&&x.password===password);if(!u)throw new Error('Email or password is incorrect. Use a demo account below.');const safe={role:u.role,name:u.name,email:u.email};localStorage.setItem('rx_user',JSON.stringify(safe));setUser(safe);return safe};const logout=()=>{localStorage.removeItem('rx_user');setUser(null)};return <Ctx.Provider value={{user,login,logout}}>{children}</Ctx.Provider>}
export const useAuth=()=>useContext(Ctx);
