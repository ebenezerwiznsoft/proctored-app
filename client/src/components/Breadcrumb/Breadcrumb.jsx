import { useLocation, Link } from 'react-router-dom';
import { getBreadcrumbData } from '../../config/breadcrumbConfig';
import { ChevronRight, Home } from 'lucide-react';
import { useBranding } from '../../context/BrandingContext';

const Breadcrumb = ({ rootPath = "/admin", extraInfo }) => {
  const { brandColor } = useBranding();
  const location = useLocation();
  const pathnames = location.pathname.split("/").filter(Boolean);

  // 1. Find where the root module starts in the URL segments
  const rootSegments = rootPath.split("/").filter(Boolean);
  const startIndex = pathnames.findIndex((_, i) =>
    pathnames.slice(i, i + rootSegments.length).join("/") === rootSegments.join("/")
  );

  // 1. Calculate chunks from the URL
  const visiblePathnames = startIndex >= 0 ? pathnames.slice(startIndex) : pathnames;
  const basePrefix = startIndex >= 0 ? pathnames.slice(0, startIndex).join("/") : "";

  // 2. Build full absolute paths for each visible segment
  const fullPathSegments = visiblePathnames.map(
    (_, index) => {
      const path = visiblePathnames.slice(0, index + 1).join("/");
      return basePrefix ? `/${basePrefix}/${path}` : `/${path}`;
    }
  );

  // 3. Find the last segment that acts as a "root" (hideParent = start breadcrumb from here)
  const rootCrumbIndex = fullPathSegments.findLastIndex((path) => {
    const config = getBreadcrumbData(path);
    return typeof config === "object" && config?.hideParent;
  });

  // 4. Only show crumbs from the root crumb onward
  const finalSegments = rootCrumbIndex >= 0
    ? fullPathSegments.slice(rootCrumbIndex)
    : fullPathSegments;

  const crumbs = finalSegments.map((url, index) => {
    const isLast = index === finalSegments.length - 1;
    const config = getBreadcrumbData(url);
    if (!config) return null;

    const label = typeof config === "object" ? config.label : config;

    return (
      <span key={url} className="flex items-center gap-2">
        {index > 0 && <ChevronRight size={14} className="text-slate-300 flex-shrink-0" />}
        {!isLast ? (
          <Link
            to={url}
            state={extraInfo || null}
            className="text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
          >
            {label}
          </Link>
        ) : (
          <span className="font-semibold" style={{ color: brandColor }}>{label}</span>
        )}
      </span>
    );
  });

  return (
    <nav aria-label="breadcrumb" className="flex items-center gap-2 text-[11px] md:text-xs font-medium tracking-wide">
      <div
        className="group relative cursor-pointer"
        style={{ color: '#94a3b8' }} // slate-400
      >
        <Home
          size={14}
          className="transition-colors"
          style={{
            color: 'inherit',
          }}
          onMouseEnter={(e) => e.currentTarget.style.color = brandColor}
          onMouseLeave={(e) => e.currentTarget.style.color = '#94a3b8'}
        />
      </div>
      {crumbs.some(Boolean) && <ChevronRight size={14} className="text-slate-300 flex-shrink-0" />}
      <div className="flex items-center gap-2">
        {crumbs}
      </div>
    </nav>
  );
};

export default Breadcrumb;