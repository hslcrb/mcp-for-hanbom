import {FONT_STYLESHEET_URL,TYPOGRAPHY_STYLES} from "../ui/typography.mjs";
/** Root Layout typography provider. Server-rendered; no hydration needed. */
export function GlobalTypography(){
 return <><link rel="stylesheet" href={FONT_STYLESHEET_URL} crossOrigin="anonymous" data-hanbom-font="pretendard-gov"/><style id="hanbom-global-typography">{TYPOGRAPHY_STYLES}</style></>;
}
