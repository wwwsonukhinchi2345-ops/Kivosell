/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { User } from '@supabase/supabase-js';
import { useEffect, useRef, useState } from 'react';
import {
  AuthBottomSheet,
  type AuthSheetMode,
} from './components/auth/AuthBottomSheet';
import { AuthSuccessView } from './components/auth/AuthSuccessView';
import { OnboardingCompleteView } from './components/onboarding/OnboardingCompleteView';
import { DEFAULT_DIAL_CODE } from './constants/countryCodes';
import { getSupabaseClient } from './lib/supabase';
import { hasMatchingPhoneAuthSession } from './utils/phoneAuthSession';
import { AccountRecoveryPage } from './pages/AccountRecoveryPage';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { MerchantPortalPage } from './pages/MerchantPortalPage';
import { OnboardingPage } from './pages/OnboardingPage';
import { OtpVerificationPage } from './pages/OtpVerificationPage';
import { PublicCataloguePage } from './pages/PublicCataloguePage';
import { PublicStorefrontPage } from './pages/PublicStorefrontPage';
import { PublicPaymentCheckoutPage } from './pages/PublicPaymentCheckoutPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { SignupPage } from './pages/SignupPage';
import {
  ensureCompanyForUser,
  fetchOwnCompany,
  signOutSupabase,
} from './services/companiesService';
import {
  fetchActiveTeamMemberships,
  listPendingTeamInvitesViaFunction,
} from './services/teamAccessService';
import type {
  AuthSubmissionPayload,
  OtpFlowMode,
  OtpVerificationPayload,
  PhoneFormValues,
  SignupFormValues,
} from './types/auth';
import type {
  OnboardingFormData,
  OnboardingStepNumber,
} from './types/onboarding';
import {
  clearTeamInviteContext,
  extractInviteUrlSignals,
  getInviteCompanyIdFromMetadata,
  getTeamInviteContext,
  setTeamInviteContext,
  userHasInviteMetadata,
} from './utils/teamInviteContext';

type ActiveScreen =
  | 'signup'
  | 'login'
  | 'recovery'
  | 'reset-password'
  | 'otp'
  | 'auth-success'
  | 'onboarding'
  | 'completed'
  | 'dashboard';

function getInitialRecoveryUrlState(): {
  isRecovery: boolean;
  errorMessage: string | null;
} {
  if (typeof window === 'undefined') {
    return { isRecovery: false, errorMessage: null };
  }

  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const searchParams = new URLSearchParams(window.location.search);
  const rawHash = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hashParams = new URLSearchParams(rawHash);

  const isResetPath = pathname === '/reset-password';
  const mode = searchParams.get('mode');
  const searchType = searchParams.get('type');
  const hashType = hashParams.get('type');
  const hasTokenHash = Boolean(searchParams.get('token_hash'));
  const errorCode =
    searchParams.get('error_code') || hashParams.get('error_code');
  const errorDescription =
    searchParams.get('error_description') || hashParams.get('error_description');

  const isRecovery =
    isResetPath ||
    mode === 'reset-password' ||
    searchType === 'recovery' ||
    hashType === 'recovery' ||
    (hasTokenHash && searchType === 'recovery');

  const normalizedError =
    isRecovery && (errorDescription || errorCode)
      ? errorDescription ||
        'This password reset link is invalid or has expired. Please request a new password reset email.'
      : null;

  return { isRecovery, errorMessage: normalizedError };
}

function clearRecoveryUrlState() {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (url.pathname.replace(/\/+$/, '') === '/reset-password') {
    url.pathname = '/';
  }
  url.searchParams.delete('mode');
  url.searchParams.delete('type');
  url.searchParams.delete('code');
  url.searchParams.delete('token_hash');
  url.searchParams.delete('error');
  url.searchParams.delete('error_code');
  url.searchParams.delete('error_description');
  url.hash = '';
  window.history.replaceState({}, '', url.toString());
}

function clearInviteUrlParams() {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  url.searchParams.delete('code');
  url.searchParams.delete('token_hash');
  url.searchParams.delete('type');
  url.searchParams.delete('mode');
  url.searchParams.delete('invite');
  url.searchParams.delete('company_id');
  url.searchParams.delete('invited_company_id');
  url.searchParams.delete('error');
  url.searchParams.delete('error_code');
  url.searchParams.delete('error_description');
  if (url.hash && url.hash.includes('access_token=')) {
    url.hash = '';
  }
  window.history.replaceState({}, '', url.toString());
}

