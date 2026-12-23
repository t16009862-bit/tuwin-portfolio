import type { Metadata } from 'next';
import Portal from './Portal';
export const dynamic='force-dynamic';
export const viewport={themeColor:'#080d14'};
export const metadata:Metadata={
  manifest:'/coaching-app.webmanifest',
  appleWebApp:{capable:true,title:'TH Coaching',statusBarStyle:'black'},
  applicationName:'TH Coaching',
  openGraph:{title:'Tuwin Herath Coaching',description:'Sign in to your private workouts and add TH Coaching to your home screen.',url:'https://tuwinh.com/coaching/portal'},
  title:'Private Coaching Portal | Tuwin Herath',description:'Private workouts and progress tracking for Tuwin Herath coaching clients.',robots:{index:false,follow:false},referrer:'no-referrer'};
export default function PortalPage(){return <Portal/>;}
