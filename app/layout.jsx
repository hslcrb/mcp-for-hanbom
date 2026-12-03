import "./globals.css";
import {SITE_LAYOUT_STYLES} from "../ui/site-styles.mjs";
import {NEIS_STYLES} from "../ui/neis-styles.mjs";
import {UNIVERSITY_STYLES} from "../ui/university-styles.mjs";
import {SETUP_STYLES} from "../ui/mcp-setup-styles.mjs";
import {GlobalTypography} from "../components/global-typography.jsx";
import {PageDataWarmup} from "../components/page-data-warmup.jsx";
import {THEME_BOOT} from "../ui/theme-client.mjs";
export const metadata={title:{default:"한봄고 홈페이지 공지사항 MCP",template:"%s — HANBOM DATA"},description:"한봄고등학교 공개 교육정보·RSS·MCP"};
export const viewport={colorScheme:"light dark",themeColor:"#ffffff"};
export const dynamic="force-dynamic";
export default function Layout({children}){
 return <html lang="ko" suppressHydrationWarning><head><script dangerouslySetInnerHTML={{__html:THEME_BOOT}}/><GlobalTypography/><style>{SITE_LAYOUT_STYLES+NEIS_STYLES+UNIVERSITY_STYLES+SETUP_STYLES}</style></head><body>{children}<PageDataWarmup/></body></html>;
}
