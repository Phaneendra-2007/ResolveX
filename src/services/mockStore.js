import {initialComplaints,businesses} from '../data/mockData';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const write=(k,v)=>{localStorage.setItem(k,JSON.stringify(v));return v};
export const store={complaints:()=>read('rx_complaints',initialComplaints),saveComplaints:v=>write('rx_complaints',v),businesses:()=>businesses, notifications:()=>read('rx_notifications',[{id:1,text:'A new complaint was assigned to you',time:'10 min ago',unread:true},{id:2,text:'Weekly report is ready to view',time:'Yesterday',unread:true}]),saveNotifications:v=>write('rx_notifications',v)};
