import {UNIVERSITY_METRICS,UNIVERSITY_SOURCE} from "../../university.mjs";
import {UniversityDashboard} from "../../components/university-dashboard.jsx";
export const metadata={title:"대학알리미 교육여건"};
export const dynamic="force-dynamic";
export default function Page(){return <UniversityDashboard metrics={UNIVERSITY_METRICS.map(({id,label})=>({id,label}))} source={UNIVERSITY_SOURCE}/>;}
