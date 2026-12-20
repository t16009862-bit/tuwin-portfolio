import type { Metadata } from 'next';
import Portal from './Portal';
export const dynamic='force-dynamic';
export const metadata:Metadata={title:'Private Coaching Portal | Tuwin Herath',description:'Private workouts and progress tracking for Tuwin Herath coaching clients.',robots:{index:false,follow:false},referrer:'no-referrer'};
export default function PortalPage(){return <Portal/>;}
