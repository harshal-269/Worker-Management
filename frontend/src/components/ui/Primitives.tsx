import type { ButtonHTMLAttributes, ReactNode } from "react";
import { CheckCircle2, X } from "lucide-react";
export function Button({variant="primary",className="",type="button",...props}: ButtonHTMLAttributes<HTMLButtonElement> & {variant?: "primary"|"secondary"|"quiet"}) {
  return <button {...props} type={type} className={`lw-ui-button lw-ui-${variant} ${className}`} />;
}
export function Skeleton({message="Loading content…",grid=false}: {message?:string;grid?:boolean}) {
  return <div role="status" aria-live="polite" className="lw-ui-loading"><span className="sr-only">{message}</span><div aria-hidden="true" className={grid?"lw-ui-skeleton-grid":"lw-ui-skeleton-list"}>{[1,2,3].map(i=><div className="lw-ui-skeleton-card" key={i}><span/><span/><span/></div>)}</div></div>;
}
export function EmptyState({icon,title,children,action}: {icon:ReactNode;title:string;children:ReactNode;action?:ReactNode}) {
  return <div className="lw-ui-empty"><div className="lw-ui-empty-icon" aria-hidden="true">{icon}</div><h3>{title}</h3><p>{children}</p>{action}</div>;
}
export function SuccessNotice({children,onDismiss}: {children:ReactNode;onDismiss:()=>void}) {
  return <div className="lw-ui-toast"><div role="status" className="lw-ui-toast-message"><CheckCircle2 size={20} aria-hidden="true"/><span>{children}</span></div><Button variant="quiet" aria-label="Dismiss notification" onClick={onDismiss}><X size={18} aria-hidden="true"/></Button></div>;
}
