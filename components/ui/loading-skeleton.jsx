/** Non-interactive loading primitives. The caller owns aria-busy and status text. */
export function SkeletonLine({width="100%",height="1em",className=""}){
 return <span aria-hidden="true" className={["loading-skeleton",className].filter(Boolean).join(" ")} style={{"--skeleton-width":width,"--skeleton-height":height}}/>;
}
export function LoadingIndicator({active,children}){
 return <p id="neis-status" className="neis-status neis-loading-status" aria-live="polite" data-loading={Boolean(active)}>
  {active&&<span className="loading-spinner" aria-hidden="true"/>}<span>{children}</span>
 </p>;
}
