import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Globe,
  Image as ImageIcon,
  Info,
  Link2,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import type {
  DomainConnectionStatus,
  StoreDomain,
  StoreProfile,
} from '../../../types/storeBuilder';
import {
  buildDefaultStoreUrl,
  isSafeStoreImageUrl,
  isValidCustomDomain,
  isValidExternalMenuUrl,
  readStoreImageFileAsDataUrl,
  sanitizeStoreSlug,
} from '../../../utils/storeBuilderStorage';

interface StoreProfilePanelProps {
  profile: StoreProfile;
  savedProfile: StoreProfile;
  isSaving?: boolean;
  onUploadAsset?: (
    file: File,
    target: 'storeLogoUrl' | 'storeBannerUrl'
  ) => Promise<string | null>;
  onChange: (nextProfile: StoreProfile) => void;
  onSaveProfile: (nextProfile: StoreProfile) => void | Promise<void>;
  onRevertProfile: () => void;
}

export function StoreProfilePanel({
  profile,
  savedProfile,
  isSaving = false,
  onUploadAsset,
  onChange,
  onSaveProfile,
  onRevertProfile,
}: StoreProfilePanelProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadingTarget, setUploadingTarget] = useState<
    null | 'storeLogoUrl' | 'storeBannerUrl'
  >(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);

  const isDirty = JSON.stringify(profile) !== JSON.stringify(savedProfile);

  const updateField = <K extends keyof StoreProfile>(
    key: K,
    value: StoreProfile[K]
  ) => {
    onChange({ ...profile, [key]: value });
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const updateSocial = (
    key: keyof StoreProfile['socialLinks'],
    value: string
  ) => {
    onChange({
      ...profile,
      socialLinks: {
        ...profile.socialLinks,
        [key]: value,
      },
    });
    if (errors[`social.${key}`]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[`social.${key}`];
        return next;
      });
    }
  };

  const handleImageUpload = async (
    event: ChangeEvent<HTMLInputElement>,
    target: 'storeLogoUrl' | 'storeBannerUrl'
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploadError(null);
    setUploadingTarget(target);
    try {
      if (onUploadAsset) {
        const uploadedUrl = await onUploadAsset(file, target);
        if (uploadedUrl) {
          updateField(target, uploadedUrl);
        }
      } else {
        const dataUrl = await readStoreImageFileAsDataUrl(file);
        updateField(target, dataUrl);
      }
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to upload image.'
      );
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!profile.storeName.trim()) {
      nextErrors.storeName = 'Store Name is required.';
    }
    if (!profile.businessName.trim()) {
      nextErrors.businessName = 'Business Name is required.';
    }
    if (!profile.contactPhone.trim()) {
      nextErrors.contactPhone = 'Contact Phone is required.';
    }
    if (
      profile.businessEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.businessEmail.trim())
    ) {
      nextErrors.businessEmail = 'Please enter a valid business email.';
    }
    if (profile.storeLogoUrl.trim() && !isSafeStoreImageUrl(profile.storeLogoUrl)) {
      nextErrors.storeLogoUrl = 'Logo URL must be http(s) or an uploaded image.';
    }
    if (
      profile.storeBannerUrl.trim() &&
      !isSafeStoreImageUrl(profile.storeBannerUrl)
    ) {
      nextErrors.storeBannerUrl =
        'Banner URL must be http(s) or an uploaded image.';
    }

    (
      Object.entries(profile.socialLinks) as Array<
        [keyof StoreProfile['socialLinks'], string]
      >
    ).forEach(([key, val]) => {
      if (val.trim() && !isValidExternalMenuUrl(val.trim())) {
        nextErrors[`social.${key}`] =
          'Enter a valid link starting with https:// or http://';
      }
    });

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    onSaveProfile(profile);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {uploadError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-950/35 px-4 py-3 text-xs text-rose-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{uploadError}</span>
        </div>
      )}

      {/* Brand Media: Logo & Store Banner */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="font-display text-base sm:text-lg font-bold text-white">
            Store Branding & Media
          </h2>
          <p className="mt-0.5 text-xs text-[#94A3B8]">
            Upload your public store logo and hero cover banner. Existing business profile values are prefilled automatically.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Logo Upload Card */}
          <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">Store Logo</span>
              {profile.storeLogoUrl && (
                <button
                  type="button"
                  onClick={() => updateField('storeLogoUrl', '')}
                  className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-dashed border-[#1E2D47] bg-[#050B18]">
                {profile.storeLogoUrl ? (
                  <img
                    src={profile.storeLogoUrl}
                    alt="Store logo preview"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-6 w-6 text-[#64748B]" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(e) => handleImageUpload(e, 'storeLogoUrl')}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingTarget !== null || isSaving}
                  onClick={() => logoInputRef.current?.click()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#00C6E8]/45 bg-[#1261FF]/15 px-3 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/25 disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {uploadingTarget === 'storeLogoUrl'
                      ? 'Uploading...'
                      : 'Upload Logo'}
                  </span>
                </button>
                <input
                  type="url"
                  value={
                    profile.storeLogoUrl.startsWith('data:')
                      ? ''
                      : profile.storeLogoUrl
                  }
                  onChange={(e) => updateField('storeLogoUrl', e.target.value)}
                  placeholder="Or paste logo image URL (https://...)"
                  className="h-9 w-full rounded-lg border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
                {errors.storeLogoUrl && (
                  <p className="text-xs text-rose-400">{errors.storeLogoUrl}</p>
                )}
              </div>
            </div>
          </div>

          {/* Store Banner Upload Card */}
          <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">
                Store Banner
              </span>
              {profile.storeBannerUrl && (
                <button
                  type="button"
                  onClick={() => updateField('storeBannerUrl', '')}
                  className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div className="flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-dashed border-[#1E2D47] bg-[#050B18]">
                {profile.storeBannerUrl ? (
                  <img
                    src={profile.storeBannerUrl}
                    alt="Store banner preview"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageIcon className="h-6 w-6 text-[#64748B]" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <input
                  ref={bannerInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(e) => handleImageUpload(e, 'storeBannerUrl')}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingTarget !== null || isSaving}
                  onClick={() => bannerInputRef.current?.click()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#00C6E8]/45 bg-[#1261FF]/15 px-3 text-xs font-semibold text-[#00C6E8] hover:bg-[#1261FF]/25 disabled:opacity-60"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>
                    {uploadingTarget === 'storeBannerUrl'
                      ? 'Uploading...'
                      : 'Upload Banner'}
                  </span>
                </button>
                <input
                  type="url"
                  value={
                    profile.storeBannerUrl.startsWith('data:')
                      ? ''
                      : profile.storeBannerUrl
                  }
                  onChange={(e) =>
                    updateField('storeBannerUrl', e.target.value)
                  }
                  placeholder="Or paste banner image URL (https://...)"
                  className="h-9 w-full rounded-lg border border-[#1E2D47] bg-[#050B18] px-3 text-xs text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
                />
                {errors.storeBannerUrl && (
                  <p className="text-xs text-rose-400">
                    {errors.storeBannerUrl}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Public Business Details */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base sm:text-lg font-bold text-white">
          Public Business & Contact Information
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Store Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={profile.storeName}
              onChange={(e) => updateField('storeName', e.target.value)}
              placeholder="e.g., Sonu Wholesale Mart"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
            {errors.storeName && (
              <p className="mt-1 text-xs text-rose-400">{errors.storeName}</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Registered Business Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              value={profile.businessName}
              onChange={(e) => updateField('businessName', e.target.value)}
              placeholder="e.g., Sonu Enterprises Pvt Ltd"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
            {errors.businessName && (
              <p className="mt-1 text-xs text-rose-400">
                {errors.businessName}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Business Description
            </label>
            <textarea
              rows={3}
              value={profile.businessDescription}
              onChange={(e) =>
                updateField('businessDescription', e.target.value)
              }
              placeholder="Describe your wholesale specialties, dispatch turnaround, and buyer focus..."
              className="mt-1.5 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] p-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Contact Phone <span className="text-rose-400">*</span>
            </label>
            <input
              type="tel"
              value={profile.contactPhone}
              onChange={(e) => updateField('contactPhone', e.target.value)}
              placeholder="+91 98201 55410"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
            {errors.contactPhone && (
              <p className="mt-1 text-xs text-rose-400">
                {errors.contactPhone}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              WhatsApp Business Number
            </label>
            <input
              type="tel"
              value={profile.whatsappNumber}
              onChange={(e) => updateField('whatsappNumber', e.target.value)}
              placeholder="+91 98201 55410"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Business Email
            </label>
            <input
              type="email"
              value={profile.businessEmail}
              onChange={(e) => updateField('businessEmail', e.target.value)}
              placeholder="sales@yourbusiness.com"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
            {errors.businessEmail && (
              <p className="mt-1 text-xs text-rose-400">
                {errors.businessEmail}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#CBD5E1]">
              Business Address
            </label>
            <input
              type="text"
              value={profile.businessAddress}
              onChange={(e) => updateField('businessAddress', e.target.value)}
              placeholder="Shop / Gala / Street address"
              className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:col-span-2 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1]">
                City
              </label>
              <input
                type="text"
                value={profile.city}
                onChange={(e) => updateField('city', e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1]">
                State
              </label>
              <input
                type="text"
                value={profile.state}
                onChange={(e) => updateField('state', e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#CBD5E1]">
                Postal Code
              </label>
              <input
                type="text"
                value={profile.postalCode}
                onChange={(e) => updateField('postalCode', e.target.value)}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white focus:border-[#00C6E8] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Social Media Links */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        <h2 className="font-display text-base sm:text-lg font-bold text-white">
          Social Media Links
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(
            [
              ['instagram', 'Instagram URL', 'https://instagram.com/yourstore'],
              ['facebook', 'Facebook Page URL', 'https://facebook.com/yourstore'],
              ['youtube', 'YouTube Channel URL', 'https://youtube.com/@yourstore'],
              ['linkedin', 'LinkedIn Page URL', 'https://linkedin.com/company/yourstore'],
              ['website', 'Official Website', 'https://yourbusiness.com'],
            ] as const
          ).map(([key, label, placeholder]) => (
            <div key={key}>
              <label className="block text-xs font-semibold text-[#CBD5E1]">
                {label}
              </label>
              <input
                type="url"
                value={profile.socialLinks[key]}
                onChange={(e) => updateSocial(key, e.target.value)}
                placeholder={placeholder}
                className="mt-1.5 h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] px-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none"
              />
              {errors[`social.${key}`] && (
                <p className="mt-1 text-xs text-rose-400">
                  {errors[`social.${key}`]}
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#1E2D47] pt-4">
          <button
            type="button"
            onClick={onRevertProfile}
            disabled={!isDirty}
            className="inline-flex min-h-[40px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-xs font-semibold text-[#CBD5E1] hover:text-white disabled:opacity-45"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving || uploadingTarget !== null}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs sm:text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{isSaving ? 'Saving...' : 'Save Store Profile'}</span>
          </button>
        </div>
      </section>
    </form>
  );
}

interface StoreDomainPanelProps {
  domain: StoreDomain;
  isSaving?: boolean;
  onChange: (nextDomain: StoreDomain) => void;
  onSaveDomain: (nextDomain: StoreDomain) => void | Promise<void>;
  onNotify: (msg: string) => void;
}

export function StoreDomainPanel({
  domain,
  isSaving = false,
  onChange,
  onSaveDomain,
  onNotify,
}: StoreDomainPanelProps) {
  const [slugInput, setSlugInput] = useState(domain.storeSlug);
  const [customDomainInput, setCustomDomainInput] = useState(
    domain.customDomain
  );
  const [domainError, setDomainError] = useState<string | null>(null);

  useEffect(() => {
    setSlugInput(domain.storeSlug);
    setCustomDomainInput(domain.customDomain);
  }, [domain.storeSlug, domain.customDomain]);

  const previewDefaultUrl = `https://${sanitizeStoreSlug(slugInput)}.kivosell.store`;

  const statusMeta: Record<
    DomainConnectionStatus,
    { label: string; badgeClass: string; helper: string }
  > = {
    'default-active': {
      label: 'Default Subdomain Active (Frontend Preview)',
      badgeClass: 'border-emerald-500/40 bg-emerald-950/45 text-emerald-300',
      helper: 'Your default kivosell.store slug is configured for preview.',
    },
    'pending-verification': {
      label: 'Pending Verification (Frontend Only)',
      badgeClass: 'border-amber-500/40 bg-amber-950/45 text-amber-300',
      helper:
        'Custom domain configuration is staged locally. Real DNS verification is not active in this phase.',
    },
    'not-connected': {
      label: 'Custom Domain Not Connected',
      badgeClass: 'border-slate-500/40 bg-slate-800/50 text-slate-300',
      helper: 'Enter a valid domain name below to stage custom domain routing.',
    },
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setDomainError(null);
    const cleanedSlug = sanitizeStoreSlug(slugInput);
    const trimmedCustom = customDomainInput.trim().toLowerCase();

    if (domain.customDomainEnabled && !isValidCustomDomain(trimmedCustom)) {
      setDomainError(
        'Enter a valid domain like shop.yourbusiness.com before saving custom domain settings.'
      );
      return;
    }

    const nextStatus: DomainConnectionStatus = domain.customDomainEnabled
      ? 'pending-verification'
      : 'default-active';

    const nextDomain: StoreDomain = {
      storeSlug: cleanedSlug,
      customDomain: trimmedCustom,
      customDomainEnabled: domain.customDomainEnabled,
      connectionStatus: nextStatus,
    };
    setSlugInput(cleanedSlug);
    onChange(nextDomain);
    onSaveDomain(nextDomain);
  };

  const activeMeta = statusMeta[domain.connectionStatus];

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-sky-500/30 bg-sky-950/25 p-4 text-xs text-sky-200">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6E8]" />
        <p>
          Domain and URL management runs as a frontend preview interface in Phase 5. No real DNS records, SSL provisioning, or domain purchases are executed here, and your main application routing remains unchanged.
        </p>
      </div>

      {/* Default KivoSell Store URL & Slug */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              Default KivoSell Store URL
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Customize your store slug for your KivoSell storefront identity.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${activeMeta.badgeClass}`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{activeMeta.label}</span>
          </span>
        </div>

        <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4">
          <p className="text-xs font-medium text-[#94A3B8]">
            Current KivoSell Store URL Preview
          </p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-mono text-sm font-semibold text-[#00C6E8] break-all">
              <Globe className="h-4 w-4 shrink-0" />
              {previewDefaultUrl}
            </span>
            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard?.writeText(
                    buildDefaultStoreUrl({
                      ...domain,
                      storeSlug: sanitizeStoreSlug(slugInput),
                    })
                  );
                  onNotify(`Copied store URL: ${previewDefaultUrl}`);
                } catch {
                  onNotify(previewDefaultUrl);
                }
              }}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#1E2D47] bg-[#101C32] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/55"
            >
              <Copy className="h-3.5 w-3.5 text-[#00C6E8]" />
              <span>Copy URL</span>
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#CBD5E1]">
            Store Slug
          </label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center overflow-hidden rounded-xl border border-[#1E2D47] bg-[#050B18] focus-within:border-[#00C6E8]">
              <input
                type="text"
                value={slugInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setSlugInput(val);
                  onChange({ ...domain, storeSlug: sanitizeStoreSlug(val) });
                }}
                placeholder="yourbusiness"
                className="h-10 min-w-0 flex-1 bg-transparent px-3 text-xs sm:text-sm text-white focus:outline-none"
              />
              <span className="border-l border-[#1E2D47] bg-[#0D1729] px-3 py-2.5 text-xs font-mono text-[#94A3B8]">
                .kivosell.store
              </span>
            </div>
          </div>
          <p className="mt-1 text-xs text-[#64748B]">
            Lowercase letters, numbers, and hyphens only. Automatically formatted on save.
          </p>
        </div>
      </section>

      {/* Custom Domain Frontend Interface */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              Custom Domain Option (Frontend Preview)
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Stage a branded domain such as <span className="font-mono text-[#CBD5E1]">shop.yourcompany.com</span>.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-white">
            <input
              type="checkbox"
              checked={domain.customDomainEnabled}
              onChange={(e) => {
                const enabled = e.target.checked;
                onChange({
                  ...domain,
                  customDomainEnabled: enabled,
                  connectionStatus: enabled
                    ? 'pending-verification'
                    : 'default-active',
                });
              }}
              className="h-4 w-4 rounded border-[#1E2D47] accent-[#00C6E8]"
            />
            <span>Enable Custom Domain Preview</span>
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#CBD5E1]">
            Custom Domain Name
          </label>
          <div className="relative mt-1.5">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={customDomainInput}
              disabled={!domain.customDomainEnabled}
              onChange={(e) => {
                setCustomDomainInput(e.target.value);
                onChange({ ...domain, customDomain: e.target.value });
              }}
              placeholder="shop.yourbusiness.com"
              className="h-10 w-full rounded-xl border border-[#1E2D47] bg-[#050B18] pl-9 pr-3 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none disabled:opacity-50"
            />
          </div>
          {domainError && (
            <p className="mt-1.5 text-xs text-rose-400">{domainError}</p>
          )}
          <p className="mt-2 text-xs text-[#94A3B8]">{activeMeta.helper}</p>
        </div>

        <div className="flex justify-end border-t border-[#1E2D47] pt-4">
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-xs sm:text-sm font-semibold text-white hover:brightness-110 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{isSaving ? 'Saving...' : 'Save Domain Settings'}</span>
          </button>
        </div>
      </section>
    </form>
  );
}
