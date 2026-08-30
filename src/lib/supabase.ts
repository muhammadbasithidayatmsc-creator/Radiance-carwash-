import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Retrieve from Vite environment variables or localStorage override
const getSupabaseConfig = () => {
  const metaEnv = (import.meta as any).env || {};
  const envUrl = metaEnv.VITE_SUPABASE_URL || '';
  const envKey = metaEnv.VITE_SUPABASE_ANON_KEY || '';

  const localUrl = typeof window !== 'undefined' ? localStorage.getItem('radiance_supabase_url') : '';
  const localKey = typeof window !== 'undefined' ? localStorage.getItem('radiance_supabase_key') : '';

  const url = localUrl || envUrl;
  const key = localKey || envKey;

  const isConfigured = Boolean(
    url &&
    url !== 'https://your-project-id.supabase.co' &&
    key &&
    key !== 'your-anon-key-here' &&
    url.startsWith('https://')
  );

  return { url, key, isConfigured };
};

export const { url: supabaseUrl, key: supabaseAnonKey, isConfigured: isSupabaseConfigured } = getSupabaseConfig();

let supabaseInstance: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  const config = getSupabaseConfig();
  if (!config.isConfigured) return null;

  if (!supabaseInstance) {
    supabaseInstance = createClient(config.url, config.key, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return supabaseInstance;
};

export const updateSupabaseCredentials = (url: string, key: string) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('radiance_supabase_url', url.trim());
    localStorage.setItem('radiance_supabase_key', key.trim());
    supabaseInstance = null; // reset instance
    window.location.reload();
  }
};

export const clearSupabaseCredentials = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('radiance_supabase_url');
    localStorage.removeItem('radiance_supabase_key');
    supabaseInstance = null;
    window.location.reload();
  }
};

/**
 * Upload image file to Supabase Storage Bucket ('vehicle-photos' or 'expense-proofs')
 * Falls back to local object URL / base64 if Supabase is in offline mode
 */
export const uploadFileToStorage = async (
  bucket: 'vehicle-photos' | 'expense-proofs',
  file: File,
  folder = 'uploads'
): Promise<string> => {
  const client = getSupabaseClient();
  const fileExt = file.name.split('.').pop() || 'jpg';
  const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;

  if (client) {
    try {
      const { data, error } = await client.storage.from(bucket).upload(fileName, file, {
        cacheControl: '3600',
        upsert: false,
      });

      if (error) {
        console.warn(`Storage upload error to ${bucket}:`, error.message);
        // Fallback to local DataURL for preview if upload fails
        return await fileToDataUrl(file);
      }

      const { data: publicUrlData } = client.storage.from(bucket).getPublicUrl(data.path);
      return publicUrlData.publicUrl;
    } catch (e) {
      console.warn('Storage exception, using data url fallback', e);
      return await fileToDataUrl(file);
    }
  }

  // Standalone offline data URL
  return await fileToDataUrl(file);
};

export const fileToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};
