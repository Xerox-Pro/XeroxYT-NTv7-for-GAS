import type { ComponentPropsWithRef } from 'react';
import { GlassLayer } from './liquid-glass/glass-layer';

export function GlassControl({ children, ...props }: ComponentPropsWithRef<'button'>) {
  return <button {...props} data-glass-host="">
    <GlassLayer material="tinted" pull={false}/>
    {children}
  </button>;
}

export function GlassSelectField(props: ComponentPropsWithRef<'select'>) {
  return <span data-glass-host="" className="glass-select-field">
    <GlassLayer material="tinted" swell={false}/>
    <select {...props}/>
  </span>;
}
