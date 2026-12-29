import { AudioSynth } from './core/AudioSynth.js';
import { Engine } from './core/Engine.js';
import { InputManager } from './core/InputManager.js';
import { LevelManager } from './levels/LevelManager.js';
import { CanvasRenderer } from './renderer/CanvasRenderer.js';
import { SupabaseService } from './services/SupabaseService.js';

const canvas = document.getElementById('game');
const renderer = new CanvasRenderer(canvas);
const audio = new AudioSynth();
const input = new InputManager();
const levelManager = new LevelManager();
const supabase = new SupabaseService();

let currentUser = null;
let completedPages = new Set();
let totalRewinds = 0;
let totalPlaySeconds = 0;

const authStatus = document.getElementById('auth-status');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const btnLogin = document.getElementById('btn-login');
const btnSignup = document.getElementById('btn-signup');
const btnLogout = document.getElementById('btn-logout');

const engine = new Engine({
  input,
  audio,
  levelManager,
  onRender: (state) => renderer.render(state),
  onLevelComplete: async ({ levelId, rewinds, elapsedTime }) => {
    completedPages.add(levelId);
    totalRewinds += rewinds;
    totalPlaySeconds += Math.round(elapsedTime);

    localStorage.setItem(
      'eskiz_progress',
      JSON.stringify({
        currentIndex: levelManager.getCurrentIndex(),
        completedPages: [...completedPages],
        totalRewinds,
        totalPlaySeconds,
      })
    );

    if (currentUser) {
      await supabase.saveProgress(currentUser.id, {
        currentWorld: 1,
        currentPage: levelManager.getCurrentIndex() + 1,
        completedPages: [...completedPages],
        totalRewinds,
        totalPlaySeconds,
      });
    }
  },
});

// İlk kullanıcı etkileşiminde Web Audio kilidini aç
window.addEventListener('pointerdown', () => audio.unlock(), { once: true });
window.addEventListener('keydown', () => audio.unlock(), { once: true });

// Dokunmatik / ekran butonları
document.querySelectorAll('#touch-controls button').forEach((btn) => {
  const ctrl = btn.dataset.ctrl;
  const press = (e) => {
    e.preventDefault();
    audio.unlock();
    input.setTouchControl(ctrl, true);
  };
  const release = (e) => {
    e.preventDefault();
    input.setTouchControl(ctrl, false);
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointerleave', release);
  btn.addEventListener('pointercancel', release);
});

document.getElementById('btn-reset').addEventListener('click', () => {
  input.setTouchControl('reset', true);
});

document.getElementById('btn-mute').addEventListener('click', () => {
  audio.unlock();
  audio.toggleMute();
});

// Üye giriş / kayıt / çıkış
function updateAuthUI(session) {
  currentUser = session?.user ?? null;
  if (currentUser) {
    authStatus.textContent = `Giriş yapıldı: ${currentUser.email}`;
    btnLogout.style.display = 'inline-block';
  } else {
    authStatus.textContent = supabase.enabled ? 'Misafir mod' : 'Supabase .env bekleniyor';
    btnLogout.style.display = 'none';
  }
}

btnLogin.addEventListener('click', async () => {
  const { error } = await supabase.signInWithEmail(emailInput.value, passwordInput.value);
  if (error) alert(error.message);
});

btnSignup.addEventListener('click', async () => {
  const { error } = await supabase.signUpWithEmail(emailInput.value, passwordInput.value);
  if (error) alert(error.message);
  else alert('Kayıt isteği gönderildi. E-postanı kontrol et.');
});

btnLogout.addEventListener('click', async () => {
  await supabase.signOut();
});

supabase.getSession().then(async (session) => {
  updateAuthUI(session);
  if (session?.user) {
    const saved = await supabase.loadProgress(session.user.id);
    if (saved) {
      completedPages = new Set(saved.completed_pages || []);
      totalRewinds = saved.total_rewinds || 0;
      totalPlaySeconds = saved.total_play_seconds || 0;
      const idx = Math.max(0, (saved.current_page || 1) - 1);
      if (levelManager.goToIndex(idx)) engine.loadCurrentLevel();
    }
  }
});

supabase.onAuthStateChange((session) => updateAuthUI(session));

engine.start();