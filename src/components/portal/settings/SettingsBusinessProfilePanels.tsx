import {
  AlertTriangle,
  Building2,
  Check,
  Copy,
  Edit3,
  Globe,
  Image as ImageIcon,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import {
  acceptTeamInviteViaFunction,
  fetchTeamMembersViaRls,
  inviteTeamMemberViaFunction,
  listPendingTeamInvitesViaFunction,
  normalizeRoleLabel,
  resolveOwnerTeamAccessContext,
  setTeamMemberRoleViaFunction,
  setTeamMemberStatusViaFunction,
  type FetchTeamMembersRlsResult,
  type OwnerTeamAccessContext,
  type PendingTeamInvite,
  type TeamAccessInvocationResult,
} from '../../../services/teamAccessService';
import type {
  AssignableTeamRoleValue,
  TeamMemberRecord,
  TeamMemberRole,
} from '../../../types/accountSettings';
import type {
  BusinessTypeOption,
  CompanyDetailsData,
} from '../../../types/settings';
import type { StoreBuilderConfig } from '../../../types/storeBuilder';
import {
  TEAM_ROLE_PERMISSIONS,
  isValidOptionalGstin,
} from '../../../utils/accountSettingsStorage';
import {
  buildActiveStoreDisplayUrl,
  buildDefaultStoreUrl,
  isSafeStoreImageUrl,
  isValidCustomDomain,
  isValidExternalMenuUrl,
  readStoreImageFileAsDataUrl,
  sanitizeStoreSlug,
} from '../../../utils/storeBuilderStorage';

const BUSINESS_TYPES: BusinessTypeOption[] = [
  'Manufacturer',
  'Wholesaler',
  'Distributor',
  'Retailer',
  'Other',
];

const TEAM_ROLE_OPTIONS: Array<{
  value: AssignableTeamRoleValue;
  label: Exclude<TeamMemberRole, 'Owner'>;
}> = [
  { value: 'admin', label: 'Admin' },
  { value: 'manager', label: 'Manager' },
  { value: 'staff', label: 'Staff' },
  { value: 'viewer', label: 'Viewer' },
];

function toAssignableRoleValue(rawRole: string): AssignableTeamRoleValue {
  const lower = rawRole.trim().toLowerCase();
  if (lower === 'admin') return 'admin';
  if (lower === 'staff') return 'staff';
  if (lower === 'viewer') return 'viewer';
  return 'manager';
}

interface CompanyDetailsSettingsPanelProps {
  storeConfig: StoreBuilderConfig;
  merchantOwnerName?: string;
  companyDetails?: Partial<CompanyDetailsData>;
  initialGstin: string;
  isSaving?: boolean;
  onUploadLogoFile?: (file: File) => Promise<string | null>;
  onSaveCompanyDetails: (payload: {
    storeProfilePatch: Partial<StoreBuilderConfig['profile']>;
    gstin: string;
    contactPerson: string;
    businessType: BusinessTypeOption | '';
    businessCategory: string;
  }) => void | Promise<void>;
  onNotify: (msg: string) => void;
}

export function CompanyDetailsSettingsPanel({
  storeConfig,
  merchantOwnerName,
  companyDetails,
  initialGstin,
  isSaving = false,
  onUploadLogoFile,
  onSaveCompanyDetails,
  onNotify,
}: CompanyDetailsSettingsPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [businessName, setBusinessName] = useState(
    storeConfig.profile.businessName ||
      storeConfig.profile.storeName ||
      companyDetails?.companyName ||
      ''
  );
  const [logoUrl, setLogoUrl] = useState(
    storeConfig.profile.storeLogoUrl || companyDetails?.businessLogoUrl || ''
  );
  const [contactPerson, setContactPerson] = useState(
    companyDetails?.contactPerson?.trim() ||
      companyDetails?.name?.trim() ||
      merchantOwnerName?.trim() ||
      ''
  );
  const [mobileNumber, setMobileNumber] = useState(
    storeConfig.profile.contactPhone || companyDetails?.mobileNumber || ''
  );
  const [email, setEmail] = useState(
    storeConfig.profile.businessEmail || companyDetails?.emailAddress || ''
  );
  const [address, setAddress] = useState(
    storeConfig.profile.businessAddress || companyDetails?.businessAddress || ''
  );
  const [city, setCity] = useState(storeConfig.profile.city || '');
  const [stateName, setStateName] = useState(storeConfig.profile.state || '');
  const [postalCode, setPostalCode] = useState(
    storeConfig.profile.postalCode || ''
  );
  const [description, setDescription] = useState(
    storeConfig.profile.businessDescription || companyDetails?.aboutYou || ''
  );
  const [websiteUrl, setWebsiteUrl] = useState(
    storeConfig.profile.socialLinks.website || companyDetails?.websiteUrl || ''
  );
  const [gstin, setGstin] = useState(initialGstin || companyDetails?.gstin || '');
  const [businessType, setBusinessType] = useState<BusinessTypeOption | ''>(
    companyDetails?.businessType || 'Wholesaler'
  );
  const [businessCategory, setBusinessCategory] = useState(
    companyDetails?.businessCategory || 'Household & Wholesale Goods'
  );
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setBusinessName(
      storeConfig.profile.businessName ||
        storeConfig.profile.storeName ||
        companyDetails?.companyName ||
        ''
    );
    setLogoUrl(
      storeConfig.profile.storeLogoUrl || companyDetails?.businessLogoUrl || ''
    );
    setContactPerson(
      companyDetails?.contactPerson?.trim() ||
        companyDetails?.name?.trim() ||
        merchantOwnerName?.trim() ||
        ''
    );
    setMobileNumber(
      storeConfig.profile.contactPhone || companyDetails?.mobileNumber || ''
    );
    setEmail(
      storeConfig.profile.businessEmail || companyDetails?.emailAddress || ''
    );
    setAddress(
      storeConfig.profile.businessAddress ||
        companyDetails?.businessAddress ||
        ''
    );
    setCity(storeConfig.profile.city || '');
    setStateName(storeConfig.profile.state || '');
    setPostalCode(storeConfig.profile.postalCode || '');
    setDescription(
      storeConfig.profile.businessDescription || companyDetails?.aboutYou || ''
    );
    setWebsiteUrl(
      storeConfig.profile.socialLinks.website ||
        companyDetails?.websiteUrl ||
        ''
    );
    setGstin(initialGstin || companyDetails?.gstin || '');
    setBusinessType(companyDetails?.businessType || 'Wholesaler');
    setBusinessCategory(
      companyDetails?.businessCategory || 'Household & Wholesale Goods'
    );
  }, [storeConfig.profile, companyDetails, initialGstin, merchantOwnerName]);

  const handleReset = () => {
    setBusinessName(
      storeConfig.profile.businessName ||
        storeConfig.profile.storeName ||
        companyDetails?.companyName ||
        ''
    );
    setLogoUrl(
      storeConfig.profile.storeLogoUrl || companyDetails?.businessLogoUrl || ''
    );
    setContactPerson(
      companyDetails?.contactPerson?.trim() ||
        companyDetails?.name?.trim() ||
        merchantOwnerName?.trim() ||
        ''
    );
    setMobileNumber(
      storeConfig.profile.contactPhone || companyDetails?.mobileNumber || ''
    );
    setEmail(
      storeConfig.profile.businessEmail || companyDetails?.emailAddress || ''
    );
    setAddress(
      storeConfig.profile.businessAddress ||
        companyDetails?.businessAddress ||
        ''
    );
    setCity(storeConfig.profile.city || '');
    setStateName(storeConfig.profile.state || '');
    setPostalCode(storeConfig.profile.postalCode || '');
    setDescription(
      storeConfig.profile.businessDescription || companyDetails?.aboutYou || ''
    );
    setWebsiteUrl(
      storeConfig.profile.socialLinks.website ||
        companyDetails?.websiteUrl ||
        ''
    );
    setGstin(initialGstin || companyDetails?.gstin || '');
    setBusinessType(companyDetails?.businessType || 'Wholesaler');
    setBusinessCategory(
      companyDetails?.businessCategory || 'Household & Wholesale Goods'
    );
    setError(null);
    onNotify('Reverted unsaved Company Details edits.');
  };

  const handleLogoFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError(null);
    setIsUploadingLogo(true);
    try {
      if (onUploadLogoFile) {
        const uploadedUrl = await onUploadLogoFile(file);
        if (uploadedUrl) {
          setLogoUrl(uploadedUrl);
        }
      } else {
        const dataUrl = await readStoreImageFileAsDataUrl(file);
        setLogoUrl(dataUrl);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to upload logo file.'
      );
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedName = businessName.trim();
    if (!trimmedName) {
      setError('Business Name is required.');
      return;
    }
    if (logoUrl.trim() && !isSafeStoreImageUrl(logoUrl.trim())) {
      setError(
        'Company Logo URL must use https://, http://, or an uploaded image.'
      );
      return;
    }
    if (websiteUrl.trim() && !isValidExternalMenuUrl(websiteUrl.trim())) {
      setError('Website URL must start with https:// or http://.');
      return;
    }
    if (!isValidOptionalGstin(gstin)) {
      setError(
        'Enter a valid 15-character GSTIN (e.g. 27AAAAA0000A1Z5) or leave blank.'
      );
      return;
    }

    onSaveCompanyDetails({
      storeProfilePatch: {
        businessName: trimmedName,
        storeName: trimmedName,
        storeLogoUrl: logoUrl.trim(),
        contactPhone: mobileNumber.trim(),
        businessEmail: email.trim(),
        businessAddress: address.trim(),
        city: city.trim(),
        state: stateName.trim(),
        postalCode: postalCode.trim(),
        businessDescription: description.trim(),
        socialLinks: {
          ...storeConfig.profile.socialLinks,
          website: websiteUrl.trim(),
        },
      },
      gstin: gstin.trim().toUpperCase(),
      contactPerson: contactPerson.trim(),
      businessType,
      businessCategory: businessCategory.trim(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Company Details
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Unified merchant profile synced across Store Management, Public Store Preview, and GST/Order headers.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00C6E8]/35 bg-[#00C6E8]/10 px-3 py-1 text-[11px] font-semibold text-[#00C6E8]">
          Synced with Store Management
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/45 bg-rose-950/35 px-4 py-3 text-xs font-medium text-rose-200"
        >
          {error}
        </div>
      )}

      {/* Logo & Identity */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-5">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#94A3B8]">
          Brand Identity & Contact
        </h3>

        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#1E2D47] bg-[#0D1729]">
            {logoUrl && isSafeStoreImageUrl(logoUrl) ? (
              <img
                src={logoUrl}
                alt="Company Logo"
                className="h-full w-full object-cover"
              />
            ) : (
              <ImageIcon className="h-7 w-7 text-[#64748B]" aria-hidden="true" />
            )}
          </div>
          <div className="flex-1 space-y-2.5">
            <div className="flex flex-wrap gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleLogoFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={isUploadingLogo || isSaving}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#1261FF] px-3.5 text-xs font-semibold text-white hover:bg-[#1D6BFF] disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>{isUploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
              </button>
              {logoUrl && (
                <button
                  type="button"
                  onClick={() => setLogoUrl('')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 text-xs font-semibold text-[#94A3B8] hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
            <input
              type="url"
              value={logoUrl}
              onChange={(e) => setLogoUrl(e.target.value)}
              placeholder="Or paste company logo HTTPS URL..."
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-xs text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Business Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Contact Person
            </label>
            <input
              type="text"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="Owner or primary buyer contact"
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Mobile Number
            </label>
            <input
              type="tel"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Business Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="orders@yourbusiness.in"
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Address & Tax Metadata */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[#94A3B8]">
          Location, Trade Category & Tax Registration
        </h3>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
            Business Address
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Street, industrial estate, or market block"
            className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              City
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Mumbai"
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              State
            </label>
            <input
              type="text"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              placeholder="Maharashtra"
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              PIN Code
            </label>
            <input
              type="text"
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              placeholder="400001"
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Business Type
            </label>
            <select
              value={businessType}
              onChange={(e) =>
                setBusinessType(e.target.value as BusinessTypeOption | '')
              }
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            >
              <option value="">Select type</option>
              {BUSINESS_TYPES.map((bt) => (
                <option key={bt} value={bt}>
                  {bt}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Business Category
            </label>
            <input
              type="text"
              value={businessCategory}
              onChange={(e) => setBusinessCategory(e.target.value)}
              placeholder="e.g. Plastics, Textiles, Electronics"
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Website URL
            </label>
            <input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              placeholder="https://yourcompany.com"
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              GSTIN (Optional)
            </label>
            <input
              type="text"
              maxLength={15}
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
              placeholder="27AAAAA0000A1Z5"
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm uppercase text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
            Business Description
          </label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe your wholesale specialties, dispatch turnaround, and minimum order terms."
            className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
          />
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[42px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-sm font-semibold text-[#94A3B8] hover:text-white"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSaving || isUploadingLogo}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-sm font-semibold text-white hover:bg-[#1D6BFF] disabled:opacity-60"
        >
          <Check className="h-4 w-4" />
          <span>{isSaving ? 'Saving...' : 'Save Company Details'}</span>
        </button>
      </div>
    </form>
  );
}

interface TeamAccountAccessPanelProps {
  isSupabaseAuthenticated?: boolean;
  teamMembers: TeamMemberRecord[];
  pendingInvites?: PendingTeamInvite[];
  acceptingInviteId?: string | null;
  onAcceptInvite?: (invite: PendingTeamInvite) => void | Promise<void>;
  onTeamContextChanged?: () => void | Promise<void>;
  onChangeTeamMembers: (next: TeamMemberRecord[]) => void;
  onNotify: (msg: string) => void;
}

export function TeamAccountAccessPanel({
  isSupabaseAuthenticated = false,
  teamMembers,
  pendingInvites,
  acceptingInviteId,
  onAcceptInvite,
  onTeamContextChanged,
  onChangeTeamMembers,
  onNotify,
}: TeamAccountAccessPanelProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<TeamMemberRecord | null>(
    null
  );
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<AssignableTeamRoleValue>('manager');
  const [formError, setFormError] = useState<string | null>(null);

  const [ownerContext, setOwnerContext] =
    useState<OwnerTeamAccessContext | null>(null);
  const [liveMembers, setLiveMembers] = useState<TeamMemberRecord[]>([]);
  const [localPendingInvites, setLocalPendingInvites] = useState<
    PendingTeamInvite[]
  >([]);
  const [pendingInvitesError, setPendingInvitesError] = useState<string | null>(
    null
  );
  const [localAcceptingId, setLocalAcceptingId] = useState<string | null>(null);
  const [isLoadingRemote, setIsLoadingRemote] = useState(false);
  const [isSubmittingRemote, setIsSubmittingRemote] = useState(false);
  const [lastFunctionResult, setLastFunctionResult] =
    useState<TeamAccessInvocationResult | null>(null);
  const [lastRlsListResult, setLastRlsListResult] =
    useState<FetchTeamMembersRlsResult | null>(null);

  // Safe development-only explicit test state for `action: "invite"` (never auto-submitted)
  const [devTestEmail, setDevTestEmail] = useState('');
  const [devTestName, setDevTestName] = useState('');
  const [devTestRole, setDevTestRole] =
    useState<AssignableTeamRoleValue>('manager');

  const isRemoteMode = Boolean(isSupabaseAuthenticated || ownerContext?.ok);
  const displayedMembers = isRemoteMode ? liveMembers : teamMembers;
  const effectivePendingInvites = pendingInvites ?? localPendingInvites;
  const effectiveAcceptingId = acceptingInviteId ?? localAcceptingId;

  const loadRemoteTeamState = useCallback(async () => {
    setIsLoadingRemote(true);
    setPendingInvitesError(null);
    const [ctx, pendingRes] = await Promise.all([
      resolveOwnerTeamAccessContext(),
      listPendingTeamInvitesViaFunction(),
    ]);
    setOwnerContext(ctx);
    if (pendingRes.ok) {
      setLocalPendingInvites(pendingRes.invites);
    } else if (!pendingRes.unauthenticated) {
      setPendingInvitesError(
        pendingRes.unsupportedAction
          ? 'Deployed `team-access` Edge Function does not yet support `list_pending_invites` (v2 deployed). Deploy the updated `team-access` function to enable in-app pending invite listing & acceptance.'
          : pendingRes.error || 'Unable to check pending invitations.'
      );
    }

    if (!ctx.ok) {
      setIsLoadingRemote(false);
      return;
    }

    const rlsRes = await fetchTeamMembersViaRls();
    setLastRlsListResult(rlsRes);
    if (rlsRes.ok) {
      setLiveMembers(rlsRes.members);
      onChangeTeamMembers(rlsRes.members);
    }
    setIsLoadingRemote(false);
  }, [onChangeTeamMembers]);

  const handleAcceptPendingInviteClick = async (invite: PendingTeamInvite) => {
    if (onAcceptInvite) {
      await onAcceptInvite(invite);
      void loadRemoteTeamState();
      return;
    }

    setLocalAcceptingId(invite.id);
    const res = await acceptTeamInviteViaFunction({
      invitationId: invite.id,
      companyId: invite.companyId,
    });
    setLastFunctionResult(res);
    setLocalAcceptingId(null);

    if (!res.ok) {
      onNotify(res.error || 'Unable to accept team invitation.');
      return;
    }

    onNotify(
      `Accepted invitation to ${invite.companyName} (Company #${invite.companyId}) as ${invite.role}.`
    );
    await loadRemoteTeamState();
    await onTeamContextChanged?.();
  };

  useEffect(() => {
    if (!isSupabaseAuthenticated) return;
    void loadRemoteTeamState();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSupabaseAuthenticated]);

  const activeOwners = displayedMembers.filter(
    (m) => m.role === 'Owner' && m.isActive
  ).length;

  const openAddModal = () => {
    setEditingMember(null);
    setName('');
    setEmail('');
    setRole('manager');
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (member: TeamMemberRecord) => {
    setEditingMember(member);
    setName(member.name);
    setEmail(member.email);
    setRole(toAssignableRoleValue(member.role));
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSaveMember = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const normalizedRole = role.trim().toLowerCase() as AssignableTeamRoleValue;
    if (!trimmedEmail.includes('@') || (!isRemoteMode && !trimmedName)) {
      setFormError('Enter a valid team member name and email address.');
      return;
    }

    if (isRemoteMode) {
      if (editingMember) {
        if (editingMember.role === 'Owner' && activeOwners <= 1) {
          setFormError('At least one active Owner account must remain.');
          return;
        }
        setIsSubmittingRemote(true);
        const res = await setTeamMemberRoleViaFunction({
          memberId: editingMember.id,
          role: normalizedRole,
        });
        setLastFunctionResult(res);
        setIsSubmittingRemote(false);

        if (!res.ok) {
          setFormError(res.error || 'Failed to update member role.');
          return;
        }
        onNotify(`Team Access updated role for ${trimmedEmail}.`);
        setIsModalOpen(false);
        void loadRemoteTeamState();
        return;
      }

      setIsSubmittingRemote(true);
      const res = await inviteTeamMemberViaFunction({
        email: trimmedEmail,
        role: normalizedRole,
        name: trimmedName || undefined,
      });
      setLastFunctionResult(res);
      setIsSubmittingRemote(false);

      if (!res.ok) {
        setFormError(res.error || 'team-access invitation failed.');
        return;
      }

      const dataObj =
        res.data && typeof res.data === 'object'
          ? (res.data as Record<string, unknown>)
          : null;
      const emailDelivery =
        dataObj && typeof dataObj.email_delivery === 'string'
          ? dataObj.email_delivery
          : '';
      const serverMsg =
        (dataObj && typeof dataObj.message === 'string' && dataObj.message) ||
        (emailDelivery === 'not_sent_existing_account'
          ? `Invitation created for ${trimmedEmail}. No email was sent because this account already exists — ask them to sign in and accept from Pending Invitations.`
          : emailDelivery === 'sent'
            ? `Invitation email sent to ${trimmedEmail}.`
            : `team-access invite succeeded for ${trimmedEmail}.`);
      onNotify(serverMsg);
      setIsModalOpen(false);
      void loadRemoteTeamState();
      return;
    }

    const displayRole = normalizeRoleLabel(normalizedRole);
    if (editingMember) {
      if (editingMember.role === 'Owner' && activeOwners <= 1) {
        setFormError('At least one active Owner account must remain.');
        return;
      }
      onChangeTeamMembers(
        teamMembers.map((m) =>
          m.id === editingMember.id
            ? {
                ...m,
                name: trimmedName,
                email: trimmedEmail,
                role: displayRole,
                permissions: TEAM_ROLE_PERMISSIONS[displayRole],
              }
            : m
        )
      );
      onNotify(`Updated access role for ${trimmedName}.`);
    } else {
      const created: TeamMemberRecord = {
        id: `tm-${Date.now()}`,
        name: trimmedName,
        email: trimmedEmail,
        role: displayRole,
        permissions: TEAM_ROLE_PERMISSIONS[displayRole],
        isActive: true,
        addedAt: new Date().toISOString().slice(0, 10),
      };
      onChangeTeamMembers([...teamMembers, created]);
      onNotify(`Added ${trimmedName} (${displayRole}) to local team directory.`);
    }
    setIsModalOpen(false);
  };

  const handleToggleActive = async (member: TeamMemberRecord) => {
    if (member.role === 'Owner' && member.isActive && activeOwners <= 1) {
      onNotify('Cannot deactivate the only active Owner account.');
      return;
    }

    if (isRemoteMode) {
      setIsSubmittingRemote(true);
      const nextStatus = member.isActive ? 'suspended' : 'active';
      const res = await setTeamMemberStatusViaFunction({
        memberId: member.id,
        status: nextStatus,
      });
      setLastFunctionResult(res);
      setIsSubmittingRemote(false);
      if (!res.ok) {
        onNotify(res.error || 'Failed to update member status.');
        return;
      }
      onNotify(
        `${member.email || member.name} status set to ${nextStatus}.`
      );
      void loadRemoteTeamState();
      return;
    }

    onChangeTeamMembers(
      teamMembers.map((m) =>
        m.id === member.id ? { ...m, isActive: !m.isActive } : m
      )
    );
    onNotify(
      `${member.name} marked ${member.isActive ? 'Inactive' : 'Active'}.`
    );
  };

  const handleConfirmRemove = async (member: TeamMemberRecord) => {
    if (member.role === 'Owner' && activeOwners <= 1) {
      onNotify('Cannot remove the primary Owner account.');
      setConfirmRemoveId(null);
      return;
    }

    if (isRemoteMode) {
      setIsSubmittingRemote(true);
      const res = await setTeamMemberStatusViaFunction({
        memberId: member.id,
        status: 'revoked',
      });
      setLastFunctionResult(res);
      setIsSubmittingRemote(false);
      setConfirmRemoveId(null);
      if (!res.ok) {
        onNotify(res.error || 'Failed to revoke team member.');
        return;
      }
      onNotify(`Revoked access for ${member.email || member.name}.`);
      void loadRemoteTeamState();
      return;
    }

    onChangeTeamMembers(teamMembers.filter((m) => m.id !== member.id));
    setConfirmRemoveId(null);
    onNotify(`Removed ${member.name} from team access.`);
  };

  const handleRunDevInviteTest = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedEmail = devTestEmail.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      onNotify('Enter a real email address before submitting test invite.');
      return;
    }
    setIsSubmittingRemote(true);
    const res = await inviteTeamMemberViaFunction({
      email: trimmedEmail,
      role: devTestRole,
      name: devTestName.trim() || undefined,
    });
    setLastFunctionResult(res);
    setIsSubmittingRemote(false);
    if (res.ok) {
      const dataObj =
        res.data && typeof res.data === 'object'
          ? (res.data as Record<string, unknown>)
          : null;
      const emailDelivery =
        dataObj && typeof dataObj.email_delivery === 'string'
          ? dataObj.email_delivery
          : '';
      onNotify(
        emailDelivery === 'not_sent_existing_account'
          ? `Invite created (${res.status ?? 200}); email not sent (existing account).`
          : `team-access invite responded (${res.status ?? 200}).`
      );
      void loadRemoteTeamState();
    } else {
      onNotify(res.error || 'team-access invite returned an error.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Team Account Access
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              {isRemoteMode
                ? 'Connected to Supabase Team Access using your authenticated Owner session.'
                : 'Configure merchant staff roles and permissions locally before inviting users in production.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <UserPlus className="h-4 w-4" />
          <span>Invite / Add Team Member</span>
        </button>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-[#00C6E8]/35 bg-[#0D1729] p-4 text-xs text-[#94A3B8]">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#00C6E8]" />
        <p>
          {isRemoteMode
            ? `Authenticated session active${ownerContext?.ownerEmail ? ` (${ownerContext.ownerEmail})` : ''}${ownerContext?.companyId !== null && ownerContext?.companyId !== undefined ? ` · Active Company ID: ${ownerContext.companyId}${ownerContext.companyName ? ` (${ownerContext.companyName})` : ''}${ownerContext.callerRole ? ` · Role: ${ownerContext.callerRole}` : ''}` : ''}. Invitations are processed strictly via the deployed team-access Edge Function.`
            : 'Frontend workspace configuration only — sign in with your Supabase Owner account to invoke live team-access invitations.'}
        </p>
      </div>

      {isRemoteMode && pendingInvitesError && (
        <div className="rounded-2xl border border-amber-500/45 bg-amber-950/35 p-4 text-xs text-amber-200">
          <p className="font-semibold">Pending Invitation Check</p>
          <p className="mt-1">{pendingInvitesError}</p>
        </div>
      )}

      {isRemoteMode && effectivePendingInvites.length > 0 && (
        <div className="space-y-3 rounded-2xl border border-[#00C6E8]/45 bg-[#0D1729] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">
                Pending Invitations for Your Account ({effectivePendingInvites.length})
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Accept an invitation below to join that company workspace without losing access to your own company.
              </p>
            </div>
          </div>
          <div className="space-y-2">
            {effectivePendingInvites.map((invite) => {
              const isAccepting = effectiveAcceptingId === invite.id;
              return (
                <div
                  key={invite.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E2D47] bg-[#101C32] px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">
                      {invite.companyName}
                    </p>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">
                      Company ID: {invite.companyId} · Role: {invite.role}
                      {invite.invitedAt ? ` · Invited: ${invite.invitedAt}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(effectiveAcceptingId)}
                    onClick={() => void handleAcceptPendingInviteClick(invite)}
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white hover:bg-[#1D6BFF] disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{isAccepting ? 'Accepting...' : 'Accept'}</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isRemoteMode && ownerContext && !ownerContext.ok && (
        <div className="rounded-2xl border border-rose-500/45 bg-rose-950/35 p-4 text-xs text-rose-200">
          <p className="font-semibold">Session / Company Resolution Error</p>
          <p className="mt-1">{ownerContext.error}</p>
        </div>
      )}

      {lastFunctionResult && (
        <div
          className={`rounded-2xl border p-4 text-xs ${
            lastFunctionResult.ok
              ? 'border-emerald-500/45 bg-emerald-950/25 text-emerald-200'
              : 'border-rose-500/45 bg-rose-950/30 text-rose-200'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">
              Edge Function `team-access` ({lastFunctionResult.action}) —{' '}
              {lastFunctionResult.ok ? 'Success' : 'Error'}
              {lastFunctionResult.status !== null
                ? ` (HTTP ${lastFunctionResult.status})`
                : ''}
            </p>
            {lastFunctionResult.companyId !== null && (
              <span className="text-[11px] opacity-85">
                company_id: {lastFunctionResult.companyId}
              </span>
            )}
          </div>
          {lastFunctionResult.error && (
            <p className="mt-1.5 font-medium">{lastFunctionResult.error}</p>
          )}
          {lastFunctionResult.rawResponse !== null &&
            lastFunctionResult.rawResponse !== undefined && (
              <pre className="mt-2 max-h-48 overflow-auto rounded-xl border border-white/10 bg-[#081020] p-3 text-[11px] text-[#CBD5E1]">
                {JSON.stringify(lastFunctionResult.rawResponse, null, 2)}
              </pre>
            )}
        </div>
      )}

      {lastRlsListResult && !lastRlsListResult.ok && (
        <div className="rounded-2xl border border-rose-500/45 bg-rose-950/30 p-4 text-xs text-rose-200">
          <p className="font-semibold">
            `company_members` RLS List Error (company_id:{' '}
            {lastRlsListResult.companyId ?? 'N/A'})
            {lastRlsListResult.status !== null
              ? ` · HTTP ${lastRlsListResult.status}`
              : ''}
          </p>
          <p className="mt-1">
            {lastRlsListResult.errorDetails?.code
              ? `[${lastRlsListResult.errorDetails.code}] `
              : ''}
            {lastRlsListResult.error}
          </p>
          {lastRlsListResult.errorDetails?.details && (
            <p className="mt-1 opacity-90">
              Details: {lastRlsListResult.errorDetails.details}
            </p>
          )}
          {lastRlsListResult.errorDetails?.hint && (
            <p className="mt-1 opacity-90">
              Hint: {lastRlsListResult.errorDetails.hint}
            </p>
          )}
        </div>
      )}

      {import.meta.env.DEV && (
        <form
          onSubmit={handleRunDevInviteTest}
          className="space-y-3 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">
                Dev-Only Edge Function Test (`team-access`)
              </h3>
              <p className="text-xs text-[#94A3B8]">
                Explicit manual trigger only. Loads `company_members` via RLS and invokes `team-access` (`invite` / `set_role` / `set_status`).
              </p>
            </div>
            <button
              type="button"
              disabled={isLoadingRemote || isSubmittingRemote}
              onClick={() => void loadRemoteTeamState()}
              className="inline-flex min-h-[34px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-[#00C6E8] hover:border-[#00C6E8]/60 disabled:opacity-50"
            >
              {isLoadingRemote ? 'Checking...' : 'Check Session & Load Members (RLS)'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="email"
              required
              value={devTestEmail}
              onChange={(e) => setDevTestEmail(e.target.value)}
              placeholder="Real email to test invite..."
              className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-xs text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
            />
            <input
              type="text"
              value={devTestName}
              onChange={(e) => setDevTestName(e.target.value)}
              placeholder="Optional name"
              className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-xs text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
            />
            <select
              value={devTestRole}
              onChange={(e) =>
                setDevTestRole(toAssignableRoleValue(e.target.value))
              }
              className="rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2 text-xs text-white focus:border-[#00C6E8] focus:outline-none"
            >
              {TEAM_ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-[#94A3B8]">
              Resolved Owner:{' '}
              {ownerContext?.ownerEmail || (isLoadingRemote ? 'Loading...' : 'Not loaded')}{' '}
              · Company ID:{' '}
              {ownerContext?.companyId ?? (isLoadingRemote ? 'Loading...' : 'Unresolved')}
              {lastRlsListResult
                ? ` · RLS Outcome: ${lastRlsListResult.outcome} · Rows: ${lastRlsListResult.rawRows.length}`
                : ''}
            </span>
            <button
              type="submit"
              disabled={isSubmittingRemote || isLoadingRemote}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white hover:bg-[#1D6BFF] disabled:opacity-50"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>
                {isSubmittingRemote ? 'Invoking...' : 'Send Test Invite'}
              </span>
            </button>
          </div>

          {lastRlsListResult && (
            <div className="rounded-xl border border-[#1E2D47] bg-[#081020] p-3 text-[11px] text-[#CBD5E1]">
              <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-[#00C6E8]">
                <span>
                  `fetchTeamMembersViaRls()` Diagnostic (
                  {lastRlsListResult.outcome === 'empty_array'
                    ? 'Query succeeded — returned empty array []'
                    : lastRlsListResult.outcome === 'rows_returned'
                      ? `Query succeeded — returned ${lastRlsListResult.rawRows.length} row(s)`
                      : 'Query failed — Supabase/RLS error'}
                  )
                </span>
                <span>
                  HTTP {lastRlsListResult.status ?? 'N/A'}
                  {lastRlsListResult.statusText
                    ? ` (${lastRlsListResult.statusText})`
                    : ''}
                </span>
              </div>
              <pre className="mt-2 max-h-48 overflow-auto text-[11px] text-[#CBD5E1]">
                {JSON.stringify(
                  {
                    ok: lastRlsListResult.ok,
                    outcome: lastRlsListResult.outcome,
                    status: lastRlsListResult.status,
                    companyId: lastRlsListResult.companyId,
                    returnedRowCount: lastRlsListResult.rawRows.length,
                    exactCount: lastRlsListResult.count,
                    supabaseError: lastRlsListResult.errorDetails,
                    rows: lastRlsListResult.rawRows,
                  },
                  null,
                  2
                )}
              </pre>
            </div>
          )}
        </form>
      )}

      <div className="space-y-3">
        {isRemoteMode && displayedMembers.length === 0 ? (
          <div className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 text-xs text-[#94A3B8]">
            {isLoadingRemote
              ? 'Loading team members from Supabase company_members (RLS)...'
              : 'No active team member records returned for this company.'}
          </div>
        ) : (
          displayedMembers.map((member) => (
          <div
            key={member.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:flex-row sm:items-center"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-bold text-white">{member.name}</h3>
                <span className="rounded-lg border border-[#1261FF]/40 bg-[#1261FF]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#00C6E8]">
                  {member.role}
                </span>
                <span
                  className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                    member.isActive
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : 'bg-slate-700/40 text-slate-400'
                  }`}
                >
                  {member.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <p className="text-xs text-[#94A3B8]">{member.email}</p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {member.permissions.map((perm) => (
                  <span
                    key={perm}
                    className="rounded-md border border-[#1E2D47] bg-[#0D1729] px-2 py-0.5 text-[11px] text-[#94A3B8]"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleToggleActive(member)}
                className="inline-flex min-h-[36px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-[#94A3B8] hover:text-white"
              >
                {member.isActive ? 'Deactivate' : 'Activate'}
              </button>
              <button
                type="button"
                onClick={() => openEditModal(member)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-white hover:border-[#00C6E8]/55"
              >
                <Edit3 className="h-3.5 w-3.5 text-[#00C6E8]" />
                <span>Edit</span>
              </button>
              {confirmRemoveId === member.id ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleConfirmRemove(member)}
                    className="inline-flex min-h-[36px] items-center rounded-xl bg-rose-600 px-3 text-xs font-semibold text-white hover:bg-rose-500"
                  >
                    Confirm Remove
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveId(null)}
                    className="inline-flex min-h-[36px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-2.5 text-xs text-[#94A3B8]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmRemoveId(member.id)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3 text-xs font-semibold text-rose-300 hover:border-rose-500/50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          </div>
          ))
        )}
      </div>

      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Team Member Access"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveMember}
            className="w-full max-w-md rounded-2xl border border-[#1E2D47] bg-[#101C32] p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white">
                {editingMember ? 'Edit Team Member Role' : 'Add Team Member'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <p className="rounded-xl border border-rose-500/45 bg-rose-950/35 px-3 py-2 text-xs text-rose-200">
                {formError}
              </p>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rajesh Mehta"
                className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rajesh@company.in"
                className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
                Access Role
              </label>
              <select
                value={role}
                onChange={(e) =>
                  setRole(toAssignableRoleValue(e.target.value))
                }
                className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
              >
                {TEAM_ROLE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-3.5 space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#00C6E8]">
                {normalizeRoleLabel(role)} Permissions Preview
              </p>
              <ul className="space-y-1 text-xs text-[#94A3B8]">
                {TEAM_ROLE_PERMISSIONS[normalizeRoleLabel(role)].map((p) => (
                  <li key={p} className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="inline-flex min-h-[38px] items-center rounded-xl border border-[#1E2D47] bg-[#0D1729] px-4 text-xs font-semibold text-[#94A3B8]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmittingRemote}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#1261FF] px-4 text-xs font-semibold text-white hover:bg-[#1D6BFF] disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>
                  {isSubmittingRemote
                    ? 'Sending...'
                    : editingMember
                      ? 'Save Role'
                      : isRemoteMode
                        ? 'Send Invite'
                        : 'Add Member'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

interface DomainSettingsPanelProps {
  domain: StoreBuilderConfig['domain'];
  onSaveDomain: (nextDomain: StoreBuilderConfig['domain']) => void;
  onNotify: (msg: string) => void;
}

export function DomainSettingsPanel({
  domain,
  onSaveDomain,
  onNotify,
}: DomainSettingsPanelProps) {
  const [slug, setSlug] = useState(domain.storeSlug);
  const [customDomain, setCustomDomain] = useState(domain.customDomain);
  const [customEnabled, setCustomEnabled] = useState(
    domain.customDomainEnabled
  );
  const [copiedRecord, setCopiedRecord] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setSlug(domain.storeSlug);
    setCustomDomain(domain.customDomain);
    setCustomEnabled(domain.customDomainEnabled);
  }, [domain]);

  const sanitizedSlug = sanitizeStoreSlug(slug);
  const defaultUrl = buildDefaultStoreUrl({
    ...domain,
    storeSlug: sanitizedSlug,
  });
  const activeUrl = buildActiveStoreDisplayUrl({
    storeSlug: sanitizedSlug,
    customDomain,
    customDomainEnabled: customEnabled,
    connectionStatus: domain.connectionStatus,
  });

  const handleCopy = async (label: string, value: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      }
      setCopiedRecord(label);
      window.setTimeout(() => setCopiedRecord(null), 1800);
      onNotify(`Copied ${label}.`);
    } catch {
      onNotify(`${label}: ${value}`);
    }
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanDomain = customDomain.trim().toLowerCase();
    if (customEnabled && !isValidCustomDomain(cleanDomain)) {
      setError('Enter a valid custom domain such as shop.yourcompany.com.');
      return;
    }

    onSaveDomain({
      storeSlug: sanitizedSlug,
      customDomain: cleanDomain,
      customDomainEnabled: customEnabled,
      connectionStatus:
        customEnabled && cleanDomain
          ? 'pending-verification'
          : 'default-active',
    });
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1261FF]/20 text-[#00C6E8]">
            <Globe className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Domain Settings
            </h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              Manage your KivoSell storefront URL and preview custom domain DNS setup instructions.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E2D47] bg-[#0D1729] px-3 py-1 text-[11px] font-semibold text-[#00C6E8]">
          {domain.connectionStatus === 'pending-verification'
            ? 'Pending Verification (UI)'
            : 'Default Subdomain Active'}
        </span>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-500/45 bg-rose-950/35 px-4 py-3 text-xs font-medium text-rose-200">
          {error}
        </div>
      )}

      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-5">
        <div className="rounded-xl border border-[#1E2D47] bg-[#0D1729] p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Active Storefront URL
            </p>
            <p className="mt-1 text-sm font-bold text-[#00C6E8]">{activeUrl}</p>
          </div>
          <button
            type="button"
            onClick={() => handleCopy('Storefront URL', activeUrl)}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#1E2D47] bg-[#101C32] px-3.5 text-xs font-semibold text-white hover:border-[#00C6E8]"
          >
            {copiedRecord === 'Storefront URL' ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#00C6E8]" />
            )}
            <span>Copy URL</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#94A3B8]">
              Default KivoSell Store Slug
            </label>
            <input
              type="text"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white focus:border-[#00C6E8] focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-[#64748B]">
              Default URL: {defaultUrl}
            </p>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#94A3B8]">
                Custom Domain Input
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[#00C6E8]">
                <input
                  type="checkbox"
                  checked={customEnabled}
                  onChange={(e) => setCustomEnabled(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-[#1E2D47] bg-[#0D1729] accent-[#1261FF]"
                />
                <span>Enable Custom Domain</span>
              </label>
            </div>
            <input
              type="text"
              value={customDomain}
              onChange={(e) => setCustomDomain(e.target.value)}
              placeholder="shop.yourbusiness.com"
              className="w-full rounded-xl border border-[#1E2D47] bg-[#0D1729] px-3.5 py-2.5 text-sm text-white placeholder-[#64748B] focus:border-[#00C6E8] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* DNS Configuration Instructions */}
      <section className="rounded-2xl border border-[#1E2D47] bg-[#101C32] p-5 sm:p-6 space-y-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-950/25 p-3.5 text-xs text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <p>
            DNS Configuration UI only — KivoSell Web Portal does not perform live DNS lookups, SSL provisioning, or domain purchases in this workspace.
          </p>
        </div>

        <h3 className="font-display text-sm font-bold text-white">
          Recommended DNS Records for Custom Domain
        </h3>

        <div className="overflow-x-auto rounded-xl border border-[#1E2D47] bg-[#0D1729]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#1E2D47] text-[11px] uppercase tracking-wider text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Host / Name</th>
                <th className="px-4 py-3">Value / Target</th>
                <th className="px-4 py-3 text-right">Copy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2D47] text-white">
              <tr>
                <td className="px-4 py-3 font-semibold text-[#00C6E8]">CNAME</td>
                <td className="px-4 py-3">shop</td>
                <td className="px-4 py-3 font-mono text-[11px]">
                  stores.kivosell.store
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy('CNAME Value', 'stores.kivosell.store')
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#1E2D47] bg-[#101C32] px-2.5 py-1 text-[11px] font-semibold text-[#94A3B8] hover:text-white"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </button>
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-[#00C6E8]">TXT</td>
                <td className="px-4 py-3">_kivosell-verify</td>
                <td className="px-4 py-3 font-mono text-[11px]">
                  kivosell-site-verify={sanitizedSlug}
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        'TXT Record',
                        `kivosell-site-verify=${sanitizedSlug}`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-[#1E2D47] bg-[#101C32] px-2.5 py-1 text-[11px] font-semibold text-[#94A3B8] hover:text-white"
                  >
                    <Copy className="h-3 w-3" />
                    <span>Copy</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#1261FF] px-5 text-sm font-semibold text-white hover:bg-[#1D6BFF]"
        >
          <Check className="h-4 w-4" />
          <span>Save Domain Settings</span>
        </button>
      </div>
    </form>
  );
}
