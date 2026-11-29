-- Per-organization branding: each company sees its own logo / name in the app and on
-- printed Roznamcha, khata and report pages. AgriPro remains the product name.
-- logo_url holds a small (<= 512px) image as a data URL, written by OrgSettings after a
-- client-side resize, or an https URL. The existing "Admins can update their
-- organizations" policy already restricts who can change it.
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS logo_url text;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS name_ur  varchar(120);
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS tagline  varchar(160);
ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_logo_url_size CHECK (logo_url IS NULL OR length(logo_url) <= 400000);
