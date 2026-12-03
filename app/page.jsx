import {BOARD_CATALOG,MENU_CATALOG} from "../catalog.mjs";
import {RssDashboard} from "../components/rss-dashboard.jsx";
export const dynamic="force-dynamic";
export default function Page(){return <RssDashboard boards={BOARD_CATALOG} menus={MENU_CATALOG}/>;}
