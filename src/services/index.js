import {store} from './mockStore';
export const authService={login:async(email,password)=>({email,password})};
export const complaintService={list:()=>store.complaints(),get:id=>store.complaints().find(x=>x.id===id),create:data=>{const list=store.complaints();const item={...data,id:`RX-${Date.now().toString().slice(-5)}`,status:'Submitted',created:new Date().toISOString().slice(0,10),due:new Date(Date.now()+7*86400000).toISOString().slice(0,10),assignee:'Unassigned',comments:[],history:[{status:'Submitted',date:new Date().toISOString().slice(0,10)}]};store.saveComplaints([item,...list]);return item},update:(id,patch)=>{const list=store.complaints().map(x=>x.id===id?{...x,...patch}:x);store.saveComplaints(list);return list.find(x=>x.id===id)},comment:(id,author,text)=>{const item=store.complaints().find(x=>x.id===id);return complaintService.update(id,{comments:[...(item.comments||[]),{author,text,date:new Date().toISOString().slice(0,10)}]})}};
export const businessService={list:()=>store.businesses()};
export const employeeService={list:()=>[{name:'Alex Morgan',role:'Manager',department:'Customer Care',status:'Active'},{name:'Sam Patel',role:'Employee',department:'Finance',status:'Active'},{name:'Jamie Park',role:'Employee',department:'Operations',status:'Active'}]};
export const departmentService={list:()=>['Customer Care','Finance','Operations','Human Resources','Store Operations']};
export const branchService={list:()=>['Central','North','Downtown','West End']};
export const analyticsService={complaints:()=>complaintService.list()};
export const notificationService={list:()=>store.notifications()};
