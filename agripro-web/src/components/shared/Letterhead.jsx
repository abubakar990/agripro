import { useOrgBranding } from '../../hooks/queries';

/**
 * Company letterhead for printed pages (Roznamcha, khata, reports).
 * Hidden on screen; shown only when printing. Set `screen` to also show it on screen.
 */
const Letterhead = ({ title, subtitle, screen = false }) => {
  const orgId = localStorage.getItem('agripro_current_org_id');
  const { data: org } = useOrgBranding(orgId);
  if (!org) return null;

  return (
    <div className={`${screen ? 'flex' : 'hidden print:flex'} items-center gap-4 pb-3 mb-3 border-b-2 border-primary`}
      style={{ breakInside: 'avoid' }}>
      {org.logo_url && <img src={org.logo_url} alt="" className="h-16 w-16 object-contain" />}
      <div className="flex-1 min-w-0">
        <div className="text-xl font-bold text-primary leading-tight">{org.name}</div>
        {org.tagline && <div dir="rtl" lang="ur" className="text-sm text-text-secondary text-left">{org.tagline}</div>}
      </div>
      {org.name_ur && <div dir="rtl" lang="ur" className="text-2xl font-bold text-primary">{org.name_ur}</div>}
      {(title || subtitle) && (
        <div className="text-right pl-4 border-l border-border">
          {title && <div className="text-sm font-bold text-text-primary">{title}</div>}
          {subtitle && <div className="text-xs text-text-muted">{subtitle}</div>}
        </div>
      )}
    </div>
  );
};

export default Letterhead;
