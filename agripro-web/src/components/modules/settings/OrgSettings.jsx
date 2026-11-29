import { useState } from 'react';
import { IconBuildingCommunity, IconEdit, IconLoader2, IconCircleCheck, IconCalendarTime, IconAlertCircle, IconPhotoUp, IconTrash } from '@tabler/icons-react';
import { useQueryClient } from '@tanstack/react-query';
import Button from '../../shared/Button';
import { supabase } from '../../../lib/supabase';

// Logos are stored on the organization row as a small data URL, so they are resized here first.
const MAX_LOGO_PX = 512;
const resizeLogo = (file) => new Promise((resolve, reject) => {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, MAX_LOGO_PX / Math.max(img.width, img.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * scale);
    canvas.height = Math.round(img.height * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    URL.revokeObjectURL(url);
    let data = canvas.toDataURL('image/webp', 0.9);
    if (!data.startsWith('data:image/webp')) data = canvas.toDataURL('image/png');
    resolve(data);
  };
  img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Could not read this image file.')); };
  img.src = url;
});

const BrandingCard = ({ currentOrg, canEdit, refetch }) => {
  const [form, setForm] = useState({ name_ur: currentOrg?.name_ur || '', tagline: currentOrg?.tagline || '', logo_url: currentOrg?.logo_url || null });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  const queryClient = useQueryClient();

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = await resizeLogo(file);
      if (data.length > 400000) throw new Error('Logo is too large even after resizing. Try a simpler image.');
      setForm(f => ({ ...f, logo_url: data }));
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    try {
      const { error } = await supabase.from('organizations').update({
        name_ur: form.name_ur.trim() || null,
        tagline: form.tagline.trim() || null,
        logo_url: form.logo_url || null
      }).eq('id', currentOrg.id);
      if (error) throw error;
      setMsg({ type: 'success', text: 'Branding saved. It now shows in the sidebar and on printed pages.' });
      queryClient.invalidateQueries({ queryKey: ['org-branding', currentOrg.id] });
      refetch();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="agri-card p-8 space-y-6">
      <div>
        <h3 className="text-lg font-bold text-text-primary">Company Branding</h3>
        <p className="text-sm text-text-muted">Your logo and names appear in the sidebar and as a letterhead on printed Roznamcha, khata and report pages.</p>
      </div>
      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-36 h-36 rounded-2xl border border-border bg-white flex items-center justify-center overflow-hidden">
            {form.logo_url ? <img src={form.logo_url} alt="Company logo" className="w-full h-full object-contain" />
              : <IconBuildingCommunity size={48} className="text-text-muted" />}
          </div>
          {canEdit && (
            <div className="flex gap-2">
              <label className="cursor-pointer inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline">
                <IconPhotoUp size={16} /> {form.logo_url ? 'Change' : 'Upload'} logo
                <input type="file" accept="image/*" className="hidden" onChange={onFile} />
              </label>
              {form.logo_url && (
                <button type="button" onClick={() => setForm(f => ({ ...f, logo_url: null }))}
                  className="inline-flex items-center gap-1 text-xs font-bold text-expense hover:underline">
                  <IconTrash size={14} /> Remove
                </button>
              )}
            </div>
          )}
        </div>
        <div className="flex-1 space-y-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-text-muted uppercase">Company name (Urdu)</label>
            <input dir="rtl" lang="ur" className="agri-input text-lg" value={form.name_ur} disabled={!canEdit}
              onChange={e => setForm(f => ({ ...f, name_ur: e.target.value }))} placeholder="الاسماعیل فارمز" />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs font-bold text-text-muted uppercase">Tagline</label>
            <input dir="auto" className="agri-input" value={form.tagline} disabled={!canEdit}
              onChange={e => setForm(f => ({ ...f, tagline: e.target.value }))} placeholder="جدید زراعت • بہتر مستقبل" />
          </div>
          {canEdit && (
            <Button type="submit" disabled={saving}>
              {saving ? <IconLoader2 className="animate-spin" size={14} /> : 'Save branding'}
            </Button>
          )}
        </div>
      </div>
      {msg && (
        <div className={`p-3 rounded-lg text-sm ${msg.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>{msg.text}</div>
      )}
    </form>
  );
};

const OrgSettings = ({ currentOrg, user, refetch }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [newName, setNewName] = useState(currentOrg?.name || '');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const myRole = currentOrg?.organization_members?.find(m => m.user_id === user.id)?.role;
  const isOwner = myRole === 'owner';
  const canEditBranding = myRole === 'owner' || myRole === 'admin';

  const handleUpdateName = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const { error } = await supabase
        .from('organizations')
        .update({ name: newName })
        .eq('id', currentOrg.id);

      if (error) throw error;

      setMessage({ type: 'success', text: 'Organization name updated successfully!' });
      setIsEditing(false);
      refetch();
    } catch (error) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-bold text-text-primary">Organization Settings</h2>
        <p className="text-sm text-text-muted">Manage your business profile and identity.</p>
      </div>

      <div className="agri-card p-8">
        <div className="flex justify-between items-start mb-8">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
              <IconBuildingCommunity size={32} />
            </div>
            <div>
              {isEditing ? (
                <form onSubmit={handleUpdateName} className="flex flex-col gap-2">
                  <input
                    type="text"
                    aria-label="Organization name"
                    className="agri-input font-bold text-lg"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <Button type="submit" size="small" disabled={loading}>
                      {loading ? <IconLoader2 className="animate-spin" size={14} /> : 'Save'}
                    </Button>
                    <Button type="button" variant="outline" size="small" onClick={() => setIsEditing(false)}>
                      Cancel
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="flex items-center gap-3">
                  <h3 className="text-2xl font-bold text-text-primary">{currentOrg?.name}</h3>
                  {isOwner && (
                    <button
                      onClick={() => setIsEditing(true)}
                      aria-label="Edit organization name"
                      title="Edit organization name"
                      className="text-text-muted hover:text-primary p-1.5 rounded-full hover:bg-bg transition-all"
                    >
                      <IconEdit size={18} />
                    </button>
                  )}
                </div>
              )}
              <p className="text-sm text-text-muted mt-1 uppercase tracking-widest font-bold">
                Organization ID: <span className="font-mono text-[10px]">{currentOrg?.id}</span>
              </p>
            </div>
          </div>
          <div className={`px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider ${currentOrg?.subscription_tier === 'pro' ? 'bg-revenue/10 text-revenue border border-revenue/20' : 'bg-primary/10 text-primary border border-primary/20'}`}>
            {currentOrg?.subscription_tier || 'Free'} Plan
          </div>
        </div>

        {message && (
          <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
            {message.type === 'success' ? <IconCircleCheck size={20} /> : <IconAlertCircle size={20} />}
            <span className="text-sm font-medium">{message.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-border">
          <div className="space-y-4">
            <h4 className="text-[10px] font-extrabold text-text-muted uppercase tracking-[2px]">Subscription Details</h4>
            <div className="flex items-center gap-3 text-sm text-text-secondary">
              <IconCircleCheck size={18} className="text-primary" />
              <span>Status: <strong className="text-text-primary uppercase">{currentOrg?.subscription_status || 'Active'}</strong></span>
            </div>
            <div className="flex items-center gap-3 text-sm text-text-secondary">
              <IconCalendarTime size={18} className="text-primary" />
              <span>
                {currentOrg?.subscription_expires_at 
                  ? `Expires on: ${new Date(currentOrg.subscription_expires_at).toLocaleDateString()}` 
                  : 'Never Expires (Manual Access)'}
              </span>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="text-[10px] font-extrabold text-text-muted uppercase tracking-[2px]">Usage Limits</h4>
            <div className="flex justify-between items-center text-sm">
              <span className="text-text-secondary">Farms Managed:</span>
              <span className="font-bold">{currentOrg?.subscription_tier === 'pro' ? 'Unlimited' : '1 Max'}</span>
            </div>
            <div className="w-full bg-bg h-2 rounded-full overflow-hidden">
              <div className="bg-primary h-full" style={{ width: currentOrg?.subscription_tier === 'pro' ? '10%' : '100%' }}></div>
            </div>
          </div>
        </div>
      </div>

      {currentOrg && <BrandingCard key={currentOrg.id} currentOrg={currentOrg} canEdit={canEditBranding} refetch={refetch} />}
    </div>
  );
};

export default OrgSettings;
