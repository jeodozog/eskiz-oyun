export class CanvasRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 800;
    this.height = 450;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    this.particles = [];
    this.lastPlayerX = null;
    this.lastPlayerY = null;
    this.lastOnGround = true;
  }

  _spawnDust(x, y, count = 6, color = 'rgba(71, 85, 105, 0.55)') {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 16,
        y: y + (Math.random() - 0.5) * 4,
        vx: (Math.random() - 0.5) * 70,
        vy: -Math.random() * 45 - 10,
        r: Math.random() * 2.6 + 1.2,
        life: 1,
        decay: 0.03 + Math.random() * 0.025,
        color,
      });
    }
  }

  _drawSketchRect(ctx, x, y, w, h, strokeColor = '#1e293b', fillColor = null, lineWidth = 2) {
    ctx.save();
    if (fillColor) {
      ctx.fillStyle = fillColor;
      ctx.fillRect(x, y, w, h);
    }
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth;
    ctx.beginPath();
    // Çift hafif çizim çizgisi (el çizimi hissi)
    ctx.rect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.moveTo(x - 1, y + 2);
    ctx.lineTo(x + w + 1, y + 1);
    ctx.moveTo(x + 1, y + h - 1);
    ctx.lineTo(x + w + 2, y + h);
    ctx.stroke();
    ctx.restore();
  }

  render(state) {
    const ctx = this.ctx;
    const { level, player, keys, hazards, gates, compassRing, isRewinding } = state;

    // Hareket / iniş grafit tozu üretimi
    if (this.lastOnGround !== null) {
      if (!this.lastOnGround && player.onGround) {
        this._spawnDust(player.x + player.w / 2, player.y + player.h, 8);
      } else if (player.onGround && this.lastPlayerX !== null && Math.abs(player.x - this.lastPlayerX) > 1.5 && Math.random() < 0.35) {
        this._spawnDust(player.x + player.w / 2, player.y + player.h, 1);
      }
    }
    if (isRewinding && Math.random() < 0.6) {
      this._spawnDust(player.x + player.w / 2, player.y + player.h / 2, 2, 'rgba(190, 18, 60, 0.45)');
    }
    this.lastPlayerX = player.x;
    this.lastPlayerY = player.y;
    this.lastOnGround = player.onGround;

    // 1. Sıcak defter kâğıdı gradyanı
    const bgGrad = ctx.createLinearGradient(0, 0, this.width, 0);
    if (isRewinding) {
      bgGrad.addColorStop(0, '#e9dfd1');
      bgGrad.addColorStop(0.08, '#f5efe6');
      bgGrad.addColorStop(1, '#ede4d8');
    } else {
      bgGrad.addColorStop(0, '#efe8da');
      bgGrad.addColorStop(0.07, '#fdfaf3');
      bgGrad.addColorStop(0.95, '#fbf7ef');
      bgGrad.addColorStop(1, '#efe7d8');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Defter yatay satır çizgileri
    ctx.strokeStyle = 'rgba(71, 105, 148, 0.14)';
    ctx.lineWidth = 1;
    for (let y = 36; y < this.height; y += 30) {
      ctx.beginPath();
      ctx.moveTo(42, y);
      ctx.lineTo(this.width - 10, y);
      ctx.stroke();
    }

    // Kırmızı kenar boşluğu çizgisi
    ctx.strokeStyle = 'rgba(205, 75, 75, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(64, 0);
    ctx.lineTo(64, this.height);
    ctx.stroke();

    // Sol kenar spiral cilt delikleri ve halkaları
    for (let y = 26; y < this.height; y += 38) {
      // Delik
      ctx.fillStyle = '#27272a';
      ctx.beginPath();
      ctx.arc(24, y, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Metal tel halka
      ctx.strokeStyle = '#71717a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(12, y, 13, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
    }

    // Sağ alt sayfa kıvrım gölgesi
    ctx.save();
    ctx.fillStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.beginPath();
    ctx.moveTo(this.width - 36, this.height);
    ctx.lineTo(this.width, this.height - 36);
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e7dfd0';
    ctx.beginPath();
    ctx.moveTo(this.width - 30, this.height);
    ctx.lineTo(this.width, this.height - 30);
    ctx.lineTo(this.width - 30, this.height - 30);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Pergel dairesi (zaman yavaşlatma alanı)
    if (compassRing && compassRing.active) {
      ctx.save();
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.6)';
      ctx.fillStyle = 'rgba(37, 99, 235, 0.07)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(compassRing.x, compassRing.y, compassRing.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 3. Platformlar (kalemle taranmış eskiz blokları)
    for (const p of level.platforms || []) {
      this._drawSketchRect(ctx, p.x, p.y, p.w, p.h, '#1e293b', '#272c34', 2);

      // Çapraz tarama çizgileri
      ctx.save();
      ctx.beginPath();
      ctx.rect(p.x, p.y, p.w, p.h);
      ctx.clip();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.lineWidth = 1;
      for (let sx = p.x - p.h; sx < p.x + p.w + p.h; sx += 14) {
        ctx.beginPath();
        ctx.moveTo(sx, p.y + p.h);
        ctx.lineTo(sx + p.h, p.y);
        ctx.stroke();
      }
      ctx.restore();

      // Üst kenar çimen/grafit vurgusu
      ctx.fillStyle = '#475569';
      ctx.fillRect(p.x, p.y, p.w, 6);
    }

    // 4. Kapılar
    for (const g of gates || []) {
      if (g.open) continue;
      this._drawSketchRect(ctx, g.x, g.y, g.w, g.h, '#0f172a', '#334155', 2);
    }

    // 5. Çıkış kapısı (eskiz çerçeve + tokmağı)
    const allKeysCollected = keys.every((k) => k.collected);
    const door = level.door;
    ctx.save();
    ctx.fillStyle = allKeysCollected ? 'rgba(21, 128, 61, 0.16)' : 'rgba(100, 116, 139, 0.09)';
    ctx.fillRect(door.x, door.y, 38, 60);
    this._drawSketchRect(ctx, door.x, door.y, 38, 60, allKeysCollected ? '#15803d' : '#475569', null, 2.5);
    ctx.beginPath();
    ctx.arc(door.x + 29, door.y + 32, 3, 0, Math.PI * 2);
    ctx.fillStyle = allKeysCollected ? '#15803d' : '#475569';
    ctx.fill();
    ctx.restore();

    // 6. Anahtarlar (mavi = sabit mürekkep / geri sarmada silinmez)
    for (const k of keys) {
      if (k.collected) continue;
      const cx = k.x + k.w / 2;
      const cy = k.y + k.h / 2;
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 9.5, 0, Math.PI * 2);
      ctx.fillStyle = k.immune ? '#2563eb' : '#d97706';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      // Anahtar içi parlaklık
      ctx.beginPath();
      ctx.arc(cx - 2.5, cy - 2.5, 2.5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      ctx.fill();
      ctx.restore();
    }

    // 7. Tehlikeler (canlı mürekkep damlaları)
    for (const h of hazards) {
      const cx = h.x + h.w / 2;
      const cy = h.y + h.h / 2;
      ctx.save();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx, cy, 11, 0, Math.PI * 2);
      ctx.fill();
      // Küçük sıçrama noktaları
      ctx.beginPath();
      ctx.arc(cx - 9, cy - 8, 3, 0, Math.PI * 2);
      ctx.arc(cx + 10, cy - 5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 8. Oyuncu (Detaylı kurşun kalem karakteri)
    ctx.save();
    const px = player.x;
    const py = player.y;
    const pw = player.w;
    const ph = player.h;

    // Gölge
    if (player.onGround) {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.beginPath();
      ctx.ellipse(px + pw / 2, py + ph + 1, pw * 0.55, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Kalem gövdesi
    ctx.fillStyle = player.dead ? '#dc2626' : '#eab308';
    ctx.fillRect(px, py + 9, pw, ph - 16);

    // Dikey ahşap çizgileri
    ctx.strokeStyle = 'rgba(120, 53, 15, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + pw * 0.33, py + 9);
    ctx.lineTo(px + pw * 0.33, py + ph - 7);
    ctx.moveTo(px + pw * 0.66, py + 9);
    ctx.lineTo(px + pw * 0.66, py + ph - 7);
    ctx.stroke();

    // Metal bilezik
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(px, py + 6, pw, 4);

    // Silgi ucu
    ctx.fillStyle = '#f472b6';
    ctx.fillRect(px + 1, py, pw - 2, 7);

    // Ahşap uç üçgeni ve grafit ucu
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.moveTo(px, py + ph - 7);
    ctx.lineTo(px + pw, py + ph - 7);
    ctx.lineTo(px + pw / 2, py + ph + 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(px + pw * 0.35, py + ph - 2);
    ctx.lineTo(px + pw * 0.65, py + ph - 2);
    ctx.lineTo(px + pw / 2, py + ph + 2);
    ctx.closePath();
    ctx.fill();

    // Dış kontur
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(px, py + 6, pw, ph - 13);

    // Gözler (yöne göre bakar)
    const eyeOffset = player.facing >= 0 ? 3 : -3;
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(px + pw / 2 - 4 + eyeOffset, py + 19, 2, 0, Math.PI * 2);
    ctx.arc(px + pw / 2 + 4 + eyeOffset, py + 19, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 9. Grafit / mürekkep parçacıkları
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * 0.016;
      pt.y += pt.vy * 0.016;
      pt.life -= pt.decay;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.globalAlpha = pt.life;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 10. Üst sayfa başlığı ve ipucu
    ctx.fillStyle = '#1e293b';
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(`Sayfa ${level.page} — ${level.title}`, 78, 28);

    if (level.hint) {
      ctx.fillStyle = '#475569';
      ctx.font = 'italic 13px Georgia, serif';
      ctx.fillText(level.hint, 78, 48);
    }

    // Geri sarma köşe efekti
    if (isRewinding) {
      ctx.fillStyle = '#be123c';
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillText('⏪ GERİ SARILIYOR', this.width - 172, 28);
    }
  }
}