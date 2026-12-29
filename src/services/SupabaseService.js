import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export class SupabaseService {
  constructor() {
    this.enabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
    this.client = this.enabled
      ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
      : null;
  }

  async getSession() {
    if (!this.enabled) return null;
    const { data, error } = await this.client.auth.getSession();
    if (error) return null;
    return data.session;
  }

  onAuthStateChange(callback) {
    if (!this.enabled) return () => {};
    const { data } = this.client.auth.onAuthStateChange((_event, session) => {
      callback(session);
    });
    return () => data.subscription.unsubscribe();
  }

  async signInWithEmail(email, password) {
    if (!this.enabled) return { error: new Error('Supabase yapılandırılmadı.') };
    return this.client.auth.signInWithPassword({ email, password });
  }

  async signUpWithEmail(email, password) {
    if (!this.enabled) return { error: new Error('Supabase yapılandırılmadı.') };
    return this.client.auth.signUp({ email, password });
  }

  async signOut() {
    if (!this.enabled) return;
    await this.client.auth.signOut();
  }

  async loadProgress(userId) {
    if (!this.enabled || !userId) return null;
    const { data, error } = await this.client
      .from('progress')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();

    if (error) return null;
    return data;
  }

  async saveProgress(userId, payload) {
    if (!this.enabled || !userId) return { error: new Error('Oturum yok.') };
    const row = {
      user_id: userId,
      current_world: payload.currentWorld ?? 1,
      current_page: payload.currentPage ?? 1,
      completed_pages: payload.completedPages ?? [],
      total_rewinds: payload.totalRewinds ?? 0,
      total_play_seconds: payload.totalPlaySeconds ?? 0,
      updated_at: new Date().toISOString(),
    };

    return this.client
      .from('progress')
      .upsert(row, { onConflict: 'user_id' });
  }
}