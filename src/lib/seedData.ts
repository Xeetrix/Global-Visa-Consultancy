import type { SiteSettings } from './types';

/**
 * Clean, zero-dummy-data baseline settings.
 * No fake company names, phone numbers, addresses, metrics, or sample countries
 * are ever injected automatically — all branding & content come directly from
 * Google Sheets (`Settings` tab) or edits saved via the Admin Panel.
 */
export const EMPTY_SETTINGS: SiteSettings = {
  company_name: '',
  company_name_bn: '',
  tagline: '',
  tagline_bn: '',
  logo_url: '',
  hero_image_url: '',
  phone: '',
  phone_bn: '',
  whatsapp_number: '',
  email: '',
  address: '',
  address_bn: '',
  office_hours: '',
  office_hours_bn: '',
  facebook_url: '',
  instagram_url: '',
  youtube_url: '',
  linkedin_url: '',
  hero_title: '',
  hero_title_bn: '',
  hero_subtitle: '',
  hero_subtitle_bn: '',
  stat_1_value: '',
  stat_1_label_en: '',
  stat_1_label_bn: '',
  stat_2_value: '',
  stat_2_label_en: '',
  stat_2_label_bn: '',
  stat_3_value: '',
  stat_3_label_en: '',
  stat_3_label_bn: '',
  stat_4_value: '',
  stat_4_label_en: '',
  stat_4_label_bn: '',
  whatsapp_menu_intro: '',
  whatsapp_menu_intro_bn: '',
  footer_disclaimer: '',
  footer_disclaimer_bn: '',
  ai_auto_triage_enabled: 'false',
};
