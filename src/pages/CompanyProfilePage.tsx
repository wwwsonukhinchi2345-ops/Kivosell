import {
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Building2,
  Loader2,
  Pencil,
  RefreshCw,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchOwnCompany,
  getCompanyColumnForDetailKey,
  mapCompanyRecordToDetails,
  updateOwnCompanyProfile,
  uploadCompanyLogoFile,
  type CompanyRecord,
} from '../services/companiesService';
import {
  normalizePublicSlugFromDomainOrSlug,
  saveOwnStoreSyncState,
} from '../services/storeSettingsService';
import type { AccessibleCompanyWorkspace } from '../services/teamAccessService';
import type {
  BusinessTypeOption,
  CompanyDetailsData,
} from '../types/settings';

interface CompanyProfilePageProps {
  companyDetails: CompanyDetailsData;
  activeWorkspace?: AccessibleCompanyWorkspace | null;
  onUpdateCompanyDetails: (updated: CompanyDetailsData) => void;
  onBack: () => void;
}

type EditableProfileKey = Exclude<keyof CompanyDetailsData, 'businessLogoUrl'>;

interface FieldDefinition {
  key: EditableProfileKey;
  label: string;
  placeholder: string;
  inputKind?: 'text' | 'email' | 'tel' | 'url' | 'textarea' | 'select';
  options?: string[];
}

const BUSINESS_TYPES: BusinessTypeOption[] = [
  'Manufacturer',
  'Wholesaler',
  'Distributor',
  'Retailer',
  'Other',
];

const CURRENCY_OPTIONS = ['INR', 'USD', 'EUR', 'GBP', 'AED'];

const BASIC_DETAILS_FIELDS: FieldDefinition[] = [
  {
    key: 'name',
    label: 'Name',
    placeholder: 'Enter your name',
    inputKind: 'text',
  },
  {
    key: 'companyName',
    label: 'Company Name',
    placeholder: 'Enter company name',
    inputKind: 'text',
  },
  {
    key: 'currency',
    label: 'Currency',
    placeholder: 'INR',
    inputKind: 'select',
    options: CURRENCY_OPTIONS,
  },
  {
    key: 'domain',
    label: 'Domain',
    placeholder: 'e.g. store.yourbrand.com',
    inputKind: 'text',
  },
  {
    key: 'emailAddress',
    label: 'Email',
    placeholder: 'Enter email address',
    inputKind: 'email',
  },
  {
    key: 'mobileNumber',
    label: 'Phone Number',
    placeholder: 'Enter phone number',
    inputKind: 'tel',
  },
  {
    key: 'businessAddress',
    label: 'Address',
    placeholder: 'Enter business address',
    inputKind: 'textarea',
  },
  {
    key: 'aboutYou',
    label: 'About You',
    placeholder: 'Describe your business and products',
    inputKind: 'textarea',
  },
];

const BUSINESS_INFO_FIELDS: FieldDefinition[] = [
  {
    key: 'businessCategory',
    label: 'Business Category',
    placeholder: 'e.g. Clothing, Jewellery, Electronics',
    inputKind: 'text',
  },
  {
    key: 'businessType',
    label: 'Business Type',
    placeholder: 'Select business type',
    inputKind: 'select',
    options: BUSINESS_TYPES,
  },
  {
    key: 'gstin',
    label: 'GSTIN (Optional)',
    placeholder: 'Enter 15-digit GSTIN',
    inputKind: 'text',
  },
  {
    key: 'websiteUrl',
    label: 'Website URL',
    placeholder: 'https://yourbusiness.com',
    inputKind: 'url',
  },
  {
    key: 'contactPerson',
    label: 'Contact Person',
    placeholder: 'Enter primary contact name',
    inputKind: 'text',
  },
];

const SOCIAL_MEDIA_FIELDS: FieldDefinition[] = [
  {
    key: 'facebookPage',
    label: 'Facebook Page',
    placeholder: 'facebook.com/yourpage',
    inputKind: 'url',
  },
  {
    key: 'instagram',
    label: 'Instagram',
    placeholder: '@yourhandle or profile link',
    inputKind: 'text',
  },
  {
    key: 'youtubeChannel',
    label: 'YouTube Channel',
    placeholder: 'youtube.com/@yourchannel',
    inputKind: 'url',
  },
  {
    key: 'twitterHandle',
    label: 'Twitter / X',
    placeholder: '@yourhandle or profile link',
    inputKind: 'text',
  },
  {
    key: 'whatsappBusinessNumber',
    label: 'WhatsApp Business Number',
    placeholder: '+91 98765 43210',
    inputKind: 'tel',
  },
];

