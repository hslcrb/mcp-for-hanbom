/** Presentational, reusable variable-font microinteraction.
 * Reserve the bold + enlarged glyph metrics without adding duplicate accessible text.
 * The text itself inherits the global typography; no JS animation or font override.
 */
export function HoverText({children,className="",hoverWeight=760,hoverScale=1.06}){
 const text=String(children??"");
 return <span className={["hover-text",className].filter(Boolean).join(" ")} data-text={text}
  style={{"--hover-text-weight":hoverWeight,"--hover-text-scale":hoverScale}}>
  <span className="hover-text-value">{text}</span>
 </span>;
}
