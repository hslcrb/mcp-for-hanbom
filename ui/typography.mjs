/** Single source of truth for all text, controls and generated meal images. */
export const FONT_FAMILY="\"Pretendard GOV Variable\", \"Pretendard GOV\", -apple-system, BlinkMacSystemFont, system-ui, Roboto, \"Helvetica Neue\", \"Segoe UI\", \"Apple SD Gothic Neo\", \"Noto Sans KR\", \"Malgun Gothic\", \"Apple Color Emoji\", \"Segoe UI Emoji\", \"Segoe UI Symbol\", sans-serif";
export const FONT_STYLESHEET_URL="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-gov-dynamic-subset.min.css";
export const FONT_VERSION="1.3.9";
export const TYPOGRAPHY_STYLES=`
:root{
 --hanbom-font-family: ${FONT_FAMILY};
}
:where(html,html *,html *::before,html *::after,html *::placeholder){
 font-family:var(--hanbom-font-family)!important;
}
`;
// Old Worker renderer is retained for rollback/regression checks.
export const LEGACY_TYPOGRAPHY_STYLES='@import url("'+FONT_STYLESHEET_URL+'");\n'+TYPOGRAPHY_STYLES;
