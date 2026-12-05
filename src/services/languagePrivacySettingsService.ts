import { getSupabaseClient } from '../lib/supabase';
import { resolveAccessibleCompanyWorkspaces } from './teamAccessService';

export interface LanguageSettingsResult { ok: boolean; language: string; error?: string; }
export interface PrivacySettings { visibility: 'public' | 'link-only' | 'private'; hideFromSearchEngines: boolean; showCustomerPhone: boolean; showCustomerEmail: boolean; allowCustomerDataCollection: boolean; dataRetentionDays: string; privacyPolicyUrl: string; termsUrl: string; }
export interface PrivacySettingsResult { ok: boolean; settings: PrivacySettings; error?: string; }
const DEFAULT_PRIVACY: PrivacySettings = { visibility: 'public', hideFromSearchEngines: false, showCustomerPhone: false, showCustomerEmail: false, allowCustomerDataCollection: true, dataRetentionDays: '365', privacyPolicyUrl: '', termsUrl: '' };
async function ownerContext() {
 const supabase=await getSupabaseClient(); if(!supabase) return {error:'Supabase client is not configured.'} as const;
 const access=await resolveAccessibleCompanyWorkspaces(); if(!access.ok||!access.userId) return {error:access.error||'Please sign in.'} as const;
 if(!access.activeWorkspace) return {error:'No company profile found.'} as const;
 if(!access.activeWorkspace.isOwner) return {error:'Only the company owner can manage these settings.'} as const;
 return {supabase,companyId:access.activeWorkspace.companyId,userId:access.userId};
}
export async function fetchOwnLanguageSettings(): Promise<LanguageSettingsResult> {
 const ctx=await ownerContext(); if('error' in ctx) return {ok:false,language:'English',error:ctx.error};
 const {data,error}=await ctx.supabase.from('store_settings').select('settings').eq('company_id',ctx.companyId).eq('user_id',ctx.userId).maybeSingle();
 if(error) return {ok:false,language:'English',error:error.message};
 const settings=data?.settings && typeof data.settings==='object' ? data.settings : {};
 const language=typeof settings.language==='string'?settings.language:'English';
 return {ok:true,language};
}
export async function saveOwnLanguageSettings(language:string): Promise<LanguageSettingsResult> {
 const ctx=await ownerContext(); if('error' in ctx) return {ok:false,language,error:ctx.error};
 const allowed=['English','Hindi','Gujarati','Marathi','Tamil','Telugu'];
 if(!allowed.includes(language)) return {ok:false,language,error:'Select a supported language.'};
 const {data:existing,error:readError}=await ctx.supabase.from('store_settings').select('settings').eq('company_id',ctx.companyId).eq('user_id',ctx.userId).maybeSingle();
 if(readError) return {ok:false,language,error:readError.message};
 const previous=existing?.settings&&typeof existing.settings==='object'?existing.settings:{};
 const {error}=await ctx.supabase.from('store_settings').upsert({company_id:ctx.companyId,user_id:ctx.userId,settings:{...previous,language},updated_at:new Date().toISOString()},{onConflict:'company_id'});
 if(error) return {ok:false,language,error:error.message};
 return fetchOwnLanguageSettings();
}
function mapPrivacy(row:any, storefrontOptions:any):PrivacySettings {
 const options=storefrontOptions&&typeof storefrontOptions==='object'?storefrontOptions:{};
 return {visibility:(options.privacy_visibility??options.visibility)==='private'||(options.privacy_visibility??options.visibility)==='link-only'?(options.privacy_visibility??options.visibility):'public',hideFromSearchEngines:!Boolean(row.public_store_indexable),showCustomerPhone:Boolean(row.show_customer_phone),showCustomerEmail:Boolean(row.show_customer_email),allowCustomerDataCollection:Boolean(row.allow_customer_data_collection),dataRetentionDays:String(options.data_retention_days??365),privacyPolicyUrl:row.privacy_policy_url??'',termsUrl:row.terms_url??''};
}
export async function fetchOwnPrivacySettings():Promise<PrivacySettingsResult>{
 const ctx=await ownerContext(); if('error' in ctx) return {ok:false,settings:DEFAULT_PRIVACY,error:ctx.error};
 const {data,error}=await ctx.supabase.from('privacy_settings').select('public_store_indexable,show_customer_phone,show_customer_email,allow_customer_data_collection,privacy_policy_url,terms_url').eq('company_id',ctx.companyId).eq('user_id',ctx.userId).maybeSingle();
 if(error) return {ok:false,settings:DEFAULT_PRIVACY,error:error.message};
 const {data:store,error:storeError}=await ctx.supabase.from('public_storefront_settings').select('storefront_options').eq('company_id',ctx.companyId).eq('user_id',ctx.userId).maybeSingle();
 if(storeError) return {ok:false,settings:DEFAULT_PRIVACY,error:storeError.message};
 return {ok:true,settings:data?mapPrivacy(data,store?.storefront_options):DEFAULT_PRIVACY};
}
export async function saveOwnPrivacySettings(input:PrivacySettings):Promise<PrivacySettingsResult>{
 const ctx=await ownerContext(); if('error' in ctx) return {ok:false,settings:input,error:ctx.error};
 const days=Number(input.dataRetentionDays); if(!Number.isInteger(days)||days<1||days>3650) return {ok:false,settings:input,error:'Data retention must be between 1 and 3650 days.'};
 for(const [label,value] of [['Privacy Policy URL',input.privacyPolicyUrl],['Terms URL',input.termsUrl]] as const){if(value.trim()){try{const u=new URL(value);if(!['http:','https:'].includes(u.protocol))throw new Error();}catch{return {ok:false,settings:input,error:label+' must be a valid HTTPS or HTTP URL.'};}}}
 const {error}=await ctx.supabase.from('privacy_settings').upsert({company_id:ctx.companyId,user_id:ctx.userId,public_store_indexable:!input.hideFromSearchEngines,show_customer_phone:input.showCustomerPhone,show_customer_email:input.showCustomerEmail,allow_customer_data_collection:input.allowCustomerDataCollection,privacy_policy_url:input.privacyPolicyUrl.trim()||null,terms_url:input.termsUrl.trim()||null,updated_at:new Date().toISOString()},{onConflict:'company_id'});
 if(error) return {ok:false,settings:input,error:error.message};
 const {data:store,error:storeError}=await ctx.supabase.from('public_storefront_settings').select('storefront_options').eq('company_id',ctx.companyId).eq('user_id',ctx.userId).maybeSingle();
 if(storeError) return {ok:false,settings:input,error:storeError.message};
 const previous=store?.storefront_options&&typeof store.storefront_options==='object'?store.storefront_options:{};
 const {error:storeSaveError}=await ctx.supabase.from('public_storefront_settings').upsert({company_id:ctx.companyId,user_id:ctx.userId,storefront_options:{...previous,privacy_visibility:input.visibility,data_retention_days:days},updated_at:new Date().toISOString()},{onConflict:'company_id'});
 if(storeSaveError) return {ok:false,settings:input,error:storeSaveError.message};
 return fetchOwnPrivacySettings();
}
