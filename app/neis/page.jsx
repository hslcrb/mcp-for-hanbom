import {NEIS_DEPARTMENTS,NEIS_SCHOOL} from "../../neis.mjs";
import {NeisDashboard} from "../../components/neis-dashboard.jsx";
export const metadata={title:"나이스 교육정보"};
export const dynamic="force-dynamic";
export default function Page(){return <NeisDashboard departments={NEIS_DEPARTMENTS} school={NEIS_SCHOOL}/>;}