export default function App() {
  const [initialRecoveryState] = useState(() => getInitialRecoveryUrlState());
  const [initialInviteSignals] = useState(() => {
    const signals = extractInviteUrlSignals();
    if (signals.isInviteUrl) {
      setTeamInviteContext({
        isInviteFlow: true,
        companyIdHint: signals.companyIdHint,
        capturedAt: Date.now(),
      });
    }
    return signals;
  });
  const isPasswordRecoveryRef = useRef<boolean>(
    initialRecoveryState.isRecovery
  );
  const [recoveryUrlError, setRecoveryUrlError] = useState<string | null>(
    initialRecoveryState.errorMessage
  );
  const [inviteUrlError, setInviteUrlError] = useState<string | null>(
    initialInviteSignals.errorMessage
  );
  const [loginInitialMethod, setLoginInitialMethod] = useState<
    'mobile' | 'email'
  >('mobile');
  const [loginInitialEmailView, setLoginInitialEmailView] = useState<
    'signin' | 'forgot-password'
  >('signin');
  const [loginNavVersion, setLoginNavVersion] = useState(0);

  const [publicPayCode, setPublicPayCode] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const code = new URLSearchParams(window.location.search).get('pay');
    return code && code.trim() ? code.trim() : null;
  });
  const [publicCatalogueSlug, setPublicCatalogueSlug] = useState<string | null>(
    () => {
      if (typeof window === 'undefined') return null;
      const slug = new URLSearchParams(window.location.search).get('catalogue');
      return slug && slug.trim() ? slug.trim() : null;
    }
  );
  const [isWebPortalStandalone, setIsWebPortalStandalone] = useState<boolean>(
    () => {
      if (typeof window === 'undefined') return false;
      const params = new URLSearchParams(window.location.search);
      return (
        window.location.pathname === '/web' || params.get('portal') === 'web'
      );
    }
  );
  const [activeScreen, setActiveScreen] = useState<ActiveScreen>(() =>
    initialRecoveryState.isRecovery ? 'reset-password' : 'signup'
  );
  const activeScreenRef = useRef<ActiveScreen>(activeScreen);
  activeScreenRef.current = activeScreen;

  const [supabaseUser, setSupabaseUser] = useState<User | null>(null);
  const [pendingCompanyName, setPendingCompanyName] = useState<string>('');
  const pendingCompanyNameRef = useRef<string>(pendingCompanyName);
  pendingCompanyNameRef.current = pendingCompanyName;

  const [signupValues, setSignupValues] = useState<SignupFormValues>({
    companyName: '',
    dialCode: DEFAULT_DIAL_CODE,
    phoneNumber: '',
  });
  const [loginValues, setLoginValues] = useState<PhoneFormValues>({
    dialCode: DEFAULT_DIAL_CODE,
    phoneNumber: '',
  });
  const [recoveryValues, setRecoveryValues] = useState<PhoneFormValues>({
    dialCode: DEFAULT_DIAL_CODE,
    phoneNumber: '',
  });
  const [recoveryOrigin, setRecoveryOrigin] = useState<'signup' | 'login'>(
    'signup'
  );
  const [sessionOrigin, setSessionOrigin] = useState<'signup' | 'login'>(
    'signup'
  );
  const [loginOtpOrigin, setLoginOtpOrigin] = useState<'sheet' | 'login-page'>(
    'sheet'
  );
  const [authSheetMode, setAuthSheetMode] = useState<AuthSheetMode>(null);
  const authSheetModeRef = useRef<AuthSheetMode>(authSheetMode);
  authSheetModeRef.current = authSheetMode;
  const [otpMode, setOtpMode] = useState<OtpFlowMode>('signup');
  const [authPayload, setAuthPayload] = useState<AuthSubmissionPayload | null>(
    null
  );
  const [verifiedAuth, setVerifiedAuth] =
    useState<OtpVerificationPayload | null>(null);

  const [currentStep, setCurrentStep] = useState<OnboardingStepNumber>(1);
  const [hasCompletedOnboarding, setHasCompletedOnboarding] =
    useState<boolean>(false);
  const [onboardingData, setOnboardingData] = useState<OnboardingFormData>({
    businessType: null,
    productCount: null,
    businessAge: null,
    productCategory: null,
    otherProductCategory: '',
    resellerCount: null,
  });

  useEffect(() => {
    return () => {
    };
  }, []);

  // Hydrate and subscribe to Supabase Auth session across page refreshes & email confirmation redirects
  useEffect(() => {
    let active = true;
    let subscription: { unsubscribe: () => void } | null = null;
    let lastSyncedUserId: string | null = null;

    const syncPendingCompanyAndRoute = async (
      user: User | null,
      eventName?: string
    ) => {
      if (!active) return;
      setSupabaseUser(user);

      if (!user) {
        lastSyncedUserId = null;
        if (eventName === 'SIGNED_OUT') {
          setPendingCompanyName('');
          setInviteUrlError(null);
          clearTeamInviteContext();
        }
        return;
      }

      if (
        eventName === 'PASSWORD_RECOVERY' ||
        isPasswordRecoveryRef.current ||
        activeScreenRef.current === 'reset-password'
      ) {
        isPasswordRecoveryRef.current = true;
        if (typeof window !== 'undefined') {
          const resetUrl = new URL(window.location.href);
          const cleanPath = resetUrl.pathname.replace(/\/+$/, '') || '/';
          if (
            cleanPath !== '/reset-password' &&
            resetUrl.searchParams.get('mode') !== 'reset-password'
          ) {
            resetUrl.searchParams.set('mode', 'reset-password');
            window.history.replaceState({}, '', resetUrl.toString());
          }
        }
        setAuthSheetMode(null);
        setActiveScreen('reset-password');
        return;
      }

      if (userHasInviteMetadata(user)) {
        const metaCompanyId = getInviteCompanyIdFromMetadata(user);
        const existingCtx = getTeamInviteContext();
        setPendingCompanyName('');
        setTeamInviteContext({
          isInviteFlow: true,
          companyIdHint: existingCtx?.companyIdHint ?? metaCompanyId,
          emailHint: user.email?.trim().toLowerCase() ?? existingCtx?.emailHint ?? null,
          capturedAt: existingCtx?.capturedAt ?? Date.now(),
        });
      }

      // Skip redundant company creation checks if already synced for this user
      // unless explicitly signing in from an unauthenticated state
      const shouldEnsureCompany =
        lastSyncedUserId !== user.id || eventName === 'SIGNED_IN';

      let resolvedCompanyName = '';
      if (shouldEnsureCompany) {
        lastSyncedUserId = user.id;
        const existing = await fetchOwnCompany();
        if (!active) return;

        resolvedCompanyName = existing.company?.company_name ?? '';
        if (existing.ok && !existing.company) {
          const metaCompany =
            typeof user.user_metadata?.company_name === 'string'
              ? user.user_metadata.company_name.trim()
              : '';
          const candidate =
            pendingCompanyNameRef.current.trim() || metaCompany;
          let isInviteSession =
            userHasInviteMetadata(user) ||
            Boolean(getTeamInviteContext()?.isInviteFlow);

          if (!isInviteSession) {
            const pendingCheck = await listPendingTeamInvitesViaFunction();
            if (!active) return;
            if (pendingCheck.ok && pendingCheck.invites.length > 0) {
              isInviteSession = true;
              setPendingCompanyName('');
              setTeamInviteContext({
                isInviteFlow: true,
                companyIdHint: pendingCheck.invites[0].companyId,
                emailHint: user.email?.trim().toLowerCase() ?? null,
                capturedAt: Date.now(),
              });
            }
          } else {
            setPendingCompanyName('');
          }

          if (candidate && !isInviteSession) {
            const activeMemberships = await fetchActiveTeamMemberships();
            if (!active) return;
            if (activeMemberships.length === 0) {
              const created = await ensureCompanyForUser(candidate);
              if (active && created.ok && created.company) {
                resolvedCompanyName = created.company.company_name ?? '';
              }
            }
          }
        }
      }

      if (!active) return;

      if (resolvedCompanyName) {
        setSignupValues((prev) =>
          prev.companyName === resolvedCompanyName
            ? prev
            : { ...prev, companyName: resolvedCompanyName }
        );
      }

      // Do not hijack explicit Owner signup sheet submission (unless user is on an invite flow)
      const isExplicitOwnerSignupSheet =
        authSheetModeRef.current === 'signup' &&
        eventName === 'SIGNED_IN' &&
        !userHasInviteMetadata(user) &&
        !getTeamInviteContext()?.isInviteFlow;

      if (
        !isExplicitOwnerSignupSheet &&
        (activeScreenRef.current === 'signup' ||
          activeScreenRef.current === 'login')
      ) {
        setAuthSheetMode(null);
        setSessionOrigin('login');
        setActiveScreen('dashboard');
      }
    };

    getSupabaseClient().then(async (supabase) => {
      if (!active || !supabase) return;

      if (
        initialInviteSignals.tokenHash &&
        (initialInviteSignals.urlType === 'invite' ||
          initialInviteSignals.urlType === 'signup')
      ) {
        const currentSession = await supabase.auth.getSession();
        if (!active) return;
        if (currentSession.data.session) {
          clearInviteUrlParams();
        } else {
          const { error } = await supabase.auth.verifyOtp({
            token_hash: initialInviteSignals.tokenHash,
            type:
              initialInviteSignals.urlType === 'signup' ? 'signup' : 'invite',
          });
          if (!active) return;
          if (error) {
            setInviteUrlError(
              error.message ||
                'This invitation or verification link is invalid or has expired. Sign in with your invited email or request a new invitation.'
            );
          } else {
            clearInviteUrlParams();
          }
        }
      } else if (
        initialInviteSignals.hashType === 'invite' &&
        initialInviteSignals.hashAccessToken &&
        initialInviteSignals.hashRefreshToken
      ) {
        const currentSession = await supabase.auth.getSession();
        if (!active) return;
        if (!currentSession.data.session) {
          const restored = await supabase.auth.setSession({
            access_token: initialInviteSignals.hashAccessToken,
            refresh_token: initialInviteSignals.hashRefreshToken,
          });
          if (!active) return;
          if (restored.error) {
            setInviteUrlError(
              restored.error.message ||
                'Unable to open this team invitation link. Please sign in with your invited email.'
            );
          } else {
            clearInviteUrlParams();
          }
        } else {
          clearInviteUrlParams();
        }
      } else if (
        initialInviteSignals.queryCode &&
        !isPasswordRecoveryRef.current
      ) {
        const currentSession = await supabase.auth.getSession();
        if (!active) return;
        if (currentSession.data.session) {
          clearInviteUrlParams();
        }
      } else if (
        initialInviteSignals.isInviteUrl &&
        initialInviteSignals.errorMessage
      ) {
        clearInviteUrlParams();
      }

      // onAuthStateChange emits INITIAL_SESSION immediately on subscription in supabase-js v2
      const { data: listener } = supabase.auth.onAuthStateChange(
        (event, session) => {
          void syncPendingCompanyAndRoute(session?.user ?? null, event);
        }
      );
      subscription = listener.subscription;
    });

    return () => {
      active = false;
      subscription?.unsubscribe();
    };
  }, [initialInviteSignals]);

  const handleSignupContinue = (companyName: string) => {
    setSignupValues((prev) => ({ ...prev, companyName }));
    setPendingCompanyName(companyName);
    setAuthSheetMode('signup');
  };

  const handleSignupPhoneOtp = (payload: AuthSubmissionPayload) => {
    setSignupValues((prev) => ({ ...prev, companyName: payload.companyName }));
    setPendingCompanyName(payload.companyName);
    setVerifiedAuth(null);
    setAuthPayload(payload);
    setOtpMode('signup');
    setActiveScreen('otp');
  };

  const handleEmailAuthSuccess = async (payload: {
    mode: 'signup' | 'signin';
    user: User;
    companyName: string;
  }) => {
    setAuthSheetMode(null);
    setSupabaseUser(payload.user);

    const isInviteFlow =
      userHasInviteMetadata(payload.user) ||
      Boolean(getTeamInviteContext()?.isInviteFlow);

    if (isInviteFlow) {
      setPendingCompanyName('');
      setSessionOrigin('login');
      setActiveScreen('dashboard');
      return;
    }

    if (payload.mode === 'signup') {
      const pendingCheck = await listPendingTeamInvitesViaFunction();
      if (pendingCheck.ok && pendingCheck.invites.length > 0) {
        setPendingCompanyName('');
        setTeamInviteContext({
          isInviteFlow: true,
          companyIdHint: pendingCheck.invites[0].companyId,
          emailHint: payload.user.email?.trim().toLowerCase() ?? null,
          capturedAt: Date.now(),
        });
        setSessionOrigin('login');
        setActiveScreen('dashboard');
        return;
      }

      if (payload.companyName) {
        setPendingCompanyName(payload.companyName);
        setSignupValues((prev) => ({ ...prev, companyName: payload.companyName }));
      }
      setSessionOrigin('signup');
      setHasCompletedOnboarding(false);
      setCurrentStep(1);
      setActiveScreen('onboarding');
      return;
    }

    if (payload.companyName) {
      setPendingCompanyName(payload.companyName);
      setSignupValues((prev) => ({ ...prev, companyName: payload.companyName }));
    }
    setSessionOrigin('login');
    setActiveScreen('dashboard');
  };

  const handleLoginEmailSignedIn = (payload: {
    user: User;
    companyName: string;
  }) => {
    setSupabaseUser(payload.user);
    const isInviteFlow =
      userHasInviteMetadata(payload.user) ||
      Boolean(getTeamInviteContext()?.isInviteFlow);
    if (!isInviteFlow && payload.companyName) {
      setPendingCompanyName(payload.companyName);
      setSignupValues((prev) => ({ ...prev, companyName: payload.companyName }));
    } else if (isInviteFlow) {
      setPendingCompanyName('');
    }
    setSessionOrigin('login');
    setActiveScreen('dashboard');
  };

  const handleLoginToOtp = (
    payload: AuthSubmissionPayload,
    values: PhoneFormValues
  ) => {
    setLoginOtpOrigin('login-page');
    setVerifiedAuth(null);
    setAuthPayload(payload);
    setLoginValues(values);
    setOtpMode('login');
    setActiveScreen('otp');
  };

  const handleRecoveryToOtp = (
    payload: AuthSubmissionPayload,
    values: PhoneFormValues
  ) => {
    setVerifiedAuth(null);
    setAuthPayload(payload);
    setRecoveryValues(values);
    setOtpMode('recovery');
    setActiveScreen('otp');
  };

  const handleOtpVerified = async (verificationPayload: OtpVerificationPayload) => {
    if (!/^\d{6}$/.test(verificationPayload.token ?? '')) {
      return;
    }

    if (verificationPayload.mode === 'signup' || verificationPayload.mode === 'login') {
      const supabase = await getSupabaseClient();
      const { data, error } = supabase
        ? await supabase.auth.getSession()
        : { data: { session: null }, error: new Error('Supabase is not configured.') };
      const sessionUser = data.session?.user ?? null;
      if (
        error ||
        !sessionUser ||
        !hasMatchingPhoneAuthSession(
          verificationPayload.provider,
          sessionUser?.phone,
          verificationPayload.e164Phone
        )
      ) {
        setVerifiedAuth(null);
        setSupabaseUser(null);
        setActiveScreen(verificationPayload.mode === 'signup' ? 'signup' : 'login');
        return;
      }
      setSupabaseUser(sessionUser);
    }

    setVerifiedAuth(verificationPayload);

    if (verificationPayload.mode === 'signup') {
      let companyResult: Awaited<ReturnType<typeof ensureCompanyForUser>>;
      try {
        companyResult = await ensureCompanyForUser(verificationPayload.companyName);
      } catch {
        companyResult = { ok: false, company: null };
      }

      if (!companyResult.ok) {
        await signOutSupabase();
        setSupabaseUser(null);
        setVerifiedAuth(null);
        setAuthPayload(null);
        setPendingCompanyName(verificationPayload.companyName);
        setActiveScreen('signup');
        return;
      }

      // Supabase OTP signup can also authenticate a phone number that already
      // belongs to an account. Reusing its existing company must not restart
      // first-time onboarding or overwrite the owner's existing business flow.
      if (!companyResult.created && companyResult.company) {
        setPendingCompanyName('');
        setSessionOrigin('login');
        setActiveScreen('dashboard');
        return;
      }

      setSessionOrigin('signup');
      setHasCompletedOnboarding(false);
      setActiveScreen('auth-success');
      return;
    }

    if (verificationPayload.mode === 'login') {
      setSessionOrigin('login');
      setActiveScreen('auth-success');
      return;
    }

    // Account recovery flow
    setActiveScreen('auth-success');
  };

  const handleOtpChangeNumber = () => {
    if (otpMode === 'login') {
      if (loginOtpOrigin === 'sheet') {
        setActiveScreen('signup');
        setAuthSheetMode('signin');
      } else {
        setActiveScreen('login');
      }
    } else if (otpMode === 'recovery') {
      setActiveScreen('recovery');
    } else {
      setActiveScreen('signup');
      setAuthSheetMode('signup');
    }
  };

  // Resolve customer storefronts from their KivoSell subdomain.
  // Root app hosts (kivosell.store / www.kivosell.store) keep the normal app flow.
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname.toLowerCase();
    const storeHostMatch = hostname.match(/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)\\.kivosell\\.store$/);
    if (storeHostMatch && storeHostMatch[1] !== 'www') {
      return <PublicStorefrontPage slug={storeHostMatch[1]} />;
    }
  }

  if (publicPayCode) {
    return (
      <PublicPaymentCheckoutPage
        linkCode={publicPayCode}
        onExit={() => {
          setPublicPayCode(null);
          if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.delete('pay');
            window.history.replaceState({}, '', url.toString());
          }
        }}
      />
    );
  }

  if (publicCatalogueSlug) {
    return (
      <PublicCataloguePage
        slug={publicCatalogueSlug}
        onExit={() => {
          setPublicCatalogueSlug(null);
          if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.delete('catalogue');
            window.history.replaceState({}, '', url.toString());
          }
        }}
      />
    );
  }

  if (isWebPortalStandalone) {
    return (
      <MerchantPortalPage
        authUser={
          supabaseUser
            ? { id: supabaseUser.id, email: supabaseUser.email }
            : null
        }
        businessName={signupValues.companyName.trim() || undefined}
        merchantPhone={verifiedAuth?.e164Phone || authPayload?.e164Phone}
        onSignOut={() => {
          void signOutSupabase();
          setSupabaseUser(null);
          setPendingCompanyName('');
          setSignupValues((prev) => ({ ...prev, companyName: '' }));
          setVerifiedAuth(null);
          setAuthPayload(null);
          setHasCompletedOnboarding(false);
          setIsWebPortalStandalone(false);
          if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.delete('portal');
            if (url.pathname === '/web') {
              url.pathname = '/';
            }
            window.history.replaceState({}, '', url.toString());
          }
          setActiveScreen('login');
        }}
      />
    );
  }

  if (activeScreen === 'reset-password') {
    const exitResetToLogin = (
      emailView: 'signin' | 'forgot-password'
    ) => {
      isPasswordRecoveryRef.current = false;
      setRecoveryUrlError(null);
      clearRecoveryUrlState();
      setLoginInitialMethod('email');
      setLoginInitialEmailView(emailView);
      setLoginNavVersion((prev) => prev + 1);
      setActiveScreen('login');
    };

    return (
      <ResetPasswordPage
        recoveryErrorFromUrl={recoveryUrlError}
        onCompleteToSignIn={() => exitResetToLogin('signin')}
        onRequestNewLink={() => exitResetToLogin('forgot-password')}
        onBackToSignIn={() => {
          void signOutSupabase();
          exitResetToLogin('signin');
        }}
      />
    );
  }

  if (activeScreen === 'login') {
    return (
      <LoginPage
        key={`login-${loginNavVersion}`}
        initialValues={loginValues}
        initialMethod={loginInitialMethod}
        initialEmailView={loginInitialEmailView}
        pendingCompanyName={pendingCompanyName}
        onSubmitToOtp={handleLoginToOtp}
        onTruecallerVerified={handleOtpVerified}
        onEmailSignedIn={handleLoginEmailSignedIn}
        onForgotLogin={() => {
          setRecoveryOrigin('login');
          setActiveScreen('recovery');
        }}
        onNavigateToSignup={() => setActiveScreen('signup')}
      />
    );
  }

  if (activeScreen === 'recovery') {
    return (
      <AccountRecoveryPage
        initialValues={recoveryValues}
        onBack={() => setActiveScreen(recoveryOrigin)}
        onBackToSignIn={() => {
          setLoginInitialMethod('mobile');
          setLoginInitialEmailView('signin');
          setLoginNavVersion((prev) => prev + 1);
          setActiveScreen('login');
        }}
        onSubmitToOtp={handleRecoveryToOtp}
      />
    );
  }

  if (activeScreen === 'otp' && authPayload) {
    return (
      <OtpVerificationPage
        key={`${otpMode}-${authPayload.e164Phone}`}
        authPayload={authPayload}
        mode={otpMode}
        onChangeNumber={handleOtpChangeNumber}
        onVerified={handleOtpVerified}
      />
    );
  }

  if (activeScreen === 'auth-success' && verifiedAuth) {
    return (
      <AuthSuccessView
        verification={verifiedAuth}
        onGoToSignIn={() => {
          setVerifiedAuth(null);
          setAuthPayload(null);
          setActiveScreen('login');
        }}
        onGoToOnboarding={() => {
          if (verifiedAuth.mode !== 'signup') return;
          setCurrentStep(1);
          setActiveScreen('onboarding');
        }}
        onGoToDashboard={() => {
          if (verifiedAuth.mode !== 'login' || !supabaseUser) return;
          setSessionOrigin('login');
          setActiveScreen('dashboard');
        }}
      />
    );
  }

  const isSupabaseAuthenticated = Boolean(supabaseUser);
  const hasValidOtpToken = /^\d{6}$/.test(verifiedAuth?.token ?? '');
  const isSignupVerified =
    verifiedAuth?.mode === 'signup' &&
    hasValidOtpToken &&
    isSupabaseAuthenticated &&
    supabaseUser?.phone === verifiedAuth.e164Phone;
  const isLoginVerified =
    verifiedAuth?.mode === 'login' && hasValidOtpToken && isSupabaseAuthenticated;
  const isSignupSessionActive =
    isSignupVerified || (isSupabaseAuthenticated && sessionOrigin === 'signup');

  if (activeScreen === 'completed' && isSignupSessionActive) {
    return (
      <OnboardingCompleteView
        onboardingData={onboardingData}
        onEditAnswers={() => setActiveScreen('onboarding')}
        onContinue={() => {
          setHasCompletedOnboarding(true);
          setActiveScreen('dashboard');
        }}
      />
    );
  }

  if (
    activeScreen === 'dashboard' &&
    (isSupabaseAuthenticated ||
      isLoginVerified ||
      (isSignupVerified && hasCompletedOnboarding))
  ) {
    const isSignupSession = sessionOrigin === 'signup' && isSignupSessionActive;
    return (
      <DashboardPage
        key={supabaseUser?.id || 'otp-session'}
        authUser={
          supabaseUser
            ? { id: supabaseUser.id, email: supabaseUser.email }
            : null
        }
        companyName={
          isSignupSession
            ? verifiedAuth?.companyName || signupValues.companyName
            : signupValues.companyName || undefined
        }
        phoneNumber={verifiedAuth?.e164Phone || authPayload?.e164Phone}
        onboardingData={onboardingData}
        hasCompletedOnboarding={isSignupSession && hasCompletedOnboarding}
        inviteFlowActive={
          Boolean(getTeamInviteContext()?.isInviteFlow) ||
          userHasInviteMetadata(supabaseUser)
        }
        inviteUrlError={inviteUrlError}
        onDismissInviteUrlError={() => setInviteUrlError(null)}
        onSignOut={() => {
          void signOutSupabase();
          clearTeamInviteContext();
          setSupabaseUser(null);
          setPendingCompanyName('');
          setInviteUrlError(null);
          setSignupValues((prev) => ({ ...prev, companyName: '' }));
          setVerifiedAuth(null);
          setAuthPayload(null);
          setHasCompletedOnboarding(false);
          setActiveScreen('login');
        }}
      />
    );
  }

  if (activeScreen === 'onboarding' && isSignupSessionActive) {
    return (
      <OnboardingPage
        currentStep={currentStep}
        onboardingData={onboardingData}
        onStepChange={setCurrentStep}
        onUpdateOnboardingData={setOnboardingData}
        onComplete={() => setActiveScreen('completed')}
        onBackToSignup={() => setActiveScreen('signup')}
      />
    );
  }

  return (
    <>
      <SignupPage
        initialCompanyName={signupValues.companyName}
        onContinue={handleSignupContinue}
        onPhoneSignup={handleSignupPhoneOtp}
        onForgotLogin={() => {
          setRecoveryOrigin('signup');
          setActiveScreen('recovery');
        }}
        onSignIn={() => setAuthSheetMode('signin')}
      />

      <AuthBottomSheet
        mode={authSheetMode}
        initialCompanyName={signupValues.companyName}
        pendingCompanyName={pendingCompanyName}
        onClose={() => {
          setAuthSheetMode(null)
        }}
        onEmailAuthSuccess={handleEmailAuthSuccess}
        onPendingConfirmationCreated={({ companyName }) => {
          if (companyName) {
            setPendingCompanyName(companyName);
          }
        }}
      />
    </>
  );
}
