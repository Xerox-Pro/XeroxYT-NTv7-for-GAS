// Static prominent map, MIT, from rdev/liquid-glass-react@ac48eab (src/utils.ts).
// The CSS/SVG backdrop technique is from https://kube.io/blog/liquid-glass-css-svg/.
import displacement from '../vendor/liquid-glass/prominent.png?inline';

const nativeBackdrop = /(?:Chrom(?:e|ium)|Edg)\//.test(navigator.userAgent)
  && typeof CSS !== 'undefined' && CSS.supports('backdrop-filter', 'url(#liquidGlassFilterId)');

export default function HeaderGlass() {
  return <>
    {nativeBackdrop && <svg width="0" height="0" aria-hidden="true" focusable="false" style={{position:'absolute'}}>
      <defs><filter id="liquidGlassFilterId" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feImage href={displacement} width="100%" height="100%" preserveAspectRatio="none" result="map"/>
        <feDisplacementMap in="SourceGraphic" in2="map" scale="30" xChannelSelector="R" yChannelSelector="G"/>
      </filter></defs>
    </svg>}
    <span className="liquid-glass header-glass" aria-hidden="true" data-native={nativeBackdrop || undefined}/>
  </>;
}