function areCompanyDetailsEqual(
  a: CompanyDetailsData,
  b: CompanyDetailsData
): boolean {
  return (
    a.name === b.name &&
    a.companyName === b.companyName &&
    a.businessLogoUrl === b.businessLogoUrl &&
    a.currency === b.currency &&
    a.domain === b.domain &&
    a.emailAddress === b.emailAddress &&
    a.mobileNumber === b.mobileNumber &&
    a.businessAddress === b.businessAddress &&
    a.aboutYou === b.aboutYou &&
    a.businessCategory === b.businessCategory &&
    a.businessType === b.businessType &&
    a.gstin === b.gstin &&
    a.websiteUrl === b.websiteUrl &&
    a.contactPerson === b.contactPerson &&
    a.facebookPage === b.facebookPage &&
    a.instagram === b.instagram &&
    a.youtubeChannel === b.youtubeChannel &&
    a.twitterHandle === b.twitterHandle &&
    a.whatsappBusinessNumber === b.whatsappBusinessNumber
  );
}

export function CompanyProfilePage({
  companyDetails,
  activeWorkspace = null,
  onUpdateCompanyDetails,
  onBack,
}: CompanyProfilePageProps) {
  const isTeamMemberReadOnly = Boolean(activeWorkspace && !activeWorkspace.isOwner);
  const [editingField, setEditingField] = useState<FieldDefinition | null>(
    null
  );
  const [draftValue, setDraftValue] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [isLoadingCompany, setIsLoadingCompany] = useState(true);
  const [isSavingField, setIsSavingField] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [companyLoadError, setCompanyLoadError] = useState<string | null>(null);
  const [supabaseUserId, setSupabaseUserId] = useState<string | null>(null);
  const [authenticatedEmail, setAuthenticatedEmail] = useState<string>('');
  const [companyRecord, setCompanyRecord] = useState<CompanyRecord | null>(
    null
  );

  const latestCompanyDetailsRef = useRef(companyDetails);
  latestCompanyDetailsRef.current = companyDetails;
  const onUpdateRef = useRef(onUpdateCompanyDetails);
  onUpdateRef.current = onUpdateCompanyDetails;

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const modalInputRef = useRef<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | null
  >(null);

  const loadSupabaseCompany = useCallback(async () => {
    setIsLoadingCompany(true);
    setCompanyLoadError(null);

    if (activeWorkspace && !activeWorkspace.isOwner) {
      setSupabaseUserId('team-workspace');
      setCompanyRecord(activeWorkspace.companyRecord);
      const latest = latestCompanyDetailsRef.current;
      const mapped = mapCompanyRecordToDetails(
        activeWorkspace.companyRecord,
        latest.emailAddress || '',
        latest
      );
      if (!areCompanyDetailsEqual(latest, mapped)) {
        onUpdateRef.current(mapped);
      }
      setIsLoadingCompany(false);
      return;
    }

    const res = await fetchOwnCompany();

    if (res.notConfigured || res.unauthenticated) {
      setSupabaseUserId(null);
      setAuthenticatedEmail('');
      setCompanyRecord(null);
      setIsLoadingCompany(false);
      return;
    }

    const sessionEmail = (res.email || res.user?.email || '').trim();
    setSupabaseUserId(res.user?.id ?? null);
    setAuthenticatedEmail(sessionEmail);

    if (!res.ok) {
      setCompanyLoadError(
        res.error || 'Unable to load company profile from Supabase.'
      );
      setIsLoadingCompany(false);
      return;
    }

    setCompanyRecord(res.company);

    const latest = latestCompanyDetailsRef.current;
    const mapped = mapCompanyRecordToDetails(res.company, sessionEmail, latest);

    if (!areCompanyDetailsEqual(latest, mapped)) {
      onUpdateRef.current(mapped);
    }

    setIsLoadingCompany(false);
  }, [activeWorkspace]);

  useEffect(() => {
    void loadSupabaseCompany();
  }, [loadSupabaseCompany]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!editingField) return;

    const frame = window.requestAnimationFrame(() => {
      modalInputRef.current?.focus();
    });

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSavingField) {
        setEditingField(null);
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [editingField, isSavingField]);

  const handleOpenEdit = (field: FieldDefinition) => {
    if (isTeamMemberReadOnly) {
      setToastMessage(
        `Viewing ${activeWorkspace?.companyName || 'company'} as ${activeWorkspace?.role || 'Team Member'}. Only the Company Owner can edit Company Profile details.`
      );
      return;
    }
    const current =
      field.key === 'emailAddress' && authenticatedEmail
        ? authenticatedEmail
        : companyDetails[field.key] ?? '';
    setDraftValue(current);
    setValidationError(null);
    setEditingField(field);
  };

  const handleSaveField = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingField || isSavingField) return;

    const normalized =
      editingField.key === 'gstin'
        ? draftValue.trim().toUpperCase()
        : draftValue.trim();

    if (editingField.key === 'companyName' && !normalized) {
      setValidationError('Company Name cannot be empty.');
      modalInputRef.current?.focus();
      return;
    }

    if (editingField.key === 'emailAddress' && supabaseUserId) {
      setValidationError(
        'Email is read from your signed-in Supabase account and cannot be edited here.'
      );
      return;
    }

    const dbColumn = getCompanyColumnForDetailKey(editingField.key);

    if (dbColumn && supabaseUserId) {
      setIsSavingField(true);
      setValidationError(null);

      const saveResult = await updateOwnCompanyProfile({
        [dbColumn]: normalized,
      });

      setIsSavingField(false);

      if (!saveResult.ok || !saveResult.company) {
        setValidationError(
          saveResult.error ||
            `Failed to save ${editingField.label} to Supabase.`
        );
        return;
      }

      setCompanyRecord(saveResult.company);
      const confirmedDetails = mapCompanyRecordToDetails(
        saveResult.company,
        authenticatedEmail,
        companyDetails
      );
      onUpdateCompanyDetails(confirmedDetails);

      // Keep public_storefront_settings in sync if company name, bio, or domain changed
      if (
        editingField.key === 'companyName' ||
        editingField.key === 'aboutYou' ||
        editingField.key === 'domain'
      ) {
        void saveOwnStoreSyncState({
          publicStorefrontPatch: {
            ...(editingField.key === 'companyName'
              ? { store_title: normalized }
              : {}),
            ...(editingField.key === 'aboutYou'
              ? { store_description: normalized }
              : {}),
            ...(editingField.key === 'domain'
              ? {
                  public_slug: normalizePublicSlugFromDomainOrSlug(
                    normalized,
                    confirmedDetails.companyName
                  ),
                }
              : {}),
          },
        });
      }

      const savedLabel = editingField.label;
      setEditingField(null);
      setToastMessage(`${savedLabel} updated successfully.`);
      return;
    }

    onUpdateCompanyDetails({
      ...companyDetails,
      [editingField.key]: normalized,
    });

    const savedLabel = editingField.label;
    setEditingField(null);
    setToastMessage(`${savedLabel} updated successfully.`);
  };

  const handleLogoSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || isUploadingLogo) return;

    if (supabaseUserId) {
      setIsUploadingLogo(true);
      const uploadRes = await uploadCompanyLogoFile(file);
      setIsUploadingLogo(false);

      if (!uploadRes.ok || !uploadRes.logoUrl) {
        setToastMessage(
          uploadRes.error || 'Unable to upload company logo to Supabase Storage.'
        );
        return;
      }

      if (uploadRes.company) {
        setCompanyRecord(uploadRes.company);
        onUpdateCompanyDetails(
          mapCompanyRecordToDetails(
            uploadRes.company,
            authenticatedEmail,
            companyDetails
          )
        );
      } else {
        onUpdateCompanyDetails({
          ...companyDetails,
          businessLogoUrl: uploadRes.logoUrl,
        });
      }
      setToastMessage('Company logo uploaded and saved.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUpdateCompanyDetails({
          ...companyDetails,
          businessLogoUrl: reader.result,
        });
        setToastMessage('Company logo updated.');
      }
    };
    reader.readAsDataURL(file);
  };

  const renderFieldSection = (title: string, fields: FieldDefinition[]) => (
    <section aria-label={title}>
      <h2 className="mb-2.5 px-1 text-[11px] font-bold tracking-[0.14em] text-[#00C6E8]">
        {title}
      </h2>

      <div className="overflow-hidden rounded-3xl border border-[#1B2E52] bg-[#0D1729]/95 divide-y divide-[#162747] shadow-[0_14px_38px_-18px_rgba(2,8,23,0.9)]">
        {fields.map((field) => {
          const rawValue = companyDetails[field.key];
          const displayValue =
            field.key === 'emailAddress' && authenticatedEmail
              ? authenticatedEmail
              : field.key === 'companyName' && companyRecord?.company_name
                ? companyRecord.company_name
                : rawValue?.trim();

          return (
            <div
              key={field.key}
              className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5"
            >
              <button
                type="button"
                onClick={() => handleOpenEdit(field)}
                className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] rounded-lg"
              >
                <p className="text-xs font-medium text-[#94A3B8]">
                  {field.label}
                </p>
                <p
                  className={`mt-1 text-sm sm:text-[15px] font-medium break-words ${
                    displayValue ? 'text-white' : 'text-slate-500'
                  }`}
                >
                  {isLoadingCompany && !displayValue
                    ? field.key === 'companyName'
                      ? 'Loading company name...'
                      : field.key === 'emailAddress'
                        ? 'Loading email...'
                        : 'Loading...'
                    : displayValue || 'Not added'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleOpenEdit(field)}
                aria-label={`Edit ${field.label}`}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#00C6E8] transition-colors hover:bg-[#132341] hover:text-cyan-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
              >
                <Pencil className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );

  const isEditingAuthEmail =
    editingField?.key === 'emailAddress' && Boolean(supabaseUserId);

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-[#050B18] text-white">
      {/* Subtle KivoSell dark navy & blue-cyan ambient glow */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-44 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-gradient-to-b from-[#1261FF]/14 via-[#00C6E8]/8 to-transparent blur-3xl" />
      </div>

      {/* Top Sticky Header */}
      <header className="pt-safe sticky top-0 z-30 border-b border-[#152544] bg-[#081020]/95 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-3 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Dashboard"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#CBD5E1] transition-colors hover:bg-[#12203A] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="min-w-0 flex-1">
            <h1 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white">
              Company Profile
            </h1>
            <p className="text-xs text-[#94A3B8] truncate">
              {isLoadingCompany
                ? 'Loading company profile...'
                : companyDetails.companyName.trim() ||
                  'Manage business profile'}
            </p>
          </div>
        </div>
      </header>

      {/* Main Scrollable Body */}
      <main className="relative z-10 mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-6 pb-20 sm:px-6">
        {isLoadingCompany && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-2xl border border-[#1B2E52] bg-[#0D1729]/95 px-4 py-3 text-xs sm:text-sm font-medium text-[#CBD5E1]"
          >
            <Loader2
              className="h-4 w-4 shrink-0 animate-spin text-[#00C6E8]"
              aria-hidden="true"
            />
            <span>Loading company profile...</span>
          </div>
        )}

        {!isLoadingCompany && companyLoadError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs sm:text-sm text-rose-200"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <AlertCircle
                className="h-4 w-4 shrink-0 text-rose-300"
                aria-hidden="true"
              />
              <span className="min-w-0 break-words">{companyLoadError}</span>
            </div>
            <button
              type="button"
              onClick={() => void loadSupabaseCompany()}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-rose-400/35 bg-rose-500/15 px-3 text-xs font-semibold text-white hover:bg-rose-500/25"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Retry</span>
            </button>
          </div>
        )}

        {!isLoadingCompany &&
          !companyLoadError &&
          isTeamMemberReadOnly &&
          activeWorkspace && (
            <div
              role="status"
              className="rounded-2xl border border-[#00C6E8]/35 bg-[#0D1729] px-4 py-3.5 text-xs sm:text-sm text-[#CBD5E1]"
            >
              Viewing <span className="font-semibold text-white">{activeWorkspace.companyName}</span>{' '}
              (Company #{activeWorkspace.companyId}) with role{' '}
              <span className="font-semibold text-[#00C6E8]">{activeWorkspace.role}</span>. Only the Company Owner can edit company profile details.
            </div>
          )}

        {!isLoadingCompany &&
          !companyLoadError &&
          !isTeamMemberReadOnly &&
          supabaseUserId &&
          !companyRecord && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-amber-500/10 px-4 py-3.5 text-xs sm:text-sm text-amber-100"
            >
              <p className="min-w-0 leading-relaxed">
                No company record found for your account yet. Company records
                are created during signup.
              </p>
              <button
                type="button"
                onClick={() => void loadSupabaseCompany()}
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-500/15 px-3 text-xs font-semibold text-white hover:bg-amber-500/25"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Refresh</span>
              </button>
            </div>
          )}

        {/* Top Center Square Company Logo Area with Pencil Edit Icon */}
        <section
          aria-label="Company Logo"
          className="flex flex-col items-center justify-center pt-1 pb-2"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleLogoSelected}
            className="sr-only"
          />

          <div className="relative">
            <button
              type="button"
              disabled={isUploadingLogo}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Upload or change company logo"
              className="group relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border border-[#1E355E] bg-[#0D1729] shadow-[0_16px_40px_-16px_rgba(0,198,232,0.3)] transition-colors hover:border-[#00C6E8]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C6E8] disabled:opacity-70 sm:h-32 sm:w-32"
            >
              {isUploadingLogo ? (
                <div className="flex flex-col items-center gap-1.5 text-[#00C6E8]">
                  <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
                  <span className="text-[11px] font-semibold">Uploading...</span>
                </div>
              ) : companyDetails.businessLogoUrl ? (
                <img
                  src={companyDetails.businessLogoUrl}
                  alt={companyDetails.companyName || 'Company Logo'}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-[#94A3B8] group-hover:text-[#00C6E8]">
                  <Building2
                    className="h-9 w-9 text-[#00C6E8]"
                    aria-hidden="true"
                  />
                  <span className="text-[11px] font-semibold">Add Logo</span>
                </div>
              )}
            </button>

            <button
              type="button"
              disabled={isUploadingLogo}
              onClick={() => fileInputRef.current?.click()}
              aria-label="Edit company logo"
              className="absolute -bottom-2 -right-2 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#1E355E] bg-gradient-to-r from-[#1261FF] to-[#00C6E8] text-white shadow-lg transition-transform hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 disabled:opacity-60"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {companyDetails.businessLogoUrl && (
            <button
              type="button"
              disabled={isUploadingLogo}
              onClick={() => fileInputRef.current?.click()}
              className="mt-4 text-xs font-semibold text-[#00C6E8] hover:text-cyan-300 disabled:opacity-60"
            >
              {isUploadingLogo ? 'Uploading Logo...' : 'Change Company Logo'}
            </button>
          )}
        </section>

        {/* Section 1: Basic Company Details */}
        {renderFieldSection('BASIC COMPANY DETAILS', BASIC_DETAILS_FIELDS)}

        {/* Section 2: Business Information */}
        {renderFieldSection('BUSINESS INFORMATION', BUSINESS_INFO_FIELDS)}

        {/* Section 3: Social Media */}
        {renderFieldSection('SOCIAL MEDIA', SOCIAL_MEDIA_FIELDS)}
      </main>

      {/* Edit Field Modal / Bottom Sheet */}
      {editingField && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-field-heading"
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
        >
          <button
            type="button"
            aria-label="Close edit dialog"
            disabled={isSavingField}
            onClick={() => {
              if (!isSavingField) setEditingField(null);
            }}
            className="fixed inset-0 bg-[#020612]/80 backdrop-blur-sm"
          />

          <form
            onSubmit={handleSaveField}
            noValidate
            className="relative z-10 w-full max-w-md rounded-t-3xl border border-[#1B2E52] bg-[#0D1729] p-5 pb-7 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.95)] sm:rounded-3xl sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <h2
                id="edit-profile-field-heading"
                className="font-display text-lg font-bold text-white"
              >
                Edit {editingField.label}
              </h2>

              <button
                type="button"
                disabled={isSavingField}
                onClick={() => setEditingField(null)}
                aria-label="Close dialog"
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-[#94A3B8] hover:bg-[#14223D] hover:text-white disabled:opacity-50"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4">
              <label
                htmlFor="company-profile-field-input"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#94A3B8]"
              >
                {editingField.label}
              </label>

              {editingField.inputKind === 'textarea' ? (
                <textarea
                  id="company-profile-field-input"
                  ref={(el) => {
                    modalInputRef.current = el;
                  }}
                  rows={3}
                  disabled={isSavingField}
                  value={draftValue}
                  onChange={(e) => {
                    setDraftValue(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder={editingField.placeholder}
                  className="w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none disabled:opacity-60"
                />
              ) : editingField.inputKind === 'select' && editingField.options ? (
                <select
                  id="company-profile-field-input"
                  ref={(el) => {
                    modalInputRef.current = el;
                  }}
                  disabled={isSavingField}
                  value={
                    draftValue || (editingField.key === 'currency' ? 'INR' : '')
                  }
                  onChange={(e) => {
                    setDraftValue(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm text-white focus:border-[#00C6E8] focus:outline-none disabled:opacity-60"
                >
                  {editingField.key !== 'currency' && (
                    <option value="">Select {editingField.label}</option>
                  )}
                  {editingField.options.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="company-profile-field-input"
                  ref={(el) => {
                    modalInputRef.current = el;
                  }}
                  type={editingField.inputKind || 'text'}
                  disabled={isSavingField || isEditingAuthEmail}
                  readOnly={isEditingAuthEmail}
                  value={draftValue}
                  onChange={(e) => {
                    setDraftValue(e.target.value);
                    if (validationError) setValidationError(null);
                  }}
                  placeholder={editingField.placeholder}
                  className="h-12 w-full rounded-xl border border-[#1E355E] bg-[#071021] px-4 text-sm text-white placeholder:text-slate-500 focus:border-[#00C6E8] focus:outline-none disabled:opacity-60"
                />
              )}

              {isEditingAuthEmail && (
                <p className="mt-2 text-xs text-[#94A3B8]">
                  Email is linked to your signed-in Supabase Auth account.
                </p>
              )}

              {validationError && (
                <p role="alert" className="mt-2 text-xs font-medium text-rose-300">
                  {validationError}
                </p>
              )}
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isSavingField}
                onClick={() => setEditingField(null)}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#1E355E] bg-[#081020] px-4 text-sm font-semibold text-[#CBD5E1] transition-colors hover:border-[#2C4B84] hover:text-white disabled:opacity-50"
              >
                {isEditingAuthEmail ? 'Close' : 'Cancel'}
              </button>

              {!isEditingAuthEmail && (
                <button
                  type="submit"
                  disabled={isSavingField}
                  className="inline-flex min-h-[44px] min-w-[96px] items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1261FF] to-[#00C6E8] px-5 text-sm font-bold text-white shadow-[0_10px_24px_-8px_rgba(0,198,232,0.55)] hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
                >
                  {isSavingField ? (
                    <>
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <span>Save</span>
                  )}
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {toastMessage && (() => {
        const isError = /unable|could not|failed|failure|error|cannot|not found|please enter|invalid|denied/i.test(toastMessage);
        return (
          <div
            role={isError ? 'alert' : 'status'}
            aria-live={isError ? 'assertive' : 'polite'}
            className={`fixed bottom-6 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-medium text-white shadow-2xl backdrop-blur-md sm:text-sm ${isError ? 'border-rose-400/50 bg-[#25111A]/95' : 'border-emerald-400/45 bg-[#0D211D]/95'}`}
          >
            <span className="flex min-w-0 flex-1 items-center gap-2">
              {isError ? <AlertCircle className="h-5 w-5 shrink-0 text-rose-300" aria-hidden="true" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-300" aria-hidden="true" />}
              <span>{toastMessage}</span>
            </span>
            <button type="button" onClick={() => setToastMessage(null)} aria-label="Dismiss notification" className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#94A3B8] hover:text-white">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })()}
    </div>
  );
}
