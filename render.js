/* =========================================================================
   Oinklings Canvas 繪圖與視覺引擎 (render.js)
   依賴：./data.js（必須先於本檔案載入）
   包含：53 種動物外觀、DIY 塗鴉飾品、NPC/訓練家/徽章繪製、七大探索地圖、
         戰鬥粒子與全螢幕特效、牧場/撫摸/賽跑/雙打/尋寶/音遊/觀賞模式繪圖
   ========================================================================= */

/* =========================================================================
   6. 高精緻度 Canvas Q版奇幻生物繪製引擎（豬豬/松鼠/兔子/刺蝟、NPC 與三章大師徽章）
   ========================================================================= */
const diyImageCache = new Map();
function getCachedDiyImage(dataUrl) {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  let img = diyImageCache.get(dataUrl);
  if (!img) {
    img = new Image();
    img.src = dataUrl;
    diyImageCache.set(dataUrl, img);
  }
  return img;
}

function drawCreatureEffectsAndAccessory(ctx, outline, time, opts, accYOffset = 0) {
  ctx.filter = 'none';
  const status = opts.status || null;

  // 閃光異色版環繞星芒
  if (opts.isShiny) {
    for (let i = 0; i < 4; i++) {
      const a = time * 2.6 + (i * Math.PI) / 2;
      const sx = Math.cos(a) * 28;
      const sy = -6 + Math.sin(a * 1.4) * 18;
      const r = 2.8 + 1.4 * Math.sin(time * 6 + i);
      ctx.fillStyle = i % 2 === 0 ? '#FFF3A1' : '#FFCCE5';
      ctx.beginPath();
      ctx.moveTo(sx, sy - r * 1.6);
      ctx.lineTo(sx + r * 0.5, sy - r * 0.5);
      ctx.lineTo(sx + r * 1.6, sy);
      ctx.lineTo(sx + r * 0.5, sy + r * 0.5);
      ctx.lineTo(sx, sy + r * 1.6);
      ctx.lineTo(sx - r * 0.5, sy + r * 0.5);
      ctx.lineTo(sx - r * 1.6, sy);
      ctx.lineTo(sx - r * 0.5, sy - r * 0.5);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 護盾光環
  if ((opts.shieldTurns || 0) > 0) {
    ctx.save();
    ctx.strokeStyle = `rgba(255, 138, 60, ${0.55 + 0.25 * Math.sin(time * 6)})`;
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 31, 25, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 異常狀態粒子
  if (status) {
    if (status.type === 'wet') {
      ctx.fillStyle = 'rgba(72, 185, 240, 0.75)';
      ctx.beginPath();
      ctx.arc(-14, -12 + Math.sin(time * 5) * 2, 3, 0, Math.PI * 2);
      ctx.arc(16, -15 + Math.cos(time * 5) * 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (status.type === 'flammable') {
      ctx.fillStyle = 'rgba(105, 195, 110, 0.85)';
      ctx.beginPath();
      ctx.arc(-16, -8 + Math.sin(time * 4) * 3, 3.2, 0, Math.PI * 2);
      ctx.arc(18, -12 + Math.cos(time * 4) * 3, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (status.type === 'paralyzed') {
      ctx.strokeStyle = '#FFB703';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-18, -22); ctx.lineTo(-12, -17); ctx.lineTo(-16, -14);
      ctx.moveTo(15, -23); ctx.lineTo(20, -18); ctx.lineTo(16, -15);
      ctx.stroke();
    } else if (status.type === 'poison') {
      ctx.fillStyle = 'rgba(155, 81, 224, 0.85)';
      ctx.beginPath();
      ctx.arc(-15, -10 - ((time * 12) % 10), 3.1, 0, Math.PI * 2);
      ctx.arc(17, -14 - ((time * 12 + 5) % 10), 2.7, 0, Math.PI * 2);
      ctx.fill();
    } else if (status.type === 'slowed') {
      ctx.fillStyle = 'rgba(115, 195, 95, 0.85)';
      ctx.beginPath();
      ctx.ellipse(-15, -8 + Math.sin(time * 3) * 3, 3.8, 2.0, -0.4, 0, Math.PI * 2);
      ctx.ellipse(17, -12 + Math.cos(time * 3) * 3, 3.4, 1.8, 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (status.type === 'sleep') {
      ctx.save();
      ctx.fillStyle = '#B89EFF';
      ctx.strokeStyle = '#3B2E2A';
      ctx.lineWidth = 2.2;
      ctx.font = '900 12px "PingFang TC", sans-serif';
      const floatZ = (time * 1.4) % 1;
      ctx.strokeText('Z', 16 + floatZ * 4, -20 - floatZ * 10);
      ctx.fillText('Z', 16 + floatZ * 4, -20 - floatZ * 10);
      ctx.font = '900 9px "PingFang TC", sans-serif';
      ctx.strokeText('z', 24 + floatZ * 5, -28 - floatZ * 12);
      ctx.fillText('z', 24 + floatZ * 5, -28 - floatZ * 12);
      ctx.restore();
    } else if (status.type === 'frost') {
      ctx.fillStyle = 'rgba(130, 230, 255, 0.88)';
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      [-18, 19].forEach((fx, i) => {
        const fy = -10 + Math.sin(time * 3.5 + i * 2) * 4;
        ctx.beginPath(); ctx.arc(fx, fy, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      });
    } else if (status.type === 'frozen') {
      ctx.save();
      ctx.fillStyle = 'rgba(128, 232, 255, 0.42)';
      ctx.strokeStyle = '#E0FAFF';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-25, 18); ctx.lineTo(-27, -14); ctx.lineTo(-10, -28);
      ctx.lineTo(14, -26); ctx.lineTo(27, -11); ctx.lineTo(25, 18);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.beginPath();
      ctx.moveTo(-18, -16); ctx.lineTo(-6, -24); ctx.lineTo(-2, -14); ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  // 可愛飾品（小廚師帽／粉色蝴蝶結／小皇冠）
  const skipDuplicateCrown = opts.speciesId === 'yuyubun' && opts.accessory === 'crown';
  if (opts.accessory && !skipDuplicateCrown) {
    ctx.save();
    ctx.translate(0, accYOffset);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.1;
    if (opts.accessory === 'pink_bow') {
      ctx.translate(12, -19);
      ctx.rotate(0.32);
      ctx.fillStyle = '#FF75A0';
      ctx.beginPath();
      ctx.ellipse(-5.5, 0, 5.5, 3.8, -0.25, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(5.5, 0, 5.5, 3.8, 0.25, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-2, 2); ctx.lineTo(-5, 9); ctx.lineTo(-1, 7); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(2, 2); ctx.lineTo(5, 9); ctx.lineTo(1, 7); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFB8D0';
      ctx.beginPath();
      ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    } else if (opts.accessory === 'chef_hat') {
      ctx.translate(7, -21);
      ctx.rotate(0.24);
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath();
      ctx.arc(-5, -10, 6.2, 0, Math.PI * 2);
      ctx.arc(5, -10, 6.2, 0, Math.PI * 2);
      ctx.arc(0, -13.5, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-8, -3);
      ctx.bezierCurveTo(-12, -10, -8, -19, 0, -20);
      ctx.bezierCurveTo(8, -19, 12, -10, 8, -3);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#EFE4CF';
      ctx.beginPath();
      ctx.roundRect(-8.5, -5, 17, 6.5, 2.5);
      ctx.fill(); ctx.stroke();
    } else if (opts.accessory === 'crown') {
      ctx.translate(6, -21);
      ctx.rotate(0.22);
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.moveTo(-8.5, 1);
      ctx.lineTo(-10, -10);
      ctx.lineTo(-4.5, -5);
      ctx.lineTo(0, -13);
      ctx.lineTo(4.5, -5);
      ctx.lineTo(10, -10);
      ctx.lineTo(8.5, 1);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FF595E';
      ctx.beginPath();
      ctx.arc(0, -3.5, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#72EFDD';
      ctx.beginPath();
      ctx.arc(-5.2, -3, 1.4, 0, Math.PI * 2);
      ctx.arc(5.2, -3, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 互動撫摸時開心臉紅與漂浮閃光
  if (opts.happyPet) {
    ctx.save();
    ctx.fillStyle = `rgba(255, 110, 145, ${0.42 + 0.16 * Math.sin(time * 8)})`;
    ctx.beginPath();
    ctx.ellipse(-11, 4, 5.2, 3.1, 0, 0, Math.PI * 2);
    ctx.ellipse(15, 4, 5.2, 3.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // v4.5 DIY 奇幻美容院手繪飾品
  if (opts.diyAccessoryDataUrl) {
    const diyImg = getCachedDiyImage(opts.diyAccessoryDataUrl);
    if (diyImg && diyImg.complete && diyImg.naturalWidth > 0) {
      ctx.save();
      if (opts.diyAccessorySlot === 'cheek') {
        ctx.drawImage(diyImg, 5, -4, 15, 15);
      } else {
        ctx.drawImage(diyImg, -14, -40 + accYOffset, 28, 28);
      }
      ctx.restore();
    }
  }

  // v4.0 野生動物可愛特別動作（抱果子吃 / 吹大泡泡 / 打瞌睡）
  if (opts.specialAction === 'eat_berry') {
    ctx.save();
    const munch = Math.sin(time * 12) * 1.4;
    ctx.fillStyle = '#FF597B';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(14, 10 + munch, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#55B874';
    ctx.beginPath();
    ctx.ellipse(14, 3.5 + munch, 4, 2.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (opts.specialAction === 'blow_bubble') {
    ctx.save();
    const br = 8.5 + Math.sin(time * 4.5) * 2.5;
    ctx.fillStyle = 'rgba(150, 236, 255, 0.56)';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(23, -1 + Math.sin(time * 3) * 1.5, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(20, -4, br * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (opts.specialAction === 'nap_sleep') {
    ctx.save();
    ctx.fillStyle = '#B89EFF';
    ctx.strokeStyle = '#3B2E2A';
    ctx.lineWidth = 2.2;
    ctx.font = '900 12px "PingFang TC", sans-serif';
    const floatZ = (time * 1.2) % 1;
    ctx.strokeText('Z', 16 + floatZ * 4, -20 - floatZ * 10);
    ctx.fillText('Z', 16 + floatZ * 4, -20 - floatZ * 10);
    ctx.font = '900 9px "PingFang TC", sans-serif';
    ctx.strokeText('z', 24 + floatZ * 5, -28 - floatZ * 12);
    ctx.fillText('z', 24 + floatZ * 5, -28 - floatZ * 12);
    ctx.restore();
  }
}

function drawSquirrelCreature(ctx, speciesId, outline, time, blink, opts) {
  const isKing = speciesId === 'flufflord';
  const isGlide = speciesId === 'glidehog';
  const shiny = Boolean(opts.isShiny);
  const fur = shiny
    ? (isGlide ? '#A0E8FF' : isKing ? '#F5C469' : '#FFD97D')
    : (isGlide ? '#E89B4A' : isKing ? '#C77838' : '#E08E45');
  const belly = shiny ? '#FFF9E6' : '#FFF1D6';
  const tailCol = shiny
    ? (isGlide ? '#FFE670' : isKing ? '#FFE599' : '#FFF0B3')
    : (isGlide ? '#FFD24C' : isKing ? '#DE893E' : '#F2A359');

  // 超大捲曲蓬鬆尾巴
  const tailSway = Math.sin(time * 4.5 + (opts.phase || 0)) * 2.5;
  ctx.save();
  ctx.translate(0, tailSway);
  ctx.fillStyle = tailCol;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  if (isKing) {
    ctx.moveTo(-11, 14);
    ctx.bezierCurveTo(-40, 14, -44, -22, -24, -30);
    ctx.bezierCurveTo(-12, -35, -3, -24, -10, -12);
    ctx.bezierCurveTo(-22, -16, -24, -2, -12, 6);
  } else {
    ctx.moveTo(-10, 12);
    ctx.bezierCurveTo(-36, 12, -38, -18, -21, -24);
    ctx.bezierCurveTo(-11, -28, -5, -18, -10, -8);
    ctx.bezierCurveTo(-19, -11, -20, 0, -10, 6);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255, 250, 225, 0.5)';
  ctx.beginPath();
  ctx.ellipse(-24, -12, isKing ? 6.5 : 5, isKing ? 9 : 7, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // 蓬尾大將軍：秋葉披風
  if (isKing) {
    ctx.fillStyle = shiny ? '#52B788' : '#4E945B';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.quadraticCurveTo(-24, 10, -17, 20);
    ctx.quadraticCurveTo(-6, 18, -2, 6);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // 後腳
  ctx.fillStyle = fur;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(-7, 19, 6.5, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(9, 19, 6.5, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 圓滾身體與頭部
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, 5, isKing ? 19 : 16.5, isKing ? 16.5 : 15, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(4, 8, 10, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // 尖尖小耳朵
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.ellipse(-7, -19, 4.5, 8, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(8, -19, 4.5, 8, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 圓臉與鼓鼓頰囊
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(2, -7, 15.5, 13.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(8, -2, 8.5, 6.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 110, 130, 0.48)';
  ctx.beginPath();
  ctx.ellipse(1, -2, 4.2, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(15, -2, 3.2, 2.3, 0, 0, Math.PI * 2);
  ctx.fill();

  // 眼睛
  if (blink) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(2, -9); ctx.lineTo(6.5, -9); ctx.moveTo(11.5, -9); ctx.lineTo(15.5, -9); ctx.stroke();
  } else {
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(4.2, -9, 2.8, 0, Math.PI * 2); ctx.arc(13.5, -9, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(5, -10.2, 1.0, 0, Math.PI * 2); ctx.arc(14.1, -10.2, 0.9, 0, Math.PI * 2); ctx.fill();
  }

  // 小鼻頭與可愛門牙
  ctx.fillStyle = '#6D3B2A';
  ctx.beginPath(); ctx.ellipse(10.5, -5, 2.4, 1.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(7.5, -2.5, 3.2, 3.8, 1);
  ctx.roundRect(10.7, -2.5, 3.2, 3.8, 1);
  ctx.fill(); ctx.stroke();

  if (isKing) {
    // 樹葉頭盔與金色徽紋
    ctx.fillStyle = shiny ? '#68D89B' : '#4CA66B';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(2, -13, 15.5, Math.PI * 1.04, -Math.PI * 0.04);
    ctx.quadraticCurveTo(18, -11, 2, -13);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.arc(7, -18, 3.2, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    // 頭盔葉脈芽
    ctx.strokeStyle = '#3D7A4C';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, -27); ctx.quadraticCurveTo(-5, -35, 3, -37); ctx.stroke();
  } else if (isGlide) {
    // 飛鼠滑翔俠：流線滑翔翼膜、帥氣護目防風鏡與電光火花
    ctx.fillStyle = shiny ? '#72EFDD' : '#FFDC5E';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-12, 2); ctx.quadraticCurveTo(-30, 14, -18, 22); ctx.lineTo(-4, 14); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(14, 0); ctx.quadraticCurveTo(30, 10, 18, 19); ctx.lineTo(6, 12); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // 護目防風鏡
    ctx.fillStyle = '#48CAE4';
    ctx.beginPath();
    ctx.roundRect(1, -18, 15, 7, 3);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(3, -16.5, 4, 2);
  } else {
    // 前爪抱著一顆香甜橡果
    ctx.fillStyle = '#C9894B';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.ellipse(12, 8, 6.2, 7.2, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6B4226';
    ctx.beginPath(); ctx.ellipse(13.5, 3, 6.8, 3.6, 0.25, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.ellipse(6.5, 8, 4.2, 3.1, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(16, 9, 4.0, 2.9, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, (isKing || isGlide) ? -7 : -3);
}

function drawRabbitCreature(ctx, speciesId, outline, time, blink, opts) {
  const isEvo = speciesId === 'lunabun' || speciesId === 'jadebun';
  const isJade = speciesId === 'jadebun';
  const shiny = Boolean(opts.isShiny);
  const fur = shiny
    ? (isJade ? '#E8FFF6' : isEvo ? '#D9EBFF' : '#FFE4EF')
    : (isJade ? '#FFFFFF' : isEvo ? '#FAF3FF' : '#FFFDF8');
  const innerEar = shiny ? '#FFB5D0' : (isJade ? '#FF9EB8' : isEvo ? '#C8B6FF' : '#FFB5C5');

  if (isJade) {
    // 玉兔仙子背後飄浮的金色神聖月華仙環
    ctx.save();
    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -3, 27, 21, Math.sin(time * 2) * 0.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 190, 220, 0.75)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, -3, 31, 24, -Math.sin(time * 2) * 0.08, 0.2, Math.PI * 1.8);
    ctx.stroke();
    ctx.restore();
  } else if (isEvo) {
    // 月光疾風兔微風光環
    const windRot = time * 2.4;
    ctx.save();
    ctx.strokeStyle = `rgba(130, 235, 225, ${0.55 + 0.25 * Math.sin(time * 4)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, 4, 29, 14, Math.sin(windRot) * 0.12, 0.3, Math.PI * 1.65);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 222, 110, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, 1, 25, 11, -0.15, Math.PI * 0.8, Math.PI * 1.9);
    ctx.stroke();
    ctx.restore();
  }

  // 蓬鬆蒲公英／月華尾巴
  ctx.fillStyle = isEvo ? '#FFE89E' : '#FFFFFF';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (!isEvo) {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 + time * 0.6;
      ctx.arc(-18 + Math.cos(a) * 3.5, 10 + Math.sin(a) * 3.5, 4.5, 0, Math.PI * 2);
    }
  } else {
    ctx.arc(-18, 9, 7, 0, Math.PI * 2);
  }
  ctx.fill(); ctx.stroke();

  // 腳掌
  ctx.fillStyle = fur;
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(-7, 19, 6.5, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(9, 19, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 身體
  ctx.fillStyle = fur;
  ctx.beginPath();
  ctx.ellipse(0, 6, isEvo ? 16.5 : 17.5, isEvo ? 15.5 : 14.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  if (isEvo) {
    // 優雅長豎耳 + 金色月牙印記
    [-6, 7].forEach((ex, i) => {
      const tilt = i === 0 ? -0.18 : 0.15;
      ctx.save();
      ctx.translate(ex, -16);
      ctx.rotate(tilt + Math.sin(time * 4 + i) * 0.04);
      ctx.fillStyle = fur;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.ellipse(0, -12, 5.2, 14.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = innerEar;
      ctx.beginPath(); ctx.ellipse(0, -11, 2.6, 10, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFD166';
      ctx.beginPath(); ctx.arc(0, -18, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  } else {
    // 蒲公英兔：兩根長長軟萌垂耳
    const earFlop = Math.sin(time * 4.2 + (opts.phase || 0)) * 0.08;
    ctx.save();
    ctx.translate(-12, -12);
    ctx.rotate(0.45 + earFlop);
    ctx.fillStyle = fur; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 9, 5.5, 13.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = innerEar;
    ctx.beginPath(); ctx.ellipse(0, 9, 2.8, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(14, -11);
    ctx.rotate(-0.42 - earFlop);
    ctx.fillStyle = fur; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 9, 5.2, 12.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = innerEar;
    ctx.beginPath(); ctx.ellipse(0, 9, 2.5, 8.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // 圓滾頭臉
  ctx.fillStyle = fur;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(2, -6, 15.5, 13.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  if (isEvo) {
    // 額前金色月牙印記
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(7, -13, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.arc(8.4, -13.6, 2.9, 0, Math.PI * 2); ctx.fill();
  }

  ctx.fillStyle = 'rgba(255, 125, 155, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, -1, 3.8, 2.4, 0, 0, Math.PI * 2);
  ctx.ellipse(14.5, -1, 3.0, 2.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // 眼睛與三瓣嘴
  if (blink) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(2, -7); ctx.lineTo(6.5, -7); ctx.moveTo(11, -7); ctx.lineTo(15, -7); ctx.stroke();
  } else {
    ctx.fillStyle = isEvo ? '#4A3B8C' : outline;
    ctx.beginPath(); ctx.arc(4.2, -7, 2.8, 0, Math.PI * 2); ctx.arc(13, -7, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(5, -8.2, 1.0, 0, Math.PI * 2); ctx.arc(13.6, -8.2, 0.9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#FF758F';
  ctx.beginPath(); ctx.ellipse(9.5, -3.5, 2.3, 1.7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(9.5, -1.8); ctx.quadraticCurveTo(7, 1, 5.5, -0.5);
  ctx.moveTo(9.5, -1.8); ctx.quadraticCurveTo(12, 1, 13.5, -0.5);
  ctx.stroke();

  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, isEvo ? -9 : -2);
}

function drawHedgehogCreature(ctx, speciesId, outline, time, blink, opts) {
  const isKing = speciesId === 'spikeking';
  const shiny = Boolean(opts.isShiny);
  const skin = shiny ? '#FFF0D6' : '#F3D2B3';
  const shell = shiny
    ? (isKing ? '#7C65A8' : '#58B498')
    : (isKing ? '#697A8E' : '#8D5524');
  const spikeTip = shiny
    ? (isKing ? '#FFD166' : '#A7F5DC')
    : (isKing ? '#DCE5EE' : '#B57338');

  // 背後尖刺外殼／金屬鋼針
  ctx.fillStyle = shell;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  const spikes = 9;
  const cxS = -3, cyS = 2, baseR = isKing ? 22 : 20;
  for (let i = 0; i <= spikes * 2; i++) {
    const a = Math.PI * 0.72 + (i / (spikes * 2)) * Math.PI * 1.18;
    const r = i % 2 === 0 ? baseR + (isKing ? 8.5 : 5.5) : baseR - 2;
    const px = cxS + Math.cos(a) * r;
    const py = cyS + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // 尖刺金屬亮片／栗子高光
  ctx.fillStyle = spikeTip;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 1.0 + i * 0.36;
    ctx.beginPath();
    ctx.arc(cxS + Math.cos(a) * (baseR - 2), cyS + Math.sin(a) * (baseR - 2), isKing ? 3.2 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 圓滾刺蝟臉與肚皮
  ctx.fillStyle = skin;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(6, 4, 16, 14.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // 圓小耳朵
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(-4, -9, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(11, -11, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 小腳掌
  ctx.fillStyle = isKing ? '#4E5D6C' : '#6B4226';
  ctx.beginPath(); ctx.roundRect(-6, 15, 8, 7, 3); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(10, 15, 8, 7, 3); ctx.fill(); ctx.stroke();

  // 腮紅與眼睛
  ctx.fillStyle = 'rgba(255, 110, 130, 0.45)';
  ctx.beginPath();
  ctx.ellipse(2, 5, 3.8, 2.4, 0, 0, Math.PI * 2);
  ctx.ellipse(17, 5, 3.0, 2.0, 0, 0, Math.PI * 2);
  ctx.fill();

  if (blink) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(4, -2); ctx.lineTo(8.5, -2); ctx.moveTo(13, -2); ctx.lineTo(17, -2); ctx.stroke();
  } else {
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(6.5, -2, 2.8, 0, Math.PI * 2); ctx.arc(15, -2, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(7.3, -3.1, 1.0, 0, Math.PI * 2); ctx.arc(15.7, -3.1, 0.9, 0, Math.PI * 2); ctx.fill();
  }

  // 圓潤黑鼻頭
  ctx.fillStyle = '#3B2E2A';
  ctx.beginPath(); ctx.arc(19.5, 2, 3.0, 0, Math.PI * 2); ctx.fill();

  if (isKing) {
    // 鋼針刺蝟王的小金王冠
    ctx.fillStyle = '#FFD166';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(-1, -13); ctx.lineTo(-3, -23); ctx.lineTo(3, -18);
    ctx.lineTo(7, -25); ctx.lineTo(11, -18); ctx.lineTo(17, -23);
    ctx.lineTo(15, -13); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF595E';
    ctx.beginPath(); ctx.arc(7, -16.5, 2.1, 0, Math.PI * 2); ctx.fill();
  }

  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, isKing ? -7 : 0);
}

function drawYuyubunCreature(ctx, outline, time, blink, opts) {
  const shiny = Boolean(opts.isShiny);

  // 周身金色星光光環與飄浮櫻花花瓣粒子
  ctx.save();
  ctx.strokeStyle = `rgba(255, 214, 112, ${0.65 + 0.25 * Math.sin(time * 3.5)})`;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, -2, 31, 23, Math.sin(time * 1.8) * 0.1, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const ang = time * 1.4 + (i * Math.PI * 2) / 6;
    const px = Math.cos(ang) * 30;
    const py = -4 + Math.sin(ang * 1.3) * 20;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(ang + time);
    if (i % 2 === 0) {
      // 粉色櫻花花瓣
      ctx.fillStyle = shiny ? '#D9C2FF' : '#FFB5D5';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.2, 2.5, 0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 金色閃耀星芒
      ctx.fillStyle = '#FFE07D';
      const r = 3.2 + 0.8 * Math.sin(time * 5 + i);
      ctx.beginPath();
      ctx.moveTo(0, -r); ctx.lineTo(r * 0.35, -r * 0.35);
      ctx.lineTo(r, 0); ctx.lineTo(r * 0.35, r * 0.35);
      ctx.lineTo(0, r); ctx.lineTo(-r * 0.35, r * 0.35);
      ctx.lineTo(-r, 0); ctx.lineTo(-r * 0.35, -r * 0.35);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();

  // 蓬鬆粉白棉球尾巴
  ctx.fillStyle = '#FFFDF9';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(-18, 9, 7.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // 小腳掌
  ctx.fillStyle = '#FFF7FB';
  ctx.beginPath(); ctx.ellipse(-7, 19, 6.5, 4.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(9, 19, 6.8, 4.3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 粉白漸層絨毛圓滾滾身體
  const bodyGrad = ctx.createRadialGradient(-3, -4, 3, 2, 7, 22);
  bodyGrad.addColorStop(0, '#FFFFFF');
  bodyGrad.addColorStop(0.58, shiny ? '#F4E8FF' : '#FFE3F0');
  bodyGrad.addColorStop(1, shiny ? '#D5B8FF' : '#FFAACF');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, 6, 18.2, 15.6, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // 胸口小蝴蝶結點綴
  ctx.fillStyle = '#FFD166';
  ctx.beginPath();
  ctx.arc(8, 12, 2.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // 兩根長長的垂耳 ＋ 耳根金色星星蝴蝶結
  const earFlop = Math.sin(time * 3.8 + (opts.phase || 0)) * 0.08;
  const drawStarBowEar = (ex, ey, baseRot, dir) => {
    ctx.save();
    ctx.translate(ex, ey);
    ctx.rotate(baseRot + dir * earFlop);
    const earGrad = ctx.createLinearGradient(0, 0, 0, 22);
    earGrad.addColorStop(0, '#FFFFFF');
    earGrad.addColorStop(1, shiny ? '#E3CCFF' : '#FFC4DF');
    ctx.fillStyle = earGrad;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(0, 10, 5.8, 14.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF99C4';
    ctx.beginPath(); ctx.ellipse(0, 10.5, 2.8, 9.5, 0, 0, Math.PI * 2); ctx.fill();
    // 繫在耳根的閃亮金色星星蝴蝶結
    ctx.fillStyle = '#FFD166';
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(-4.5, -1, 4.2, 2.8, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(4.5, -1, 4.2, 2.8, 0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFF5B8';
    ctx.beginPath(); ctx.arc(0, -1, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  drawStarBowEar(-13, -12, 0.44, 1);
  drawStarBowEar(15, -11, -0.40, -1);

  // 圓滾粉白頭臉
  const headGrad = ctx.createRadialGradient(0, -10, 2, 2, -6, 17);
  headGrad.addColorStop(0, '#FFFFFF');
  headGrad.addColorStop(0.65, shiny ? '#F5EBFF' : '#FFEAF4');
  headGrad.addColorStop(1, shiny ? '#DCBEFF' : '#FFB5D7');
  ctx.fillStyle = headGrad;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(2, -6, 16, 14, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  // 頭頂精緻金色小皇冠
  ctx.save();
  ctx.translate(2, -20);
  ctx.fillStyle = '#FFD166';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.moveTo(-7.5, 1.5);
  ctx.lineTo(-9, -7.5);
  ctx.lineTo(-4, -3.5);
  ctx.lineTo(0, -10.5);
  ctx.lineTo(4, -3.5);
  ctx.lineTo(9, -7.5);
  ctx.lineTo(7.5, 1.5);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FF5D8F';
  ctx.beginPath(); ctx.arc(0, -2.5, 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#80EDFF';
  ctx.beginPath(); ctx.arc(-4.8, -2, 1.3, 0, Math.PI * 2); ctx.arc(4.8, -2, 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // 粉嫩腮紅
  ctx.fillStyle = 'rgba(255, 110, 155, 0.48)';
  ctx.beginPath();
  ctx.ellipse(-0.5, -1, 4.0, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(14.5, -1, 3.2, 2.2, 0, 0, Math.PI * 2);
  ctx.fill();

  // 眼睛與三瓣兔嘴
  if (blink || opts.joinSmile) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.arc(4.5, -6.2, 2.8, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(13, -6.2, 2.5, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#6B245B';
    ctx.beginPath(); ctx.arc(4.4, -7, 3.0, 0, Math.PI * 2); ctx.arc(13, -7, 2.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(5.2, -8.2, 1.1, 0, Math.PI * 2); ctx.arc(13.7, -8.2, 1.0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#FF6B9D';
  ctx.beginPath(); ctx.ellipse(9.5, -3.5, 2.4, 1.7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(7.8, -1.3, 2, 0.1, Math.PI - 0.1);
  ctx.arc(11.2, -1.3, 2, 0.1, Math.PI - 0.1);
  ctx.stroke();

  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, -7);
}

function drawPiggy(ctx, speciesId, cx, cy, scale = 1, opts = {}) {
  const time = opts.time || 0;
  const facing = opts.facing || 1;
  const finalScale = scale * (opts.isGiant ? 1.3 : 1);
  const bob = Math.sin(time * 3.8 + (opts.phase || 0)) * 2.5;
  const squashX = 1 + Math.sin(time * 3.8 + (opts.phase || 0)) * 0.03;
  const squashY = 1 - Math.sin(time * 3.8 + (opts.phase || 0)) * 0.03;
  const blink = Math.sin(time * 1.4 + (opts.phase || 0)) > 0.96 || Boolean(opts.happyPet) || opts.specialAction === 'nap_sleep';

  ctx.save();
  ctx.translate(cx, cy + bob * finalScale);
  ctx.scale(finalScale * facing * squashX, finalScale * squashY);
  if (opts.rainbowHue) {
    ctx.filter = `hue-rotate(${opts.rainbowHue}deg) saturate(1.18)`;
  }

  const outline = '#4A352F';
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  ctx.save();
  ctx.scale(1 / squashX, 1 / squashY);
  ctx.fillStyle = 'rgba(59, 46, 42, 0.16)';
  ctx.beginPath();
  ctx.ellipse(0, 25 - bob, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (speciesId === 'yuyubun') {
    drawYuyubunCreature(ctx, outline, time, blink, { ...opts, speciesId: 'yuyubun' });
    ctx.restore();
    return;
  }
  if (speciesId === 'acornrel' || speciesId === 'flufflord' || speciesId === 'glidehog') {
    drawSquirrelCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'dandebun' || speciesId === 'lunabun' || speciesId === 'jadebun') {
    drawRabbitCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'chesthog' || speciesId === 'spikeking') {
    drawHedgehogCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'shellotter' || speciesId === 'bladeotter' || speciesId === 'frostseal') {
    drawOtterCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'bubbfrog' || speciesId === 'thundtoad') {
    drawFrogCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'starowl' || speciesId === 'mystowl') {
    drawOwlCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'echobat' || speciesId === 'amethybat') {
    drawBatCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'drillmole' || speciesId === 'gemmole') {
    drawMoleCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'glowsnail' || speciesId === 'magmasnail') {
    drawSnailCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'snowfox' || speciesId === 'aurofox' || speciesId === 'starcat') {
    drawFoxCatCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'scarfpeng' || speciesId === 'glaciopeng') {
    drawPenguinCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (speciesId === 'honeybear' || speciesId === 'frostbear' || speciesId === 'soufflebear') {
    drawBearCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }
  if (['flamegriff', 'volticorn', 'jadeturtle', 'floradeer', 'solaleo', 'zephyhawk', 'genepig', 'whalepig'].includes(speciesId)) {
    drawMythicCreature(ctx, speciesId, outline, time, blink, opts);
    ctx.restore();
    return;
  }

  const palettes = {
    mushroom:      { body: '#FFB7C5', belly: '#FFDCE4', ear: '#FF92A8', snout: '#FF8EA6', hoof: '#9C6B60' },
    mushroom_king: { body: '#F79CB3', belly: '#FFE3EC', ear: '#E56B8D', snout: '#FF86A3', hoof: '#784F45' },
    chili:         { body: '#FF8C5A', belly: '#FFD5BD', ear: '#E6492D', snout: '#FFAE82', hoof: '#693B2C' },
    lava_boar:     { body: '#C9422D', belly: '#FF9D5C', ear: '#6D241C', snout: '#FF7D4D', hoof: '#3F1D18' },
    bubble:        { body: '#82E2F5', belly: '#D6F8FF', ear: '#4DC4E0', snout: '#AEEFFF', hoof: '#4C8EA8' },
    wave_pig:      { body: '#4FAFE3', belly: '#CFF2FF', ear: '#257EB5', snout: '#86D6FA', hoof: '#2D6282' },
    cloud:         { body: '#FFF1A6', belly: '#FFFBE0', ear: '#FFD24C', snout: '#FFE082', hoof: '#AD8845' },
    thunder_cloud: { body: '#FDE068', belly: '#FFF8D6', ear: '#D99B16', snout: '#FFD043', hoof: '#7A5922' },
    truffle:       { body: '#B98B68', belly: '#E6CCB2', ear: '#8C5E3C', snout: '#D4A373', hoof: '#5C3D28' },
    crystal:       { body: '#E5D4FA', belly: '#FAF5FF', ear: '#C9A4F5', snout: '#F5B8DA', hoof: '#8C62B8' },
    onsenpig:      { body: '#FFF7E8', belly: '#FFFFFF', ear: '#FFCEB5', snout: '#FFB5A7', hoof: '#D4A373' },
    sulfboar:      { body: '#C99B3B', belly: '#F4DF9B', ear: '#8C6422', snout: '#F2C14E', hoof: '#593F14' },
    magmapig:      { body: '#FF6B35', belly: '#FFB87A', ear: '#E63946', snout: '#FF9F68', hoof: '#9C2B1E' },
    steamhog:      { body: '#75C9E3', belly: '#E4F8FF', ear: '#4B97B8', snout: '#9DE0F5', hoof: '#3A6F87' },
    magepig:       { body: '#D9A8FF', belly: '#F7E8FF', ear: '#9D6CE0', snout: '#FFB5D8', hoof: '#5D3D8C' }
  };

  const shinyPalettes = {
    mushroom:      { body: '#FFE599', belly: '#FFF9DB', ear: '#FFB5C5', snout: '#FFA3B5', hoof: '#9C7B56' },
    mushroom_king: { body: '#FFE07D', belly: '#FFF8D6', ear: '#FF99B8', snout: '#FF8FB1', hoof: '#82633D' },
    chili:         { body: '#98D9FF', belly: '#E6F7FF', ear: '#4CA6FF', snout: '#FFB7C5', hoof: '#476A8A' },
    lava_boar:     { body: '#5A7DFF', belly: '#C7D8FF', ear: '#2B4299', snout: '#91B4FF', hoof: '#222F5E' },
    bubble:        { body: '#FFB8DF', belly: '#FFEBF6', ear: '#F279B8', snout: '#FFD6EE', hoof: '#9E4D7B' },
    wave_pig:      { body: '#FF91C8', belly: '#FFE3F2', ear: '#D94D94', snout: '#FFC2E2', hoof: '#822F5B' },
    cloud:         { body: '#C8F7DC', belly: '#F2FFF7', ear: '#7AD9A3', snout: '#FFE599', hoof: '#569E74' },
    thunder_cloud: { body: '#A4F0C8', belly: '#EAFFF4', ear: '#4FC989', snout: '#FFD966', hoof: '#3A7D5A' },
    truffle:       { body: '#FFF0B8', belly: '#FFFBE6', ear: '#E0B84C', snout: '#F7D070', hoof: '#8F7128' },
    crystal:       { body: '#FFF3BF', belly: '#FFFFFF', ear: '#FF99C8', snout: '#FFB5DA', hoof: '#B87A9E' },
    onsenpig:      { body: '#FFD9EC', belly: '#FFF5FA', ear: '#FF9EBB', snout: '#FFB5CC', hoof: '#C27494' },
    sulfboar:      { body: '#7CE3C4', belly: '#E0FFF4', ear: '#3AA68A', snout: '#A7F5DC', hoof: '#2B6E5B' },
    magmapig:      { body: '#66A3FF', belly: '#C7E0FF', ear: '#3366CC', snout: '#99C2FF', hoof: '#254380' },
    steamhog:      { body: '#F7B2D9', belly: '#FFF0F8', ear: '#D170A8', snout: '#FFCBE8', hoof: '#8A446D' },
    magepig:       { body: '#FFE599', belly: '#FFFBE8', ear: '#B892FF', snout: '#FFC2E0', hoof: '#6A4C93' }
  };
  const pal = (opts.isShiny ? shinyPalettes[speciesId] : palettes[speciesId]) || palettes.mushroom;

  // 尾巴繪製
  if (speciesId === 'mushroom' || speciesId === 'mushroom_king') {
    ctx.strokeStyle = outline;
    ctx.fillStyle = speciesId === 'mushroom_king' ? '#4CA66B' : '#6CC27B';
    ctx.beginPath();
    ctx.moveTo(-22, 4);
    ctx.quadraticCurveTo(-35, -5, -31, -12);
    ctx.quadraticCurveTo(-24, -10, -22, 0);
    ctx.fill();
    ctx.stroke();
    if (speciesId === 'mushroom_king') {
      ctx.fillStyle = '#52A96B';
      ctx.beginPath();
      ctx.moveTo(-19, -8);
      ctx.quadraticCurveTo(-29, 2, -23, 14);
      ctx.quadraticCurveTo(-13, 12, -11, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (speciesId === 'chili' || speciesId === 'lava_boar') {
    ctx.fillStyle = speciesId === 'lava_boar' ? '#FF5400' : '#E63946';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.moveTo(-21, 5);
    ctx.quadraticCurveTo(-37, 2, -34, -14);
    ctx.quadraticCurveTo(-25, -4, -20, 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = speciesId === 'lava_boar' ? '#FFD166' : '#52B788';
    ctx.beginPath();
    ctx.arc(-22, 3, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (speciesId === 'bubble' || speciesId === 'wave_pig' || speciesId === 'onsenpig' || speciesId === 'steamhog') {
    ctx.strokeStyle = outline;
    ctx.fillStyle = (speciesId === 'wave_pig' || speciesId === 'steamhog') ? '#9EE6FF' : 'transparent';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-22, 4);
    ctx.bezierCurveTo(-33, 0, -35, -11, -27, -11);
    ctx.bezierCurveTo(-23, -11, -24, -4, -28, -5);
    if (speciesId === 'wave_pig' || speciesId === 'steamhog') ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 2.6;
  } else if (speciesId === 'cloud' || speciesId === 'thunder_cloud') {
    const twitch = Math.sin(time * 9) * 1.5;
    ctx.fillStyle = speciesId === 'thunder_cloud' ? '#FFB703' : '#FFD13B';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.moveTo(-21, 3);
    ctx.lineTo(-33, -4 + twitch);
    ctx.lineTo(-27, -6 + twitch);
    ctx.lineTo(-37, -17 + twitch);
    ctx.lineTo(-24, -10 + twitch);
    ctx.lineTo(-28, -8 + twitch);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (speciesId === 'truffle' || speciesId === 'sulfboar') {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-22, 4);
    ctx.bezierCurveTo(-30, 1, -31, -8, -25, -8);
    ctx.stroke();
    ctx.lineWidth = 2.6;
  } else if (speciesId === 'crystal') {
    ctx.fillStyle = '#B892FF';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.moveTo(-21, 3);
    ctx.lineTo(-33, -3);
    ctx.lineTo(-28, -9);
    ctx.lineTo(-21, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (speciesId === 'magmapig') {
    ctx.fillStyle = opts.isShiny ? '#66A3FF' : '#FF5400';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.moveTo(-21, 5);
    ctx.quadraticCurveTo(-35, 3, -30, -10);
    ctx.quadraticCurveTo(-24, -6, -21, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 後腳蹄
  ctx.fillStyle = pal.hoof;
  ctx.strokeStyle = outline;
  ctx.beginPath();
  ctx.roundRect(-14, 15, 9, 10, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(6, 15, 9, 10, 4);
  ctx.fill();
  ctx.stroke();

  // 身體繪製
  if (speciesId === 'cloud' || speciesId === 'thunder_cloud') {
    ctx.fillStyle = pal.body;
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.arc(-14, -6, 12, 0, Math.PI * 2);
    ctx.arc(13, -7, 12, 0, Math.PI * 2);
    ctx.arc(-15, 7, 11, 0, Math.PI * 2);
    ctx.arc(14, 7, 11, 0, Math.PI * 2);
    ctx.arc(0, -14, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-20, -12);
    ctx.bezierCurveTo(-29, -4, -27, 14, -13, 19);
    ctx.bezierCurveTo(-4, 23, 10, 23, 18, 17);
    ctx.bezierCurveTo(28, 10, 27, -7, 18, -14);
    ctx.bezierCurveTo(10, -26, -12, -26, -20, -12);
    ctx.stroke();
  } else if (speciesId === 'magmapig') {
    // 岩漿史萊姆豬：半透明果凍與內部滾燙氣泡
    ctx.save();
    ctx.fillStyle = pal.body;
    ctx.globalAlpha = 0.88;
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.ellipse(0, 2, 25, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();

    ctx.fillStyle = pal.belly;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(2, 6, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    // 體內浮動熔岩氣泡
    const mb1 = (time * 0.95) % 1;
    const mb2 = (time * 0.75 + 0.45) % 1;
    ctx.fillStyle = opts.isShiny ? '#D9EBFF' : '#FFE066';
    ctx.beginPath();
    ctx.arc(-8, 12 - mb1 * 22, 3.2, 0, Math.PI * 2);
    ctx.arc(5, 10 - mb2 * 18, 2.4, 0, Math.PI * 2);
    ctx.fill();
    // 果凍亮面
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-9, -8, 6.5, 3.2, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    const rx = speciesId === 'steamhog' ? 27 : 24;
    const ry = speciesId === 'steamhog' ? 22 : speciesId === 'onsenpig' ? 21 : 20;
    ctx.fillStyle = pal.body;
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.ellipse(0, 1, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = pal.belly;
    ctx.beginPath();
    ctx.ellipse(3, 7, 14, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    if (speciesId === 'bubble' || speciesId === 'wave_pig') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.ellipse(-7, -9, 7, 4, -0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (speciesId === 'sulfboar') {
      // 硫磺野豬肩頸蓬鬆毛領
      ctx.fillStyle = opts.isShiny ? '#5CD4B3' : '#B38024';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-10, -10, 7, 0, Math.PI * 2);
      ctx.arc(-3, -12, 7.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 雙耳
  ctx.fillStyle = pal.ear;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(-11, -17, 6.5, 9, -0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(8, -18, 6.5, 9, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 前腳蹄
  ctx.fillStyle = pal.hoof;
  ctx.beginPath();
  ctx.roundRect(-7, 17, 8, 9, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(12, 16, 8, 9, 4);
  ctx.fill();
  ctx.stroke();

  // 腮紅
  ctx.fillStyle = 'rgba(255, 110, 130, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-2, 3, 4.5, 2.8, 0, 0, Math.PI * 2);
  ctx.ellipse(19, 3, 3.8, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 眼睛
  if (blink) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -4); ctx.lineTo(5, -4);
    ctx.moveTo(13, -4); ctx.lineTo(18, -4);
    ctx.stroke();
  } else {
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(3, -4, 3.1, 0, Math.PI * 2);
    ctx.arc(15.5, -4, 2.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(4, -5.2, 1.1, 0, Math.PI * 2);
    ctx.arc(16.3, -5.2, 1.0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (speciesId === 'chili' || speciesId === 'lava_boar' || speciesId === 'sulfboar') {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -9); ctx.lineTo(6, -7.5);
    ctx.moveTo(18, -9); ctx.lineTo(13, -7.5);
    ctx.stroke();
  }

  // 豬鼻子
  ctx.lineWidth = 2.3;
  ctx.fillStyle = pal.snout;
  ctx.strokeStyle = outline;
  ctx.beginPath();
  ctx.ellipse(11, 2.5, 7.8, 5.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.ellipse(8.8, 2.5, 1.3, 1.8, 0, 0, Math.PI * 2);
  ctx.ellipse(13.2, 2.5, 1.3, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (speciesId === 'lava_boar' || speciesId === 'sulfboar' || speciesId === 'steamhog') {
    // 捲曲白獠牙
    ctx.fillStyle = '#FFFDF0';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(4, 6);
    ctx.quadraticCurveTo(2, -1, 6, -1);
    ctx.quadraticCurveTo(6, 4, 7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(16, 6);
    ctx.quadraticCurveTo(20, -1, 18, -2);
    ctx.quadraticCurveTo(15, 2, 14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // 頭頂／背部專屬奇幻裝飾
  if (speciesId === 'mushroom' || speciesId === 'mushroom_king') {
    const isKing = speciesId === 'mushroom_king';
    const glow = 0.25 + 0.15 * Math.sin(time * 4);
    ctx.fillStyle = isKing ? `rgba(255, 230, 120, ${glow + 0.1})` : `rgba(180, 255, 170, ${glow})`;
    ctx.beginPath();
    ctx.arc(-1, -27, isKing ? 21 : 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#FFF5E1';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.roundRect(isKing ? -6 : -4.5, -24, isKing ? 10 : 7, 9, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isKing ? '#E63946' : '#FF595E';
    ctx.beginPath();
    const capR = isKing ? 15.5 : 12;
    ctx.arc(-1, -24, capR, Math.PI, 0);
    ctx.quadraticCurveTo(capR - 1, -20, -1, -20);
    ctx.quadraticCurveTo(-capR - 1, -20, -capR - 1, -24);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isKing ? '#FFE27A' : '#FFFDF5';
    ctx.beginPath();
    ctx.arc(-6, -28, 2.7, 0, Math.PI * 2);
    ctx.arc(4, -31, 3.0, 0, Math.PI * 2);
    ctx.arc(8, -25, 2.0, 0, Math.PI * 2);
    ctx.fill();

    if (isKing) {
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-6, -38);
      ctx.lineTo(-7, -45);
      ctx.lineTo(-2, -41);
      ctx.lineTo(0, -47);
      ctx.lineTo(3, -41);
      ctx.lineTo(7, -45);
      ctx.lineTo(6, -38);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (speciesId === 'chili' || speciesId === 'lava_boar') {
    const sparkT = (time * 2.2) % 1;
    ctx.fillStyle = sparkT < 0.5 ? '#FFD166' : '#FF595E';
    ctx.beginPath();
    ctx.arc(17 + sparkT * 9, 1 - sparkT * 5, 3 * (1 - sparkT * 0.5), 0, Math.PI * 2);
    ctx.arc(15 + sparkT * 6, 4 + sparkT * 3, 2 * (1 - sparkT * 0.5), 0, Math.PI * 2);
    ctx.fill();
    if (speciesId === 'lava_boar') {
      ctx.fillStyle = '#FF9E00';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-12, -16);
      ctx.lineTo(-9, -27);
      ctx.lineTo(-4, -20);
      ctx.lineTo(0, -31);
      ctx.lineTo(5, -20);
      ctx.lineTo(10, -25);
      ctx.lineTo(8, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (speciesId === 'bubble' || speciesId === 'wave_pig') {
    const isWave = speciesId === 'wave_pig';
    ctx.fillStyle = isWave ? 'rgba(95, 205, 255, 0.92)' : 'rgba(130, 230, 255, 0.85)';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.moveTo(-9, -19);
    ctx.lineTo(isWave ? -12 : -9, isWave ? -31 : -28);
    ctx.lineTo(-4, -23);
    ctx.lineTo(0, isWave ? -36 : -32);
    ctx.lineTo(4, -23);
    ctx.lineTo(isWave ? 12 : 10, isWave ? -31 : -28);
    ctx.lineTo(9, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const b1 = (time * 0.9) % 1;
    const b2 = (time * 0.9 + 0.5) % 1;
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.fillStyle = 'rgba(170, 240, 255, 0.45)';
    ctx.lineWidth = 1.6;
    [
      { x: -20, y: -10 - b1 * 22, r: 4.5 },
      { x: 22,  y: -14 - b2 * 20, r: 3.5 }
    ].forEach(b => {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  } else if (speciesId === 'cloud' || speciesId === 'thunder_cloud') {
    if (speciesId === 'thunder_cloud') {
      ctx.fillStyle = '#FFB703';
      ctx.strokeStyle = outline;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-8, -21); ctx.lineTo(-13, -33); ctx.lineTo(-3, -24); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(5, -22); ctx.lineTo(9, -34); ctx.lineTo(11, -22); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    if (Math.sin(time * 7) > 0.25 || speciesId === 'thunder_cloud') {
      ctx.strokeStyle = '#FFBE0B';
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-22, -16);
      ctx.lineTo(-27, -21);
      ctx.lineTo(-23, -22);
      ctx.lineTo(-28, -28);
      ctx.stroke();
    }
  } else if (speciesId === 'truffle') {
    ctx.fillStyle = '#4A342B';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-6, -18, 9.5, 7, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#755344';
    ctx.beginPath();
    ctx.arc(-8, -20, 2.2, 0, Math.PI * 2);
    ctx.arc(-3, -17, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6CC27B';
    ctx.beginPath();
    ctx.ellipse(5, -23, 4.5, 2.4, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (speciesId === 'crystal') {
    const nightBoost = opts.nightMode ? 0.32 : 0.14;
    const glowPulse = 0.25 + 0.18 * Math.sin(time * 4.5);
    ctx.fillStyle = `rgba(255, 130, 195, ${glowPulse + nightBoost})`;
    ctx.beginPath();
    ctx.arc(-1, -24, opts.nightMode ? 24 : 18, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.1;
    const crystals = opts.isShiny
      ? [
          { x: -10, y: -19, w: 6, h: 14, rot: -0.35, c: '#72EFDD' },
          { x: -1,  y: -21, w: 7.5, h: 18, rot: 0.05, c: '#FF85B3' },
          { x: 8,   y: -18, w: 5.5, h: 13, rot: 0.4,  c: '#FFD166' }
        ]
      : [
          { x: -10, y: -19, w: 6, h: 14, rot: -0.35, c: '#FF70A6' },
          { x: -1,  y: -21, w: 7.5, h: 18, rot: 0.05, c: '#FF99C8' },
          { x: 8,   y: -18, w: 5.5, h: 13, rot: 0.4,  c: '#F45B9A' }
        ];
    crystals.forEach(cr => {
      ctx.save();
      ctx.translate(cr.x, cr.y);
      ctx.rotate(cr.rot);
      ctx.fillStyle = cr.c;
      ctx.beginPath();
      ctx.moveTo(-cr.w / 2, 0);
      ctx.lineTo(0, -cr.h);
      ctx.lineTo(cr.w / 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.moveTo(-cr.w / 5, -1);
      ctx.lineTo(0, -cr.h + 2);
      ctx.lineTo(0, -1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    });
    const spk = 0.45 + 0.55 * Math.abs(Math.sin(time * 4));
    ctx.fillStyle = `rgba(255, 225, 245, ${spk})`;
    ctx.beginPath();
    ctx.arc(-18, -25, 2.8, 0, Math.PI * 2);
    ctx.arc(17, -21, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (speciesId === 'onsenpig') {
    // 頭頂摺好的溫暖小毛巾與上升熱氣
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-10, -25, 18, 7.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF758F';
    ctx.fillRect(-5, -24, 8, 2);
    // 溫泉熱氣絲
    const st = (time * 0.9) % 1;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.8 - st * 0.7})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-14, -18 - st * 10);
    ctx.quadraticCurveTo(-18, -23 - st * 10, -13, -27 - st * 10);
    ctx.stroke();
  } else if (speciesId === 'sulfboar') {
    // 鼻孔噗噗飄出的淡黃色硫磺小煙霧
    const sf1 = (time * 1.4) % 1;
    const sf2 = (time * 1.4 + 0.5) % 1;
    ctx.fillStyle = `rgba(235, 224, 90, ${0.8 - sf1 * 0.7})`;
    ctx.beginPath();
    ctx.arc(19 + sf1 * 9, -2 - sf1 * 10, 3.2 + sf1 * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(215, 198, 60, ${0.7 - sf2 * 0.6})`;
    ctx.beginPath();
    ctx.arc(17 + sf2 * 7, 1 - sf2 * 8, 2.5 + sf2 * 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (speciesId === 'steamhog') {
    // 背上雙茶壺蓋式蒸氣閥＋大浴巾＋節奏蒸氣噴發
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.1;
    [-12, -2].forEach((vx, idx) => {
      const lift = Math.abs(Math.sin(time * 5 + idx)) * 2.5;
      ctx.fillStyle = '#C9D6DF';
      ctx.beginPath();
      ctx.roundRect(vx - 4, -25, 8, 7, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath();
      ctx.ellipse(vx, -26 - lift, 6.5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const puff = (time * 1.2 + idx * 0.5) % 1;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.85 - puff * 0.8})`;
      ctx.beginPath();
      ctx.arc(vx - puff * 4, -32 - puff * 14, 3.5 + puff * 3, 0, Math.PI * 2);
      ctx.fill();
    });
    // 額前溫泉毛巾
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath();
    ctx.roundRect(1, -24, 15, 6.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3B98C6';
    ctx.fillRect(4, -22, 9, 2);
  } else if (speciesId === 'magepig') {
    // 幻夢巫師豬：星辰尖頂巫師帽＋發光魔法杖
    ctx.fillStyle = '#5B3491';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, -19, 19, 5.5, -0.08, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12, -20); ctx.quadraticCurveTo(-5, -44, 6, -42); ctx.quadraticCurveTo(9, -30, 12, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.fillRect(-10, -24, 20, 3);
    ctx.beginPath(); ctx.arc(1, -31, 2.5, 0, Math.PI * 2); ctx.fill();
    // 魔杖與發光寶石
    ctx.strokeStyle = '#7F5539'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(21, 14); ctx.lineTo(27, -14); ctx.stroke();
    ctx.fillStyle = '#D58BFF'; ctx.strokeStyle = outline; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(28, -16, 4.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, speciesId === 'magepig' ? -10 : 0);

  ctx.restore();
}

// === v2.2 ~ v2.9 新增動物與神獸 Canvas 繪圖函式（#021 ～ #050）===
function drawOtterCreature(ctx, speciesId, outline, time, blink, opts) {
  const isBlade = speciesId === 'bladeotter';
  const isSeal = speciesId === 'frostseal';
  const shiny = Boolean(opts.isShiny);
  const fur = shiny
    ? (isSeal ? '#FFE5F4' : isBlade ? '#78B4E8' : '#F2C69D')
    : (isSeal ? '#D8F3FF' : isBlade ? '#7A99B8' : '#C89B72');
  const belly = shiny ? '#FFFDF8' : (isSeal ? '#FFFFFF' : '#F8EAD4');

  // 流線水獺／海豹尾
  ctx.fillStyle = fur; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-12, 8); ctx.quadraticCurveTo(-32, 16, -28, 3); ctx.quadraticCurveTo(-20, -2, -12, 4);
  ctx.closePath(); ctx.fill(); ctx.stroke();

  // 身體與肚皮
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.ellipse(0, 5, isSeal ? 20 : 17, isSeal ? 16 : 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = belly;
  ctx.beginPath(); ctx.ellipse(4, 7, 11, 10.5, 0, 0, Math.PI * 2); ctx.fill();

  // 圓頭與小圓耳
  ctx.fillStyle = fur;
  if (!isSeal) {
    ctx.beginPath(); ctx.arc(-9, -15, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(10, -15, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.beginPath(); ctx.ellipse(2, -7, 16, 13.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (isBlade) {
    // 藍色浪花頭帶
    ctx.fillStyle = '#2B8CBE';
    ctx.beginPath(); ctx.roundRect(-13, -17, 29, 5.5, 2.5); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E0F7FF';
    ctx.beginPath(); ctx.arc(13, -14.2, 2.2, 0, Math.PI * 2); ctx.fill();
  } else if (isSeal) {
    // 雪花絨圍巾與冰晶皇冠
    ctx.fillStyle = '#FF758F';
    ctx.beginPath(); ctx.roundRect(-12, 0, 25, 6.5, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8CF2FF';
    ctx.beginPath();
    ctx.moveTo(-6, -19); ctx.lineTo(-4, -29); ctx.lineTo(1, -23); ctx.lineTo(4, -32);
    ctx.lineTo(8, -23); ctx.lineTo(12, -28); ctx.lineTo(11, -19); ctx.closePath();
    ctx.fill(); ctx.stroke();
  }

  // 臉蛋、鬍鬚與眼睛
  ctx.fillStyle = belly;
  ctx.beginPath(); ctx.ellipse(8, -2, 8.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  if (blink) {
    ctx.strokeStyle = outline; ctx.lineWidth = 2.1;
    ctx.beginPath(); ctx.moveTo(1, -8); ctx.lineTo(5.5, -8); ctx.moveTo(11, -8); ctx.lineTo(15, -8); ctx.stroke();
  } else {
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(3.5, -8, 2.8, 0, Math.PI * 2); ctx.arc(13, -8, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(4.3, -9, 1, 0, Math.PI * 2); ctx.arc(13.6, -9, 0.9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#593A2E';
  ctx.beginPath(); ctx.ellipse(9.5, -4, 2.6, 1.9, 0, 0, Math.PI * 2); ctx.fill();

  if (isBlade) {
    // 雙貝殼劍
    ctx.fillStyle = '#FDECF2'; ctx.strokeStyle = outline; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(14, 7); ctx.lineTo(29, -4); ctx.lineTo(24, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-11, 8); ctx.lineTo(-24, -2); ctx.lineTo(-17, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (!isSeal) {
    // 抱著粉紅扇貝
    ctx.fillStyle = '#FF9EBB'; ctx.strokeStyle = outline; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(10, 9, 7, Math.PI * 0.95, Math.PI * 0.05); ctx.lineTo(10, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, isSeal ? -8 : -4);
}

function drawFrogCreature(ctx, speciesId, outline, time, blink, opts) {
  const isToad = speciesId === 'thundtoad';
  const shiny = Boolean(opts.isShiny);
  const skin = shiny ? (isToad ? '#9BE8FF' : '#B8F2E6') : (isToad ? '#4EA87E' : '#65C470');
  const belly = shiny ? '#FFF3D6' : '#EBF9D9';

  // 後腳
  ctx.fillStyle = skin; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(-12, 16, 8, 5, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(12, 16, 8, 5, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 圓潤身體
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.ellipse(0, 3, isToad ? 22 : 18, isToad ? 17 : 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = belly;
  ctx.beginPath(); ctx.ellipse(4, 7, isToad ? 15 : 12, 9.5, 0, 0, Math.PI * 2); ctx.fill();

  if (isToad) {
    // 背部金色閃電花紋＋鼓脹大聲囊
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.moveTo(-16, -2); ctx.lineTo(-9, -9); ctx.lineTo(-12, -3); ctx.lineTo(-5, -8); ctx.lineTo(-10, 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#FFE89E';
    ctx.beginPath(); ctx.ellipse(9, 4, 9.5, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    // 臉頰藍色水泡
    ctx.fillStyle = 'rgba(110, 215, 255, 0.85)';
    ctx.beginPath(); ctx.arc(14, 2, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // 頭頂大眼睛
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(-4, -12, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(11, -12, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (!blink) {
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath(); ctx.arc(-4, -12, 4, 0, Math.PI * 2); ctx.arc(11, -12, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isToad ? '#D97706' : outline;
    ctx.beginPath(); ctx.arc(-3.2, -12, 2.2, 0, Math.PI * 2); ctx.arc(11.8, -12, 2.2, 0, Math.PI * 2); ctx.fill();
  }
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, -5);
}

function drawOwlCreature(ctx, speciesId, outline, time, blink, opts) {
  const isMyst = speciesId === 'mystowl';
  const shiny = Boolean(opts.isShiny);
  const bodyCol = shiny ? '#8F6AD9' : (isMyst ? '#374785' : '#2C3E7B');
  const bellyCol = shiny ? '#FFF3D6' : '#DCE4FA';

  const wingFlap = Math.sin(time * 6 + (opts.phase || 0)) * 3;
  ctx.fillStyle = bodyCol; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(-18, 2 + wingFlap, 6, 12, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(18, 2 - wingFlap, 6, 12, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 蛋型圓身
  ctx.beginPath(); ctx.ellipse(0, 1, isMyst ? 20 : 18, isMyst ? 20 : 18, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = bellyCol;
  ctx.beginPath(); ctx.ellipse(2, 6, 12, 11, 0, 0, Math.PI * 2); ctx.fill();

  if (isMyst) {
    // 胸前金色彎月與頭頂星紋巫師帽
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(2, 6, 5.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = bellyCol;
    ctx.beginPath(); ctx.arc(4, 5, 4.2, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#5C3C92'; ctx.strokeStyle = outline;
    ctx.beginPath(); ctx.ellipse(0, -17, 17, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-10, -18); ctx.lineTo(0, -37); ctx.lineTo(10, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(0, -26, 2.2, 0, Math.PI * 2); ctx.fill();
  }

  // 金色星星眼與小鳥喙
  ctx.fillStyle = '#FFD166';
  if (blink) {
    ctx.strokeStyle = '#FFD166'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(-7, -6); ctx.lineTo(-1, -6); ctx.moveTo(6, -6); ctx.lineTo(12, -6); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(-4, -6, 4.2, 0, Math.PI * 2); ctx.arc(9, -6, 4.2, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3B2E2A';
    ctx.beginPath(); ctx.arc(-3.5, -6, 1.9, 0, Math.PI * 2); ctx.arc(9.5, -6, 1.9, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#FF9F43'; ctx.strokeStyle = outline; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(1, -4); ctx.lineTo(5, -4); ctx.lineTo(3, 1); ctx.closePath(); ctx.fill(); ctx.stroke();
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, isMyst ? -11 : -4);
}

function drawBatCreature(ctx, speciesId, outline, time, blink, opts) {
  const isAmeth = speciesId === 'amethybat';
  const shiny = Boolean(opts.isShiny);
  const fur = shiny ? '#7AD9C7' : (isAmeth ? '#8D5CC9' : '#B99CE8');
  const wingFlap = Math.sin(time * 8 + (opts.phase || 0)) * 5;

  // 翅膀（紫晶翼蝠鑲嵌發光水晶）
  ctx.fillStyle = isAmeth ? '#5B3491' : '#7E5BB0';
  ctx.strokeStyle = outline; ctx.lineWidth = 2.2;
  [-1, 1].forEach(dir => {
    ctx.beginPath();
    ctx.moveTo(dir * 8, -2);
    ctx.quadraticCurveTo(dir * 28, -16 + wingFlap, dir * 32, 4 + wingFlap);
    ctx.quadraticCurveTo(dir * 20, 6 + wingFlap, dir * 10, 10);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    if (isAmeth) {
      ctx.fillStyle = '#E08BFF';
      ctx.beginPath(); ctx.arc(dir * 25, -4 + wingFlap, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5B3491';
    }
  });

  // 大招風耳
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.ellipse(-11, -17, 7, 11, -0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(12, -17, 7, 11, 0.35, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 圓身體與虎牙
  ctx.beginPath(); ctx.ellipse(1, 0, 16, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (!blink) {
    ctx.fillStyle = '#FFE066';
    ctx.beginPath(); ctx.arc(-4, -3, 2.8, 0, Math.PI * 2); ctx.arc(8, -3, 2.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-2, 4); ctx.lineTo(0, 8); ctx.lineTo(2, 4);
  ctx.moveTo(5, 4); ctx.lineTo(7, 8); ctx.lineTo(9, 4);
  ctx.fill();
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, -6);
}

function drawMoleCreature(ctx, speciesId, outline, time, blink, opts) {
  const isGem = speciesId === 'gemmole';
  const shiny = Boolean(opts.isShiny);
  const fur = shiny ? '#D9A87E' : (isGem ? '#6D5B57' : '#8A7066');

  ctx.fillStyle = fur; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(0, 4, isGem ? 21 : 18, isGem ? 17 : 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#F2DCC6';
  ctx.beginPath(); ctx.ellipse(5, 6, 11, 10, 0, 0, Math.PI * 2); ctx.fill();

  // 強壯掘土爪（寶石礦工鼴有鑽石爪）
  ctx.fillStyle = isGem ? '#72EFDD' : '#E2D4C8';
  ctx.beginPath(); ctx.ellipse(-10, 13, 6.5, 4.5, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(14, 13, 6.5, 4.5, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (isGem) {
    // 黃色礦工安全帽＋探照燈
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(2, -10, 15, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFDF0';
    ctx.beginPath(); ctx.arc(12, -16, 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // 銀色螺旋小鑽頭鼻子
  ctx.fillStyle = '#D9E4EC';
  ctx.beginPath(); ctx.moveTo(11, -3); ctx.lineTo(25, 1); ctx.lineTo(11, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (!blink) {
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(2, -4, 2.3, 0, Math.PI * 2); ctx.arc(10, -4, 2.3, 0, Math.PI * 2); ctx.fill();
  }
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, isGem ? -9 : -4);
}

function drawSnailCreature(ctx, speciesId, outline, time, blink, opts) {
  const isMagma = speciesId === 'magmasnail';
  const shiny = Boolean(opts.isShiny);
  const bodyCol = shiny ? '#FFE099' : (isMagma ? '#FFB87A' : '#A9F0D1');
  const shellCol = shiny ? '#80D8FF' : (isMagma ? '#E63946' : '#40D9A8');

  // 柔軟身體
  ctx.fillStyle = bodyCol; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(2, 12, 22, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 觸角眼睛
  ctx.beginPath(); ctx.moveTo(14, 5); ctx.lineTo(17, -7); ctx.moveTo(20, 6); ctx.lineTo(24, -6); ctx.stroke();
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.arc(17, -8, 2.5, 0, Math.PI * 2); ctx.arc(24, -7, 2.5, 0, Math.PI * 2); ctx.fill();

  // 發光螺旋背殼 / 火山晶螺殼
  ctx.fillStyle = shellCol;
  ctx.beginPath(); ctx.arc(-4, -1, isMagma ? 17 : 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = isMagma ? '#FFD166' : '#E6FFF6'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(-4, -1, 8, 0, Math.PI * 1.5); ctx.stroke();
  if (isMagma) {
    ctx.fillStyle = '#FF9F43';
    ctx.beginPath(); ctx.moveTo(-9, -15); ctx.lineTo(-4, -24); ctx.lineTo(1, -15); ctx.closePath(); ctx.fill();
  }
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, -6);
}

function drawFoxCatCreature(ctx, speciesId, outline, time, blink, opts) {
  const isAuro = speciesId === 'aurofox';
  const isCat = speciesId === 'starcat';
  const shiny = Boolean(opts.isShiny);
  const fur = shiny
    ? (isCat ? '#52408C' : '#FFE8F2')
    : (isCat ? '#2E3A6E' : isAuro ? '#F0FAFF' : '#FFFDF9');
  const earInner = isCat ? '#9BE8FF' : isAuro ? '#7CF5D4' : '#FFB5C5';

  // 尾巴（九尾極光尾 / 星塵雙尾 / 雪球尾）
  ctx.strokeStyle = outline; ctx.lineWidth = 2.1;
  if (isAuro) {
    [-0.5, -0.2, 0.1, 0.4].forEach((ang, i) => {
      ctx.save(); ctx.translate(-12, 8); ctx.rotate(ang + Math.sin(time * 3 + i) * 0.08);
      ctx.fillStyle = i % 2 === 0 ? '#7EF2C6' : '#B892FF';
      ctx.beginPath(); ctx.ellipse(-12, -2, 12, 4.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });
  } else if (isCat) {
    [-0.25, 0.25].forEach((ang, i) => {
      ctx.save(); ctx.translate(-12, 8); ctx.rotate(ang + Math.sin(time * 4 + i) * 0.1);
      ctx.fillStyle = '#5664B3';
      ctx.beginPath(); ctx.ellipse(-11, -3, 12, 3.8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(-18, 6, 8.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }

  // 身體與尖耳頭臉
  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.ellipse(0, 6, 15, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-11, -12); ctx.lineTo(-15, -28); ctx.lineTo(-2, -18); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -18); ctx.lineTo(15, -28); ctx.lineTo(14, -12); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = earInner;
  ctx.beginPath(); ctx.moveTo(-10, -15); ctx.lineTo(-13, -24); ctx.lineTo(-5, -18); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(6, -18); ctx.lineTo(13, -24); ctx.lineTo(12, -15); ctx.closePath(); ctx.fill();

  ctx.fillStyle = fur;
  ctx.beginPath(); ctx.ellipse(2, -7, 15, 12.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  if (!blink) {
    ctx.fillStyle = isCat ? '#72EFDD' : isAuro ? '#7A5AF8' : outline;
    ctx.beginPath(); ctx.arc(-2, -7, 2.7, 0, Math.PI * 2); ctx.arc(10, -7, 2.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#FF758F';
  ctx.beginPath(); ctx.arc(5, -3.5, 1.9, 0, Math.PI * 2); ctx.fill();
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, -7);
}

function drawPenguinCreature(ctx, speciesId, outline, time, blink, opts) {
  const isGent = speciesId === 'glaciopeng';
  const shiny = Boolean(opts.isShiny);
  const backCol = shiny ? '#7E65B8' : (isGent ? '#2E4C78' : '#4C89C4');

  // 企鵝身體與白肚皮
  ctx.fillStyle = backCol; ctx.strokeStyle = outline; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(0, 2, isGent ? 18 : 16, isGent ? 21 : 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.ellipse(2, 5, 11.5, 14, 0, 0, Math.PI * 2); ctx.fill();

  // 小鰭翅與橘色腳掌
  ctx.fillStyle = backCol;
  ctx.beginPath(); ctx.ellipse(-16, 4, 4.5, 10, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(16, 4, 4.5, 10, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FF9F43';
  ctx.beginPath(); ctx.ellipse(-7, 21, 5.5, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(8, 21, 5.5, 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (isGent) {
    // 冰晶領結與黑色小禮帽
    ctx.fillStyle = '#72EFDD';
    ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(3, 3); ctx.lineTo(-4, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(3, 3); ctx.lineTo(10, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2B2D42';
    ctx.beginPath(); ctx.roundRect(-12, -21, 26, 4, 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(-7, -33, 16, 12, 2); ctx.fill(); ctx.stroke();
  } else {
    // 紅色暖呼呼毛線圍巾
    ctx.fillStyle = '#E63946';
    ctx.beginPath(); ctx.roundRect(-12, -2, 26, 6.5, 3); ctx.fill(); ctx.stroke();
  }

  if (!blink) {
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(-2, -10, 2.5, 0, Math.PI * 2); ctx.arc(9, -10, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#FFB703';
  ctx.beginPath(); ctx.moveTo(2, -8); ctx.lineTo(11, -6); ctx.lineTo(2, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, isGent ? -12 : -5);
}

function drawBearCreature(ctx, speciesId, outline, time, blink, opts) {
  const isFrost = speciesId === 'frostbear';
  const isSouffle = speciesId === 'soufflebear';
  const shiny = Boolean(opts.isShiny);
  const fur = isSouffle
    ? (shiny ? '#FFEAA0' : '#F4BA62')
    : shiny ? (isFrost ? '#D6ECFF' : '#FFD9A8') : (isFrost ? '#EDF8FF' : '#B57B4C');

  ctx.fillStyle = fur; ctx.strokeStyle = outline; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(-11, -18, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(11, -18, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 4, isFrost ? 22 : 19.5, isFrost ? 20 : 18.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  if (isFrost) {
    // 極地冰晶鎧甲肩甲
    ctx.fillStyle = '#7CE0F4';
    ctx.beginPath(); ctx.moveTo(-22, -4); ctx.lineTo(-14, -14); ctx.lineTo(-8, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22, -4); ctx.lineTo(14, -14); ctx.lineTo(8, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
  } else if (isSouffle) {
    // 舒芙蕾蓬鬆鮮奶油圍領與頭頂鮮紅草莓
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(-8, -16, 6.5, 0, Math.PI * 2);
    ctx.arc(0, -18, 7.2, 0, Math.PI * 2);
    ctx.arc(8, -16, 6.5, 0, Math.PI * 2);
    ctx.fill();
    // 頭頂草莓
    ctx.fillStyle = '#FF476F';
    ctx.beginPath();
    ctx.moveTo(-6, -21);
    ctx.quadraticCurveTo(0, -34, 6, -21);
    ctx.quadraticCurveTo(0, -17, -6, -21);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#52B788';
    ctx.beginPath(); ctx.ellipse(-2.5, -28, 3.5, 1.8, -0.4, 0, Math.PI * 2); ctx.ellipse(2.5, -28, 3.5, 1.8, 0.4, 0, Math.PI * 2); ctx.fill();
    // 焦糖烘焙腮紅
    ctx.fillStyle = 'rgba(255, 120, 140, 0.55)';
    ctx.beginPath(); ctx.arc(-7, -5, 3, 0, Math.PI * 2); ctx.arc(13, -5, 3, 0, Math.PI * 2); ctx.fill();
  } else {
    // 發光蜂蜜罐
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.roundRect(5, 3, 13, 14, 4); ctx.fill(); ctx.stroke();
  }

  ctx.fillStyle = '#FFF3DF';
  ctx.beginPath(); ctx.ellipse(5, -4, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (!blink) {
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(-2, -10, 2.7, 0, Math.PI * 2); ctx.arc(10, -10, 2.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.ellipse(6, -5, 2.8, 2, 0, 0, Math.PI * 2); ctx.fill();
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, isSouffle ? -14 : -7);
}

function drawMythicCreature(ctx, speciesId, outline, time, blink, opts) {
  const shiny = Boolean(opts.isShiny);
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.4;

  if (speciesId === 'flamegriff' || speciesId === 'zephyhawk') {
    const isHawk = speciesId === 'zephyhawk';
    const wingCol = shiny ? '#A0E8FF' : (isHawk ? '#E57A44' : '#FFB703');
    const bodyCol = shiny ? '#FFF3BF' : (isHawk ? '#5C4D9C' : '#FF7B47');
    const flap = Math.sin(time * 7) * 5;
    ctx.fillStyle = wingCol;
    ctx.beginPath(); ctx.moveTo(-8, -4); ctx.quadraticCurveTo(-32, -24 + flap, -30, 4 + flap); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, -4); ctx.quadraticCurveTo(32, -24 + flap, 30, 4 + flap); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = bodyCol;
    ctx.beginPath(); ctx.ellipse(0, 3, 16, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE082';
    ctx.beginPath(); ctx.arc(2, -10, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF9F1C';
    ctx.beginPath(); ctx.moveTo(10, -11); ctx.lineTo(20, -8); ctx.lineTo(10, -5); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (!blink) {
      ctx.fillStyle = outline; ctx.beginPath(); ctx.arc(6, -12, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (speciesId === 'volticorn') {
    const bodyCol = shiny ? '#FFE6F2' : '#F4F8FF';
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.moveTo(-16, -2); ctx.lineTo(-28, -12); ctx.lineTo(-22, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = bodyCol;
    ctx.beginPath(); ctx.ellipse(0, 5, 17, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(6, -10, 11, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 雷霆螺旋聖角
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.moveTo(5, -18); ctx.lineTo(13, -34); ctx.lineTo(12, -16); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (!blink) {
      ctx.fillStyle = '#4A3B8C'; ctx.beginPath(); ctx.arc(10, -11, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (speciesId === 'jadeturtle') {
    const shellCol = shiny ? '#7CE0F4' : '#3E9C66';
    ctx.fillStyle = '#99E2B4';
    ctx.beginPath(); ctx.ellipse(-12, 16, 6, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(10, 16, 6, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = shellCol;
    ctx.beginPath(); ctx.arc(-2, 4, 19, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#A8E6CF';
    ctx.beginPath(); ctx.arc(17, 4, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (!blink) { ctx.fillStyle = outline; ctx.beginPath(); ctx.arc(20, 2, 2.2, 0, Math.PI * 2); ctx.fill(); }
  } else if (speciesId === 'floradeer') {
    const fur = shiny ? '#FFE6F2' : '#FFEAD2';
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.ellipse(0, 6, 16, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(5, -9, 11, 10, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 櫻花翡翠鹿角
    ctx.strokeStyle = '#6B4226'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(-8, -32); ctx.moveTo(8, -18); ctx.lineTo(16, -32); ctx.stroke();
    ctx.fillStyle = '#FF9EBB';
    ctx.beginPath(); ctx.arc(-9, -32, 4.2, 0, Math.PI * 2); ctx.arc(16, -32, 4.2, 0, Math.PI * 2); ctx.arc(3, -29, 3.5, 0, Math.PI * 2); ctx.fill();
    if (!blink) { ctx.fillStyle = outline; ctx.beginPath(); ctx.arc(9, -10, 2.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (speciesId === 'solaleo') {
    const fur = shiny ? '#FFE0A3' : '#FF9F43';
    ctx.fillStyle = fur;
    ctx.beginPath(); ctx.ellipse(-3, 5, 18, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 烈日鬃毛
    ctx.fillStyle = '#FF5400';
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const r = i % 2 === 0 ? 18 : 13;
      const px = 6 + Math.cos(a) * r, py = -8 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE082';
    ctx.beginPath(); ctx.arc(7, -8, 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    if (!blink) { ctx.fillStyle = outline; ctx.beginPath(); ctx.arc(11, -9, 2.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (speciesId === 'whalepig') {
    // #051 深海珍珠鯨豬 (Whalepig)：藍鯨小豬＋頭頂噴泉頂著發光珍珠！
    const bodyCol = shiny ? '#88E8FF' : '#4597D1';
    const bellyCol = shiny ? '#F0FDFF' : '#DFF5FF';
    // 鯨魚尾鰭
    ctx.fillStyle = bodyCol;
    ctx.beginPath();
    ctx.moveTo(-16, 4);
    ctx.quadraticCurveTo(-29, -8, -28, -14);
    ctx.quadraticCurveTo(-22, -4, -18, 2);
    ctx.quadraticCurveTo(-28, 10, -27, 16);
    ctx.quadraticCurveTo(-20, 8, -15, 7);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // 圓滾滾藍鯨身體
    ctx.fillStyle = bodyCol;
    ctx.beginPath(); ctx.ellipse(1, 3, 21, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 條紋白肚皮
    ctx.fillStyle = bellyCol;
    ctx.beginPath(); ctx.ellipse(3, 10, 16, 7.5, 0, 0, Math.PI); ctx.fill();
    // 小小水豚豬鼻
    ctx.fillStyle = '#FFACC7';
    ctx.beginPath(); ctx.ellipse(15, 2, 7.5, 5.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(13, 2, 1.3, 0, Math.PI * 2); ctx.arc(17, 2, 1.3, 0, Math.PI * 2); ctx.fill();
    if (!blink) {
      ctx.beginPath(); ctx.arc(7, -4, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    // 頭頂小噴泉水柱
    const spoutBob = Math.sin(time * 5.5) * 2;
    ctx.strokeStyle = '#72EFDD';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.quadraticCurveTo(-6, -24 + spoutBob, -10, -21 + spoutBob);
    ctx.moveTo(0, -13); ctx.quadraticCurveTo(6, -24 + spoutBob, 10, -21 + spoutBob);
    ctx.stroke();
    // 浮在噴泉頂端的發光深海珍珠
    const pGlow = 0.5 + 0.5 * Math.sin(time * 4.5);
    ctx.fillStyle = `rgba(255, 245, 195, ${0.42 + pGlow * 0.35})`;
    ctx.beginPath(); ctx.arc(0, -27 + spoutBob, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = '#72EFDD';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, -27 + spoutBob, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    // #050 冬之創世玄武豬 (Genepig)：玄武冰甲 + 背負發光冰晶世界樹！
    const bodyCol = shiny ? '#FFF0C2' : '#90E0EF';
    ctx.fillStyle = '#2A6F97';
    ctx.beginPath(); ctx.arc(0, 2, 22, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    // 背上世界樹
    ctx.fillStyle = '#6B4226'; ctx.fillRect(-3, -24, 6, 10);
    ctx.fillStyle = '#72EFDD';
    ctx.beginPath(); ctx.arc(0, -28, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = bodyCol;
    ctx.beginPath(); ctx.ellipse(2, 6, 20, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#CAF0F8';
    ctx.beginPath(); ctx.ellipse(12, 6, 7.5, 5.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(10, 6, 1.3, 0, Math.PI * 2); ctx.arc(14, 6, 1.3, 0, Math.PI * 2); ctx.fill();
    if (!blink) { ctx.beginPath(); ctx.arc(6, 0, 2.7, 0, Math.PI * 2); ctx.arc(15, 0, 2.5, 0, Math.PI * 2); ctx.fill(); }
  }
  drawCreatureEffectsAndAccessory(ctx, outline, time, opts, speciesId === 'whalepig' ? -12 : -9);
}

function drawFarmerBobbi(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.5) * 1.4;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(59, 46, 42, 0.2)';
  ctx.beginPath();
  ctx.ellipse(0, 18 + bob, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const outline = '#3F2D27';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outline;

  ctx.fillStyle = '#5B463E';
  ctx.beginPath();
  ctx.roundRect(-8, 10, 6.5, 8, 3);
  ctx.roundRect(1.5, 10, 6.5, 8, 3);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#4B79A1';
  ctx.beginPath();
  ctx.roundRect(-12, -3, 24, 16, 8);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#E57A44';
  ctx.beginPath();
  ctx.roundRect(-10, -4, 20, 6, 3);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#FFE0C4';
  ctx.beginPath();
  ctx.arc(0, -13, 11.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#FFFDF5';
  ctx.beginPath();
  ctx.ellipse(0, -6.5, 9, 5.5, 0, 0, Math.PI);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.arc(-4, -14, 1.8, 0, Math.PI * 2);
  ctx.arc(4, -14, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F6C453';
  ctx.beginPath();
  ctx.ellipse(0, -21.5, 18, 5.8, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -22, 10, Math.PI, 0);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#D94F3D';
  ctx.fillRect(-9.5, -24.5, 19, 3);

  ctx.restore();
}

// 第二章 NPC「溫泉老闆娘・阿梅」
function drawOnsenAmei(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.7 + 0.8) * 1.4;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(59, 46, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 18 + bob, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const outline = '#3F2D27';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outline;

  // 木屐
  ctx.fillStyle = '#A47148';
  ctx.beginPath();
  ctx.roundRect(-8, 11, 6, 7, 2);
  ctx.roundRect(2, 11, 6, 7, 2);
  ctx.fill(); ctx.stroke();

  // 可愛粉紅與靛青溫泉浴衣
  ctx.fillStyle = '#FF8FA3';
  ctx.beginPath();
  ctx.roundRect(-12, -4, 24, 17, 7);
  ctx.fill(); ctx.stroke();
  // 腰帶與白圍裙
  ctx.fillStyle = '#3B98C6';
  ctx.fillRect(-10, 2, 20, 4.5);
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.roundRect(-8, 5, 16, 8, 3);
  ctx.fill(); ctx.stroke();

  // 頭髮後髮髻與髮簪
  ctx.fillStyle = '#4A352F';
  ctx.beginPath();
  ctx.arc(0, -24, 6.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#FF595E';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-9, -27);
  ctx.lineTo(9, -22);
  ctx.stroke();

  // 臉蛋與瀏海
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#FFE3CE';
  ctx.beginPath();
  ctx.arc(0, -13, 11.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#4A352F';
  ctx.beginPath();
  ctx.arc(0, -16, 11.2, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 110, 130, 0.45)';
  ctx.beginPath();
  ctx.ellipse(-6, -10.5, 2.8, 1.8, 0, 0, Math.PI * 2);
  ctx.ellipse(6, -10.5, 2.8, 1.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.arc(-3.8, -12.5, 1.7, 0, Math.PI * 2);
  ctx.arc(3.8, -12.5, 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// 第三章 NPC「森林管理員・里歐」
function drawRangerLeo(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.6 + 0.4) * 1.4;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(59, 46, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 18 + bob, 15, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const outline = '#3F2D27';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outline;

  // 探險靴
  ctx.fillStyle = '#6B4E3D';
  ctx.beginPath();
  ctx.roundRect(-8, 10, 6.5, 8, 2.5);
  ctx.roundRect(1.5, 10, 6.5, 8, 2.5);
  ctx.fill(); ctx.stroke();

  // 橡果森林巡林員綠背心與卡其褲
  ctx.fillStyle = '#4E945B';
  ctx.beginPath();
  ctx.roundRect(-12, -4, 24, 17, 7);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#E6C280';
  ctx.fillRect(-10, 4, 20, 4);
  ctx.fillStyle = '#FFE8C2';
  ctx.beginPath();
  ctx.roundRect(-5, -3, 10, 8, 3);
  ctx.fill(); ctx.stroke();

  // 紅領巾
  ctx.fillStyle = '#E56343';
  ctx.beginPath();
  ctx.moveTo(-8, -3);
  ctx.lineTo(0, 3);
  ctx.lineTo(8, -3);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // 臉部與微笑
  ctx.fillStyle = '#FFE2CA';
  ctx.beginPath();
  ctx.arc(0, -13, 11.2, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#6D4C3D';
  ctx.beginPath();
  ctx.arc(0, -16, 11.2, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 120, 120, 0.4)';
  ctx.beginPath();
  ctx.ellipse(-6, -10.5, 2.6, 1.7, 0, 0, Math.PI * 2);
  ctx.ellipse(6, -10.5, 2.6, 1.7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.arc(-3.8, -12.8, 1.7, 0, Math.PI * 2);
  ctx.arc(3.8, -12.8, 1.7, 0, Math.PI * 2);
  ctx.fill();

  // 巡林員寬邊帽與橡果徽章
  ctx.fillStyle = '#538D5B';
  ctx.beginPath();
  ctx.ellipse(0, -21, 17, 5.2, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -21.5, 9.5, Math.PI, 0);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath();
  ctx.arc(0, -24, 3, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.restore();
}

// 第四徽章 NPC「道場館主・阿拳」
function drawDojoMaster(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 3) * 1.4;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(59, 46, 42, 0.2)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
  const outline = '#3F2D27'; ctx.lineWidth = 2.4; ctx.strokeStyle = outline;
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath(); ctx.roundRect(-12, -4, 24, 17, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2B2D42'; ctx.fillRect(-11, 4, 22, 4.5);
  ctx.fillStyle = '#FFE0C4';
  ctx.beginPath(); ctx.arc(0, -13, 11.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#E56343'; ctx.fillRect(-11, -19, 22, 4.5);
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.arc(-4, -12, 1.8, 0, Math.PI * 2); ctx.arc(4, -12, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// 第五章 NPC「湖畔尋寶客・阿海」
function drawFisherAhai(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.4 + 0.5) * 1.4;
  ctx.save(); ctx.translate(cx, cy - bob); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(20, 35, 65, 0.24)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 15, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  const outline = '#2A334B'; ctx.lineWidth = 2.4; ctx.strokeStyle = outline;
  ctx.fillStyle = '#3B7EA1';
  ctx.beginPath(); ctx.roundRect(-12, -4, 24, 17, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD166'; ctx.fillRect(-10, 2, 20, 4);
  ctx.fillStyle = '#FFE2CA';
  ctx.beginPath(); ctx.arc(0, -13, 11.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#48CAE4';
  ctx.beginPath(); ctx.ellipse(0, -21, 15, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -21.5, 9, Math.PI, 0); ctx.fill(); ctx.stroke();
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.arc(-3.8, -12.5, 1.7, 0, Math.PI * 2); ctx.arc(3.8, -12.5, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// 第六章 NPC「地底考古學家・博士」
function drawProfStone(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.5 + 0.2) * 1.3;
  ctx.save(); ctx.translate(cx, cy - bob); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(30, 18, 48, 0.25)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 15, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  const outline = '#3D2C4D'; ctx.lineWidth = 2.4; ctx.strokeStyle = outline;
  ctx.fillStyle = '#F7F4FB';
  ctx.beginPath(); ctx.roundRect(-12, -4, 24, 17, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8E5CC9'; ctx.fillRect(-5, -3, 10, 10);
  ctx.fillStyle = '#FFE3CE';
  ctx.beginPath(); ctx.arc(0, -13, 11.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.arc(0, -17, 12, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFDF0';
  ctx.beginPath(); ctx.arc(0, -23, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.arc(-3.8, -12, 1.8, 0, Math.PI * 2); ctx.arc(3.8, -12, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// 第七章 NPC「極光守護者・雪莉」
function drawSnowSherry(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.7 + 0.6) * 1.4;
  ctx.save(); ctx.translate(cx, cy - bob); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(20, 45, 70, 0.22)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 15, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  const outline = '#2B4059'; ctx.lineWidth = 2.4; ctx.strokeStyle = outline;
  ctx.fillStyle = '#7EC8E3';
  ctx.beginPath(); ctx.roundRect(-12, -4, 24, 17, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.roundRect(-13, -4, 26, 6, 3); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFE6DC';
  ctx.beginPath(); ctx.arc(0, -13, 11.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#56CFE1';
  ctx.beginPath(); ctx.arc(0, -16, 11.5, Math.PI, 0); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(0, -27, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.arc(-3.8, -12, 1.7, 0, Math.PI * 2); ctx.arc(3.8, -12, 1.7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// 冠軍聯盟總冠軍「阿爾法大師」
function drawChampionMaster(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.8) * 1.5;
  ctx.save(); ctx.translate(cx, cy - bob); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(90, 60, 15, 0.24)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 16, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  const outline = '#4A352F'; ctx.lineWidth = 2.4; ctx.strokeStyle = outline;
  ctx.fillStyle = '#8E5CC9';
  ctx.beginPath(); ctx.moveTo(-15, -2); ctx.lineTo(-19, 17); ctx.lineTo(19, 17); ctx.lineTo(15, -2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.roundRect(-11, -4, 22, 17, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFE2CA';
  ctx.beginPath(); ctx.arc(0, -13, 11.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.moveTo(-9, -20); ctx.lineTo(-11, -30); ctx.lineTo(-4, -24); ctx.lineTo(0, -33); ctx.lineTo(4, -24); ctx.lineTo(11, -30); ctx.lineTo(9, -20); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = outline;
  ctx.beginPath(); ctx.arc(-3.8, -12, 1.8, 0, Math.PI * 2); ctx.arc(3.8, -12, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawRaccoonMerchant(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 3.2) * 1.5;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(59, 46, 42, 0.22)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 16, 5.5, 0, 0, Math.PI * 2); ctx.fill();

  const outline = '#4A352F';
  ctx.lineWidth = 2.3;
  ctx.strokeStyle = outline;

  // 條紋大尾巴
  ctx.save();
  ctx.rotate(Math.sin(time * 4) * 0.12);
  ctx.fillStyle = '#9C7A5B';
  ctx.beginPath();
  ctx.ellipse(-15, 7, 10, 5.5, -0.45, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4A352F';
  ctx.beginPath(); ctx.ellipse(-18, 5, 3, 4.5, -0.45, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // 身後的奇幻大包裹
  ctx.fillStyle = '#E09F5A';
  ctx.beginPath();
  ctx.arc(-11, -2, 10, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFF3D6';
  ctx.beginPath(); ctx.arc(-11, -3, 3.5, 0, Math.PI * 2); ctx.fill();

  // 圓滾滾身體與圍巾
  ctx.fillStyle = '#9C7A5B';
  ctx.beginPath(); ctx.roundRect(-10, -4, 21, 18, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#D9534F';
  ctx.beginPath(); ctx.roundRect(-9, -4, 19, 5, 2.5); ctx.fill(); ctx.stroke();

  // 浣熊耳朵與頭部
  ctx.fillStyle = '#8C6B4D';
  ctx.beginPath();
  ctx.arc(-8, -21, 4.5, 0, Math.PI * 2);
  ctx.arc(8, -21, 4.5, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = '#B89574';
  ctx.beginPath(); ctx.ellipse(0, -13, 12.5, 10.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 經典黑眼罩＋亮眼
  ctx.fillStyle = '#3F2D27';
  ctx.beginPath();
  ctx.ellipse(-4.5, -13, 4.2, 3.1, -0.15, 0, Math.PI * 2);
  ctx.ellipse(4.5, -13, 4.2, 3.1, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.arc(-4.2, -13.2, 1.5, 0, Math.PI * 2);
  ctx.arc(4.2, -13.2, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // 淺色鼻嘴
  ctx.fillStyle = '#F7EBD9';
  ctx.beginPath(); ctx.ellipse(0, -9, 5.5, 3.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3F2D27';
  ctx.beginPath(); ctx.arc(0, -10.2, 1.7, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
}

function drawArenaNpc(ctx, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 3.6) * 1.6;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(59, 46, 42, 0.22)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 15, 5.2, 0, 0, Math.PI * 2); ctx.fill();

  const outline = '#4A352F';
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = outline;

  // 競技場戰袍
  ctx.fillStyle = '#E56343';
  ctx.beginPath(); ctx.roundRect(-11, -4, 22, 18, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.roundRect(-9, -4, 18, 5, 2.5); ctx.fill(); ctx.stroke();

  // 頭部＋金紅戰鬥頭帶
  ctx.fillStyle = '#FFE2CA';
  ctx.beginPath(); ctx.arc(0, -13, 11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#C93B2B';
  ctx.beginPath(); ctx.roundRect(-11.5, -21, 23, 5.5, 2.5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.arc(0, -18.2, 2.6, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = outline;
  ctx.beginPath();
  ctx.arc(-3.6, -12, 1.8, 0, Math.PI * 2);
  ctx.arc(3.6, -12, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// v5.0 村民支線 NPC 繪製：梅婆、畫家少女小彩、極光旅人蒼風
function drawQuestVillagerNpc(ctx, questId, cx, cy, time, scale = 1) {
  const bob = Math.sin(time * 2.6 + (questId === 'painter' ? 1 : questId === 'traveler' ? 2 : 0)) * 1.4;
  ctx.save();
  ctx.translate(cx, cy - bob);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(59, 46, 42, 0.20)';
  ctx.beginPath(); ctx.ellipse(0, 18 + bob, 14, 4.8, 0, 0, Math.PI * 2); ctx.fill();
  const outline = '#4A352F';
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = outline;

  if (questId === 'grandma') {
    // 暖橘針織開襟衫與白色圍裙
    ctx.fillStyle = '#E8926B';
    ctx.beginPath(); ctx.roundRect(-11, -3, 22, 18, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath(); ctx.roundRect(-7, 2, 14, 13, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE4CE';
    ctx.beginPath(); ctx.arc(0, -13, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 銀白髮髻
    ctx.fillStyle = '#EFECE8';
    ctx.beginPath(); ctx.arc(0, -24, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -17, 10.8, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(-3.6, -11.5, 1.6, 0, Math.PI * 2); ctx.arc(3.6, -11.5, 1.6, 0, Math.PI * 2); ctx.fill();
  } else if (questId === 'painter') {
    // 畫家背帶裙與貝雷帽＋手中調色盤
    ctx.fillStyle = '#7AA8E8';
    ctx.beginPath(); ctx.roundRect(-10, -3, 20, 18, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE6D4';
    ctx.beginPath(); ctx.arc(0, -13, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#E0648B';
    ctx.beginPath(); ctx.ellipse(-1, -21, 12.5, 5.5, -0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // 手上小調色盤
    ctx.fillStyle = '#FFF2D6';
    ctx.beginPath(); ctx.ellipse(12, 4, 6.5, 4.5, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF5D8F'; ctx.beginPath(); ctx.arc(10, 3, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38B6FF'; ctx.beginPath(); ctx.arc(14, 4, 1.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(-3.5, -12, 1.7, 0, Math.PI * 2); ctx.arc(3.5, -12, 1.7, 0, Math.PI * 2); ctx.fill();
  } else if (questId === 'xiaoyou') {
    // 星願少女・小悠：櫻花裙裝與頭頂大蝴蝶結
    ctx.fillStyle = '#FF94BD';
    ctx.beginPath(); ctx.roundRect(-11, -3, 22, 18, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath(); ctx.roundRect(-6, -1, 12, 7, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE7D8';
    ctx.beginPath(); ctx.arc(0, -13, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#5B3942';
    ctx.beginPath(); ctx.arc(0, -17, 11, Math.PI, 0); ctx.fill(); ctx.stroke();
    // 頭頂閃亮粉金蝴蝶結
    ctx.fillStyle = '#FF5D9E';
    ctx.beginPath(); ctx.ellipse(-7, -25, 6.2, 3.8, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(7, -25, 6.2, 3.8, 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(0, -25, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(-3.6, -12, 1.7, 0, Math.PI * 2); ctx.arc(3.6, -12, 1.7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255, 110, 150, 0.5)';
    ctx.beginPath(); ctx.arc(-5.6, -9.5, 2.1, 0, Math.PI * 2); ctx.arc(5.6, -9.5, 2.1, 0, Math.PI * 2); ctx.fill();
  } else {
    // 旅人長風衣與毛茸圍巾
    ctx.fillStyle = '#3A748F';
    ctx.beginPath(); ctx.roundRect(-11, -3, 22, 18, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FF9F68';
    ctx.beginPath(); ctx.roundRect(-10, -5, 20, 6, 3); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE5D2';
    ctx.beginPath(); ctx.arc(0, -13, 10.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#2B4C5E';
    ctx.beginPath(); ctx.arc(0, -17, 11, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath(); ctx.arc(0, -27, 3.8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath(); ctx.arc(-3.6, -12, 1.7, 0, Math.PI * 2); ctx.arc(3.6, -12, 1.7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawMasterBadge(canvas, variant = 'truffle') {
  if (!canvas) return;
  const size = 110;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  ctx.translate(size / 2, size / 2);
  const palettes = {
    truffle:  { ribbon: '#E56343', rim: '#FFD166', center: '#FFF6CF', icon: '🐽' },
    spa:      { ribbon: '#3B98C6', rim: '#FF9F68', center: '#E6F7FF', icon: '♨️' },
    acorn:    { ribbon: '#4CA66B', rim: '#A7E275', center: '#F3FCEB', icon: '🌰' },
    dojo:     { ribbon: '#4D82D6', rim: '#FFE066', center: '#EBF3FF', icon: '🥋' },
    lake:     { ribbon: '#2B59C3', rim: '#72EFDD', center: '#E8F7FF', icon: '🌙' },
    cavern:   { ribbon: '#8E5CC9', rim: '#E0AAFF', center: '#F7EBFF', icon: '💎' },
    aurora:   { ribbon: '#38B6FF', rim: '#A0F0ED', center: '#EFFFFF', icon: '❄️' },
    champion: { ribbon: '#C93B2B', rim: '#FFE066', center: '#FFF9D6', icon: '👑' }
  };
  const pal = palettes[variant] || palettes.truffle;

  ctx.fillStyle = pal.ribbon;
  ctx.strokeStyle = '#4A352F';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-18, 18); ctx.lineTo(-26, 46); ctx.lineTo(-10, 38); ctx.lineTo(-4, 46); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(18, 18); ctx.lineTo(26, 46); ctx.lineTo(10, 38); ctx.lineTo(4, 46); ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = pal.rim;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI * 2) / 16;
    const r = i % 2 === 0 ? 38 : 32;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  ctx.fillStyle = pal.center;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  if (variant === 'truffle') {
    ctx.fillStyle = '#FFB7C5';
    ctx.beginPath(); ctx.ellipse(0, 2, 13, 9.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#4A352F';
    ctx.beginPath(); ctx.ellipse(-4.5, 2, 2, 3, 0, 0, Math.PI * 2); ctx.ellipse(4.5, 2, 2, 3, 0, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.font = '28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pal.icon, 0, 2);
  }
}

function drawTrainer(ctx, cx, cy, time, isMoving, facing, outfitId = state.selectedOutfit || 'default') {
  const walkWave = isMoving ? Math.sin(time * 12) : 0;
  const stepBob = isMoving ? Math.abs(Math.sin(time * 12)) * 3.2 : Math.sin(time * 3) * 1.0;
  const cloakSway = isMoving ? walkWave * 2.3 : Math.sin(time * 2.6) * 0.6;
  const legSwing = isMoving ? walkWave * 3.0 : 0;
  const earBounce = isMoving ? Math.sin(time * 12 + 0.6) * 0.14 : Math.sin(time * 3) * 0.04;

  ctx.save();
  ctx.translate(cx, cy - stepBob);

  // 地面陰影（保持貼地不隨呼吸縮放）
  ctx.fillStyle = 'rgba(59, 46, 42, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 16 + stepBob, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // 待機柔和呼吸縮放
  if (!isMoving) {
    const breath = Math.sin(time * 3.1) * 0.025;
    ctx.translate(0, 14);
    ctx.scale(1 + breath * 0.45, 1 - breath * 0.45);
    ctx.translate(0, -14);
  }

  const outline = '#3F2D27';
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = outline;

  // 1. 黃金冠軍披風（背後飄揚）
  if (outfitId === 'champion_cape') {
    const capeSway = Math.sin(time * 7) * 2.4;
    ctx.fillStyle = '#D94436';
    ctx.beginPath();
    ctx.moveTo(-9.5, -1);
    ctx.lineTo(-16 - facing * 2.5 + capeSway, 13.5);
    ctx.lineTo(16 - facing * 2.5 + capeSway, 13.5);
    ctx.lineTo(9.5, -1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#FFD166';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-14 - facing * 2.5 + capeSway, 11.5);
    ctx.lineTo(14 - facing * 2.5 + capeSway, 11.5);
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.2;
  }

  // 2. Q版小短腿（走路一左一右擺動）
  ctx.fillStyle = '#5B433B';
  ctx.beginPath();
  ctx.roundRect(-6.8, 7.5 + legSwing * 0.85, 5.4, 7.2, 2.7);
  ctx.roundRect(1.4, 7.5 - legSwing * 0.85, 5.4, 7.2, 2.7);
  ctx.fill();
  ctx.stroke();

  // 3. 2頭身圓滾滾小身體＋小斗篷造型（走路左右輕擺）
  const cloakColors = {
    default: '#FF9EB5',      // 預設：粉紅小豬連帽小斗篷
    hunter: '#9C6B3B',       // 松露獵人棕披肩
    piggy_hood: '#FF789B',   // 特級粉紅小豬玩偶斗篷
    champion_cape: '#354F8A' // 冠軍深藍禮裝
  };
  const trimColors = {
    default: '#FFF4DC',
    hunter: '#D49A42',
    piggy_hood: '#FFEFF4',
    champion_cape: '#FFD166'
  };

  // 小手臂／小手（在斗篷兩側可愛擺動）
  ctx.fillStyle = '#FFE3CE';
  ctx.beginPath();
  ctx.ellipse(-10.5 + cloakSway * 0.25, 5.2 - legSwing * 0.45, 3.1, 2.7, -0.3, 0, Math.PI * 2);
  ctx.ellipse(10.5 + cloakSway * 0.25, 5.2 + legSwing * 0.45, 3.1, 2.7, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 可愛鐘形小斗篷主體
  ctx.fillStyle = cloakColors[outfitId] || cloakColors.default;
  ctx.beginPath();
  ctx.moveTo(-7.5, -1.5);
  ctx.quadraticCurveTo(-12.5 + cloakSway * 0.5, 5.5, -11.5 + cloakSway, 10.5);
  ctx.quadraticCurveTo(cloakSway * 0.5, 12.6, 11.5 + cloakSway, 10.5);
  ctx.quadraticCurveTo(12.5 + cloakSway * 0.5, 5.5, 7.5, -1.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 斗篷下擺奶油色花邊／滾邊與領結扣
  ctx.strokeStyle = trimColors[outfitId] || trimColors.default;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-9.8 + cloakSway * 0.85, 9.2);
  ctx.quadraticCurveTo(cloakSway * 0.5, 11.2, 9.8 + cloakSway * 0.85, 9.2);
  ctx.stroke();

  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.2;
  ctx.fillStyle = trimColors[outfitId] || trimColors.default;
  ctx.beginPath();
  ctx.roundRect(-7.2, -1.8, 14.4, 4.2, 2.2);
  ctx.fill();
  ctx.stroke();

  // 領口小蝴蝶結／徽章扣
  ctx.fillStyle = outfitId === 'champion_cape' ? '#E63946' : '#FF6F91';
  ctx.beginPath();
  ctx.arc(0, 0.8, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 4. 連帽兜（預設粉紅小豬連帽 & 小豬頭套均自帶大頭外包覆帽兜與垂垂豬耳）
  if (outfitId === 'default' || outfitId === 'piggy_hood') {
    const hoodColor = outfitId === 'piggy_hood' ? '#FF789B' : '#FF9EB5';
    const earInner = '#FFC7D6';

    // 兩隻垂垂可愛小豬耳朵（隨走路輕輕晃動）
    ctx.save();
    ctx.translate(-10.8, -16.8);
    ctx.rotate(-0.62 - earBounce);
    ctx.fillStyle = hoodColor;
    ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 6.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = earInner;
    ctx.beginPath(); ctx.ellipse(0.4, 0.4, 2.2, 3.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(10.8, -16.8);
    ctx.rotate(0.62 + earBounce);
    ctx.fillStyle = hoodColor;
    ctx.beginPath(); ctx.ellipse(0, 0, 4.2, 6.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = earInner;
    ctx.beginPath(); ctx.ellipse(-0.4, 0.4, 2.2, 3.8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    // 圓滾滾粉紅連帽外框
    ctx.fillStyle = hoodColor;
    ctx.beginPath();
    ctx.ellipse(0, -11.2, 14.0, 12.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 5. 大大的 Q 版圓潤臉蛋（2頭身核心比例）
  ctx.fillStyle = '#FFE5D0';
  ctx.beginPath();
  if (outfitId === 'default' || outfitId === 'piggy_hood') {
    ctx.ellipse(0, -10.2, 11.4, 9.8, 0, 0, Math.PI * 2);
  } else {
    ctx.ellipse(0, -11.0, 12.6, 11.4, 0, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.stroke();

  // 瀏海小髮絲（從帽緣或額頭微微探出，增加見習訓練師可愛感）
  ctx.fillStyle = '#6E473B';
  ctx.beginPath();
  ctx.moveTo(-6.5, -18.5);
  ctx.quadraticCurveTo(-3, -15.2, 0, -17.8);
  ctx.quadraticCurveTo(3.2, -15.0, 6.5, -18.5);
  ctx.quadraticCurveTo(0, -21.2, -6.5, -18.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 6. 頭頂飾品與成就換裝相容層
  if (outfitId === 'hunter') {
    // 松露獵人探險帽＋紅羽毛（貼合大頭尺寸）
    ctx.fillStyle = '#B57B4C';
    ctx.beginPath();
    ctx.ellipse(0, -19.2, 15.8, 4.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(-9.2, -27.2, 18.4, 9.4, 4.2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E56343';
    ctx.beginPath();
    ctx.ellipse(9.5, -25.2, 5.2, 2.3, -0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (outfitId === 'champion_cape') {
    // 黃金冠軍皇冠（穩穩戴在大頭頂端）
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.moveTo(-9.5, -19.5);
    ctx.lineTo(-10.8, -28.2);
    ctx.lineTo(-4.2, -23.8);
    ctx.lineTo(0, -30.0);
    ctx.lineTo(4.2, -23.8);
    ctx.lineTo(10.8, -28.2);
    ctx.lineTo(9.5, -19.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#E63946';
    ctx.beginPath();
    ctx.arc(0, -22.8, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // 預設粉紅小豬連帽 & 小豬頭套：帽頂立體小豬鼻裝飾
    const snoutFill = outfitId === 'piggy_hood' ? '#FF5E89' : '#FF7E9D';
    const snoutW = outfitId === 'piggy_hood' ? 5.8 : 5.0;
    const snoutH = outfitId === 'piggy_hood' ? 3.8 : 3.3;
    ctx.fillStyle = snoutFill;
    ctx.beginPath();
    ctx.ellipse(0, -21.8, snoutW, snoutH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 小豬鼻孔點點
    ctx.fillStyle = '#732138';
    ctx.beginPath();
    ctx.ellipse(-1.8, -21.8, 0.9, 1.3, 0, 0, Math.PI * 2);
    ctx.ellipse(1.8, -21.8, 0.9, 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // 7. 萌系五官（亮晶晶黑豆豆大眼 + 白高光 + 粉紅腮紅 + 微笑小嘴）
  const eyeOffset = facing * 2.1;
  const eyeY = -10.0;

  // 粉紅色橢圓腮紅
  ctx.fillStyle = 'rgba(255, 126, 158, 0.62)';
  ctx.beginPath();
  ctx.ellipse(-6.8 + eyeOffset * 0.85, -7.2, 2.7, 1.55, 0, 0, Math.PI * 2);
  ctx.ellipse(6.8 + eyeOffset * 0.85, -7.2, 2.7, 1.55, 0, 0, Math.PI * 2);
  ctx.fill();

  // 大大亮晶晶黑豆豆眼
  ctx.fillStyle = '#2F1E1A';
  ctx.beginPath();
  ctx.ellipse(-4.1 + eyeOffset, eyeY, 2.05, 2.45, 0, 0, Math.PI * 2);
  ctx.ellipse(4.1 + eyeOffset, eyeY, 2.05, 2.45, 0, 0, Math.PI * 2);
  ctx.fill();

  // 白色高光亮點
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-4.7 + eyeOffset, eyeY - 0.85, 0.82, 0, Math.PI * 2);
  ctx.arc(3.5 + eyeOffset, eyeY - 0.85, 0.82, 0, Math.PI * 2);
  ctx.fill();

  // 可愛微笑小嘴巴
  ctx.strokeStyle = '#6A3E35';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(eyeOffset * 0.9, -6.9, 2.1, 0.2, Math.PI - 0.2);
  ctx.stroke();

  ctx.restore();
}

function renderPiggyPortrait(canvas, speciesId, size = 48, isShiny = false, accessory = null, extraOpts = {}) {
  if (!canvas) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = size * dpr;
  canvas.height = size * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);
  drawPiggy(ctx, speciesId, size / 2, size * 0.65, size / 70, {
    time: 0.4, isShiny, accessory, ...extraOpts
  });
}



/* Canvas 參考與視角設定 */

const mapCanvas = document.getElementById('map-canvas');
const mapCtx = mapCanvas.getContext('2d');
const camera = { x: 0, y: 0, width: 390, height: 800 };

const battleCanvas = document.getElementById('battle-canvas');
const battleCtx = battleCanvas.getContext('2d');

/* -------------------------------------------------------------------------
   9.1 全螢幕「豬豬牧場（編成 ＋ 5×5 挖寶探險）」介面
   ------------------------------------------------------------------------- */
const ranchCanvas = document.getElementById('ranch-canvas');
const ranchCtx = ranchCanvas.getContext('2d');

/* -------------------------------------------------------------------------
   9.6 iPhone 專屬「特寫撫摸與親密度系統」(v3.0)
   ------------------------------------------------------------------------- */
const pettingCanvas = document.getElementById('petting-canvas');
const pettingCtx = pettingCanvas ? pettingCanvas.getContext('2d') : null;

const raceCanvas = document.getElementById('race-canvas');
const raceCtx = raceCanvas ? raceCanvas.getContext('2d') : null;


/* -------------------------------------------------------------------------
   9.12B 「雙打 2v2 聯手合體技競技場」系統 (v4.5)
   ------------------------------------------------------------------------- */
const arenaCanvas = document.getElementById('arena-canvas');
const arenaCtx = arenaCanvas ? arenaCanvas.getContext('2d') : null;


/* =========================================================================
   10. 標題開始畫面繪製、二週目困難模式切換、Retina Canvas 適配與遊戲主迴圈
   ========================================================================= */
const titleCanvas = document.getElementById('title-canvas');
const titleCtx = titleCanvas.getContext('2d');

/* -------------------------------------------------------------------------
   9.12 v5.0.1「湖底奇幻寶物圖鑑」（純收藏＆飾品材料 ＋ #051 深海珍珠鯨豬）
   ------------------------------------------------------------------------- */
const fishingCanvas = document.getElementById('fishing-canvas');
const fishingCtx = fishingCanvas ? fishingCanvas.getContext('2d') : null;

/* -------------------------------------------------------------------------
   9.13 v5.0.1「奇幻節奏甜點音遊」（15秒節拍烘焙 ＋ #052 蓬蓬舒芙蕾熊）
   ------------------------------------------------------------------------- */
const rhythmCanvas = document.getElementById('rhythm-canvas');
const rhythmCtx = rhythmCanvas ? rhythmCanvas.getContext('2d') : null;


/* -------------------------------------------------------------------------
   9.18 v5.5.1 專屬傳說神獸 #053「鈺鈺兔」浪漫加入動畫與事件綁定
   ------------------------------------------------------------------------- */
const yuyubunJoinCanvas = document.getElementById('yuyubun-join-canvas');
const yuyubunJoinCtx = yuyubunJoinCanvas ? yuyubunJoinCanvas.getContext('2d') : null;
const yuyubunJoinPetals = Array.from({ length: 18 }, (_, i) => ({
  x: Math.random(),
  y: Math.random(),
  vx: -0.08 - Math.random() * 0.08,
  vy: 0.14 + Math.random() * 0.14,
  rot: i * 0.7,
  size: 3.5 + (i % 3) * 1.4
}));

/* -------------------------------------------------------------------------
   9.19 v5.13 圖鑑「💬 動物生態小劇場」迷你木偶戲台畫布
   ------------------------------------------------------------------------- */
const theaterCanvas = document.getElementById('theater-canvas');
const theaterCtx = theaterCanvas ? theaterCanvas.getContext('2d') : null;



/* 7.1 探索地圖與光影粒子繪製 */

function drawFloatingAlertBubble(ctx, bx, by, time, bg = '#FF595E', ink = '#FFFDF8') {
  const bob = Math.sin(time * 5.2) * 3.5;
  const y = by + bob;
  ctx.save();
  ctx.shadowColor = 'rgba(35, 22, 18, 0.24)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 1.5;
  ctx.fillStyle = bg;
  ctx.strokeStyle = '#FFFDF8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(bx, y, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // 小尾巴三角
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.moveTo(bx - 3.5, y + 8);
  ctx.lineTo(bx + 3.5, y + 8);
  ctx.lineTo(bx, y + 12.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = '#3B2E2A';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(bx, y, 9.8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.font = '900 12px "Zen Maru Gothic", "PingFang TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', bx, y + 0.5);
  ctx.restore();
}

let nightFilterBlend = null; // 0.0 (白天) ~ 1.0 (夜晚) 平滑插值進度
let battleNightBlend = null;

function updateDayNightBlend(currentVal, isNight, dt, speed = 2.6) {
  const target = isNight ? 1 : 0;
  if (currentVal === null || typeof currentVal !== 'number' || Number.isNaN(currentVal)) return target;
  if (Math.abs(target - currentVal) <= 0.002) return target;
  const step = Math.min(1, Math.max(0.012, dt || 0.016) * speed);
  const next = currentVal + (target - currentVal) * step;
  return Math.abs(target - next) <= 0.003 ? target : next;
}

function easeSmoothDayNight(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

function drawOverworldScene(dt, time) {
  const activeWilds = getActiveWildPiggies();
  // 相機平滑跟隨
  const mapW = MAP_COLS * TILE_SIZE;
  const mapH = MAP_ROWS * TILE_SIZE;
  const targetCamX = Math.max(0, Math.min(mapW - camera.width, player.x - camera.width / 2));
  const targetCamY = Math.max(0, Math.min(mapH - camera.height, player.y - camera.height / 2));
  camera.x += (targetCamX - camera.x) * Math.min(1, dt * 8);
  camera.y += (targetCamY - camera.y) * Math.min(1, dt * 8);

  const ctx = mapCtx;
  const grid = getActiveMap();
  const nightNow = isNightMode();
  nightFilterBlend = updateDayNightBlend(nightFilterBlend, nightNow, dt, 2.6);
  const nightMix = easeSmoothDayNight(nightFilterBlend);
  const dayMix = 1 - nightMix;
  ctx.clearRect(0, 0, camera.width, camera.height);
  ctx.save();
  ctx.translate(-Math.round(camera.x), -Math.round(camera.y));

  ctx.fillStyle = state.currentMap === 'lava_spa'
    ? '#F3B47C'
    : state.currentMap === 'acorn_woods'
    ? '#75AF64'
    : state.currentMap === 'starlight_lake'
    ? '#1D375E'
    : state.currentMap === 'crystal_cavern'
    ? '#281F3D'
    : state.currentMap === 'aurora_snowfield'
    ? '#E6F4FC'
    : state.currentMap === 'champion_hall'
    ? '#EDE2C8'
    : '#99CE89';
  ctx.fillRect(0, 0, mapW, mapH);

  // 繪製地圖瓦片
  for (let ty = 0; ty < MAP_ROWS; ty++) {
    for (let tx = 0; tx < MAP_COLS; tx++) {
      const tile = grid[ty][tx];
      const px = tx * TILE_SIZE;
      const py = ty * TILE_SIZE;

      const tileHash = (tx * 73 + ty * 137) & 31;

      if (tile === 0 || tile === 5) {
        if ((tx + ty) % 2 === 0) {
          ctx.fillStyle = '#92C981';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        }
        if (tile === 0) {
          if (tileHash === 4 || tileHash === 19) {
            // 小石子點綴
            ctx.fillStyle = 'rgba(222, 212, 192, 0.85)';
            ctx.beginPath();
            ctx.ellipse(px + 12, py + 28, 2.8, 1.8, 0.2, 0, Math.PI * 2);
            ctx.ellipse(px + 18, py + 31, 2.0, 1.4, -0.3, 0, Math.PI * 2);
            ctx.fill();
          } else if (tileHash === 8 || tileHash === 25) {
            // 小花叢點綴
            ctx.fillStyle = '#FFF7C8';
            ctx.beginPath();
            ctx.arc(px + 30, py + 14, 2.5, 0, Math.PI * 2);
            ctx.arc(px + 13, py + 31, 2.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#FFACC4';
            ctx.beginPath();
            ctx.arc(px + 25, py + 17, 2.1, 0, Math.PI * 2);
            ctx.fill();
          } else if (tileHash === 11 || tileHash === 29) {
            // 迷你小草叢
            ctx.strokeStyle = '#6AA55C';
            ctx.lineWidth = 1.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(px + 28, py + 33); ctx.lineTo(px + 25, py + 27);
            ctx.moveTo(px + 28, py + 33); ctx.lineTo(px + 31, py + 28);
            ctx.stroke();
          }
        }
        if (tile === 5) {
          ctx.fillStyle = '#FFF5B8';
          ctx.beginPath();
          ctx.arc(px + 14, py + 15, 3.2, 0, Math.PI * 2);
          ctx.arc(px + 30, py + 28, 3.0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FF9EBB';
          ctx.beginPath();
          ctx.arc(px + 28, py + 13, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 1) {
        if (state.currentMap === 'starlight_lake') {
          ctx.fillStyle = '#9C6D46';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#855834';
          ctx.fillRect(px + 2, py + 10, TILE_SIZE - 4, 3);
          ctx.fillRect(px + 2, py + 26, TILE_SIZE - 4, 3);
          ctx.fillStyle = '#B88459';
          ctx.fillRect(px + 4, py + 3, 6, 4);
          ctx.fillRect(px + 34, py + 3, 6, 4);
        } else if (state.currentMap === 'crystal_cavern') {
          ctx.fillStyle = '#564A70';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#44385C';
          ctx.strokeStyle = 'rgba(190, 165, 240, 0.2)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(px + 4, py + 5, 16, 14, 5);
          ctx.roundRect(px + 23, py + 22, 16, 15, 5);
          ctx.fill(); ctx.stroke();
        } else if (state.currentMap === 'aurora_snowfield') {
          ctx.fillStyle = '#E5F3FB';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#C3DFF0';
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(px + 4, py + 5, 16, 14, 5);
          ctx.roundRect(px + 23, py + 22, 16, 15, 5);
          ctx.fill(); ctx.stroke();
        } else if (state.currentMap === 'champion_hall') {
          ctx.fillStyle = '#D94436';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#FFD166';
          ctx.fillRect(px + 2, py, 3, TILE_SIZE);
          ctx.fillRect(px + TILE_SIZE - 5, py, 3, TILE_SIZE);
        } else {
          // 加強石板路與草地邊緣明暗對比
          ctx.fillStyle = state.currentMap === 'lava_spa'
            ? '#F0DAC0'
            : state.currentMap === 'acorn_woods'
            ? '#E5D3B3'
            : '#F5ECDA';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = 'rgba(130, 102, 68, 0.12)';
          ctx.fillRect(px, py + TILE_SIZE - 2, TILE_SIZE, 2);
          ctx.fillStyle = state.currentMap === 'lava_spa'
            ? '#D8BA9B'
            : state.currentMap === 'acorn_woods'
            ? '#C9B18A'
            : '#E1D1B5';
          ctx.strokeStyle = 'rgba(150, 122, 86, 0.28)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(px + 4, py + 5, 16, 14, 5);
          ctx.roundRect(px + 23, py + 22, 16, 15, 5);
          ctx.fill(); ctx.stroke();
          ctx.fillStyle = 'rgba(255, 253, 246, 0.55)';
          ctx.beginPath();
          ctx.roundRect(px + 6, py + 7, 10, 4, 2);
          ctx.roundRect(px + 25, py + 24, 10, 4, 2);
          ctx.fill();
        }
      } else if (tile === 2) {
        ctx.fillStyle = '#7ED0E6';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = 'rgba(255,255,255,0.58)';
        ctx.lineWidth = 2;
        const waveX = Math.sin(time * 2 + ty) * 3;
        ctx.beginPath();
        ctx.moveTo(px + 8 + waveX, py + 16);
        ctx.quadraticCurveTo(px + 18 + waveX, py + 13, px + 26 + waveX, py + 16);
        ctx.stroke();
        if ((tx + ty) % 2 === 0) {
          const rip = (time * 0.55 + (tx * 0.37 + ty * 0.61)) % 1;
          ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - rip) * 0.48})`;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(px + 24, py + 29, 3 + rip * 9, 1.5 + rip * 4.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (tile === 3) {
        const isSakuraTree = state.currentMap === 'village' && typeof SAKURA_TREE_POS !== 'undefined' && tx === SAKURA_TREE_POS.tx && ty === SAKURA_TREE_POS.ty;
        const swayX = Math.sin(time * 1.85 + tx * 0.9 + ty * 0.6) * 1.6;
        ctx.fillStyle = '#89BF79';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(42, 68, 38, 0.22)';
        ctx.beginPath();
        ctx.ellipse(px + 22, py + 37, 15, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isSakuraTree ? '#7B4F3B' : '#8B624C';
        ctx.fillRect(px + 18, py + 24, 8, 12);
        ctx.save();
        ctx.translate(swayX, 0);
        if (isSakuraTree) {
          ctx.fillStyle = '#FF8BB5';
          ctx.beginPath();
          ctx.arc(px + 22, py + 17, 16.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFC2D9';
          ctx.beginPath();
          ctx.arc(px + 18, py + 13, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#FFE9F2';
          ctx.beginPath();
          ctx.arc(px + 26, py + 14, 6.5, 0, Math.PI * 2);
          ctx.fill();
          // 飄落花瓣點綴
          const pOff = (time * 18) % 24;
          ctx.fillStyle = 'rgba(255, 165, 200, 0.9)';
          ctx.beginPath();
          ctx.ellipse(px + 10 + Math.sin(time * 3) * 4, py + 20 + pOff * 0.7, 2.5, 1.5, time, 0, Math.PI * 2);
          ctx.ellipse(px + 33 + Math.cos(time * 2.5) * 4, py + 14 + ((pOff + 11) % 24) * 0.7, 2.5, 1.5, -time, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#4E945B';
          ctx.beginPath();
          ctx.arc(px + 22, py + 18, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#63AD6D';
          ctx.beginPath();
          ctx.arc(px + 19, py + 15, 10, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (tile === 4) {
        ctx.fillStyle = '#F5ECDA';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#B8B0A4';
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 19, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7CE0F4';
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 14, 0, Math.PI * 2);
        ctx.fill();
        const r1 = (time * 0.65) % 1;
        const r2 = (time * 0.65 + 0.5) % 1;
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = `rgba(255,255,255,${(1 - r1) * 0.85})`;
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 4 + r1 * 9, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${(1 - r2) * 0.75})`;
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 4 + r2 * 9, 0, Math.PI * 2); ctx.stroke();
      } else if (tile === 6) {
        const swayX = Math.sin(time * 1.85 + tx * 0.9 + ty * 0.6) * 1.5;
        ctx.fillStyle = '#9ED682';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(42, 68, 38, 0.22)';
        ctx.beginPath();
        ctx.ellipse(px + 22, py + 37, 15, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8B624C';
        ctx.fillRect(px + 18, py + 24, 8, 12);
        ctx.save();
        ctx.translate(swayX, 0);
        ctx.fillStyle = '#489957';
        ctx.beginPath();
        ctx.arc(px + 22, py + 18, 15.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#65B96F';
        ctx.beginPath();
        ctx.arc(px + 19, py + 15, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#FF6B6B' : '#FFD166';
        ctx.beginPath();
        ctx.arc(px + 15, py + 17, 3.2, 0, Math.PI * 2);
        ctx.arc(px + 28, py + 14, 3.0, 0, Math.PI * 2);
        ctx.arc(px + 23, py + 24, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (tile === 7) {
        const swayX = Math.sin(time * 1.85 + tx * 0.9 + ty * 0.6) * 1.5;
        ctx.fillStyle = '#89BF79';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(42, 68, 38, 0.22)';
        ctx.beginPath();
        ctx.ellipse(px + 22, py + 37, 15, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#7E543E';
        ctx.fillRect(px + 17.5, py + 24, 9, 13);
        ctx.save();
        ctx.translate(swayX, 0);
        ctx.fillStyle = '#53A860';
        ctx.beginPath();
        ctx.arc(px + 22, py + 17.5, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#79CA72';
        ctx.beginPath();
        ctx.arc(px + 19, py + 14.5, 10.5, 0, Math.PI * 2);
        ctx.fill();
        const glowPulse = 0.65 + 0.35 * Math.sin(time * 4.5);
        ctx.fillStyle = '#FFD166';
        ctx.beginPath();
        ctx.arc(px + 14.5, py + 16, 3.4, 0, Math.PI * 2);
        ctx.arc(px + 28.5, py + 19, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FF8FA3';
        ctx.beginPath();
        ctx.arc(px + 22, py + 10.5, 3.0, 0, Math.PI * 2);
        ctx.fill();
        if (!state.secretOrchardUnlocked) {
          ctx.strokeStyle = `rgba(255, 232, 128, ${glowPulse * 0.85})`;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(px + 22, py + 18, 17 + glowPulse * 2.5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      } else if (tile === 8) {
        ctx.fillStyle = '#A6DA89';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#FFF3E0';
        ctx.beginPath();
        ctx.roundRect(px + 7, py + 10, 30, 26, 6);
        ctx.fill();
        ctx.fillStyle = '#F7B299';
        ctx.fillRect(px + 11, py + 14, 22, 18);
        ctx.fillStyle = '#C68B59';
        ctx.strokeStyle = '#4A352F';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(px + 12, py + 17, 20, 14, 5);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#E55343';
        ctx.beginPath();
        ctx.arc(px + 18, py + 16, 4.2, 0, Math.PI * 2);
        ctx.arc(px + 25, py + 17, 3.8, 0, Math.PI * 2);
        ctx.fill();
        if (player.orchardCooldown <= 0) {
          const spk = 0.5 + 0.5 * Math.sin(time * 5);
          ctx.fillStyle = `rgba(255, 238, 130, ${0.5 + spk * 0.5})`;
          ctx.beginPath();
          ctx.arc(px + 11, py + 11, 2.6, 0, Math.PI * 2);
          ctx.arc(px + 33, py + 13, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 9) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#A6DA89' : '#9ED382';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if ((tx * 3 + ty) % 4 === 0) {
          ctx.fillStyle = 'rgba(255, 198, 214, 0.85)';
          ctx.beginPath();
          ctx.arc(px + 15, py + 18, 2.4, 0, Math.PI * 2);
          ctx.arc(px + 31, py + 29, 2.0, 0, Math.PI * 2);
          ctx.fill();
        } else if (tileHash % 5 === 0) {
          ctx.strokeStyle = '#6EB360';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(px + 22, py + 29); ctx.lineTo(px + 19, py + 23);
          ctx.moveTo(px + 22, py + 29); ctx.lineTo(px + 25, py + 24);
          ctx.stroke();
        }
      } else if (tile === 10) {
        const treeKey = `${tx},${ty}`;
        const ready = (miracleTreeCooldowns[treeKey] || 0) <= 0;
        const swayX = Math.sin(time * 1.85 + tx * 0.9 + ty * 0.6) * 1.5;
        ctx.fillStyle = '#A6DA89';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if (ready) {
          const aura = 0.35 + 0.25 * Math.sin(time * 4 + tx);
          ctx.fillStyle = `rgba(255, 224, 102, ${aura})`;
          ctx.beginPath();
          ctx.arc(px + 22, py + 19, 21, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = 'rgba(42, 68, 38, 0.22)';
        ctx.beginPath();
        ctx.ellipse(px + 22, py + 37, 15, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8B5A2B';
        ctx.fillRect(px + 17.5, py + 24, 9, 13);
        ctx.save();
        ctx.translate(swayX, 0);
        ctx.fillStyle = ready ? '#58B368' : '#4E945B';
        ctx.beginPath();
        ctx.arc(px + 22, py + 17.5, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ready ? '#84D975' : '#65B26E';
        ctx.beginPath();
        ctx.arc(px + 19, py + 14.5, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ready ? '#FFE066' : '#C9B37E';
        ctx.strokeStyle = '#6B4E1B';
        ctx.lineWidth = 1.4;
        [
          { fx: px + 14.5, fy: py + 16 },
          { fx: px + 28,   fy: py + 14.5 },
          { fx: px + 22,   fy: py + 23.5 }
        ].forEach(f => {
          ctx.beginPath();
          ctx.arc(f.fx, f.fy, 3.6, 0, Math.PI * 2);
          ctx.fill();
          if (ready) ctx.stroke();
        });
        ctx.restore();
      } else if (tile === 11 || tile === 12) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#A4DB87' : '#9BD27F';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if (tile === 12) {
          ctx.fillStyle = '#EFE4CF';
          ctx.beginPath();
          ctx.roundRect(px + 6, py + 8, TILE_SIZE - 8, TILE_SIZE - 14, 8);
          ctx.fill();
        }
      } else if (tile === 13 || tile === 14) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#92C981' : '#99CE89';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if (tile === 14) {
          ctx.fillStyle = '#EFE4CF';
          ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
          ctx.fillStyle = '#D95F43';
          ctx.beginPath();
          ctx.roundRect(px + 6, py + 6, TILE_SIZE - 12, 18, 5);
          ctx.fill();
        }
      } else if (tile === 15 || tile === 19) {
        ctx.fillStyle = tile === 15 ? '#EFE4CF' : '#EAD3B8';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        const pulse = 0.55 + 0.45 * Math.sin(time * 4.2);
        ctx.fillStyle = tile === 15 ? `rgba(255, 122, 69, ${0.28 + pulse * 0.2})` : `rgba(110, 210, 145, ${0.28 + pulse * 0.2})`;
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(tile === 15 ? '♨️' : '🏡', px + 22, py + 28);
      } else if (tile === 16) {
        ctx.fillStyle = '#E89B63';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(74, 42, 28, 0.24)';
        ctx.beginPath();
        ctx.ellipse(px + 22, py + 36, 17, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#8C523E';
        ctx.strokeStyle = '#4A2C22';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(px + 5, py + 7, 34, 30, 11);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#A86750';
        ctx.beginPath();
        ctx.ellipse(px + 18, py + 16, 10, 6, -0.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile === 17 || tile === 20) {
        ctx.fillStyle = '#B89B82';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = tile === 20 ? '#5BD4EB' : '#7CDCF2';
        ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        const st = (time * 0.7 + (tx + ty) * 0.25) % 1;
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.75 - st * 0.65})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 14, py + 26 - st * 14);
        ctx.quadraticCurveTo(px + 18, py + 20 - st * 14, px + 14, py + 15 - st * 14);
        ctx.moveTo(px + 28, py + 29 - st * 12);
        ctx.quadraticCurveTo(px + 32, py + 23 - st * 12, px + 28, py + 18 - st * 12);
        ctx.stroke();
        if (tile === 20) {
          const p = 0.5 + 0.5 * Math.sin(time * 4.5);
          ctx.strokeStyle = `rgba(255, 250, 210, ${0.5 + p * 0.45})`;
          ctx.beginPath();
          ctx.arc(px + 22, py + 22, 8 + p * 6, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (tile === 18) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#F3B47C' : '#ECA86E';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if ((tx * 5 + ty * 3) % 4 === 0) {
          ctx.fillStyle = '#D9854C';
          ctx.beginPath();
          ctx.arc(px + 14, py + 16, 2.5, 0, Math.PI * 2);
          ctx.arc(px + 30, py + 29, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 21) {
        ctx.fillStyle = '#F3B47C';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      } else if (tile === 22 || tile === 28) {
        ctx.fillStyle = tile === 22 ? '#EFE4CF' : '#DECAA8';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        const pulse = 0.55 + 0.45 * Math.sin(time * 4.2);
        ctx.fillStyle = tile === 22 ? `rgba(82, 175, 102, ${0.28 + pulse * 0.22})` : `rgba(110, 210, 145, ${0.28 + pulse * 0.2})`;
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(tile === 22 ? '🌲' : '🏡', px + 22, py + 28);
      } else if (tile === 24) {
        const swayX = Math.sin(time * 1.7 + tx * 0.9 + ty * 0.6) * 1.6;
        ctx.fillStyle = '#609B54';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(35, 55, 32, 0.25)';
        ctx.beginPath();
        ctx.ellipse(px + 22, py + 38, 16, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6F4933';
        ctx.fillRect(px + 16, py + 22, 12, 15);
        ctx.save();
        ctx.translate(swayX, 0);
        ctx.fillStyle = '#337544';
        ctx.beginPath();
        ctx.arc(px + 22, py + 17, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#4A9356';
        ctx.beginPath();
        ctx.arc(px + 18, py + 14, 11.5, 0, Math.PI * 2);
        ctx.fill();
        if ((tx + ty) % 3 === 0) {
          ctx.fillStyle = '#E6A85C';
          ctx.beginPath();
          ctx.arc(px + 27, py + 19, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else if (tile === 25) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#7EB96B' : '#74B062';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if ((tx * 3 + ty) % 2 === 0) {
          ctx.fillStyle = '#DC954E';
          ctx.beginPath();
          ctx.ellipse(px + 14, py + 16, 4.2, 2.4, 0.4, 0, Math.PI * 2);
          ctx.ellipse(px + 30, py + 28, 3.8, 2.2, -0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        if ((tx + ty * 2) % 3 === 0) {
          ctx.fillStyle = '#C96D3B';
          ctx.beginPath();
          ctx.ellipse(px + 26, py + 13, 3.5, 2.0, 0.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 26) {
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#98CE7E' : '#8FC575';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(255, 245, 185, 0.32)';
        ctx.beginPath();
        ctx.ellipse(px + 22, py + 22, 13, 9, -0.3, 0, Math.PI * 2);
        ctx.fill();
        if ((tx * 5 + ty) % 3 === 0) {
          ctx.fillStyle = '#FFF7C2';
          ctx.beginPath();
          ctx.arc(px + 13, py + 28, 2.3, 0, Math.PI * 2);
          ctx.arc(px + 31, py + 14, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 27) {
        ctx.fillStyle = '#E5D3B3';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#999282';
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 19.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#6CE2CE';
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 14.5, 0, Math.PI * 2);
        ctx.fill();
        const r1 = (time * 0.65) % 1;
        const r2 = (time * 0.65 + 0.5) % 1;
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - r1) * 0.85})`;
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 4 + r1 * 9, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - r2) * 0.7})`;
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 4 + r2 * 9, 0, Math.PI * 2); ctx.stroke();
      } else if (tile === 29 || tile === 35 || tile === 30 || tile === 40 || tile === 41 || tile === 46 || tile === 48 || tile === 49) {
        // v2.2 - v2.9 新增跨區傳送門瓦片
        const bgMap = {
          29: '#F5ECDA', 35: '#9C6D46', 30: '#F0DAC0', 40: '#564A70',
          41: '#9C6D46', 46: '#E5F3FB', 48: '#F5ECDA', 49: '#D94436'
        };
        ctx.fillStyle = bgMap[tile] || '#F5ECDA';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        const pulse = 0.55 + 0.45 * Math.sin(time * 4.2);
        const unlockedChamp = tile !== 48 || getEarnedBadgeCount() >= 7;
        const glowCol = tile === 29 || tile === 46 ? `rgba(114, 239, 221, ${0.30 + pulse * 0.22})`
          : tile === 30 ? `rgba(176, 120, 255, ${0.32 + pulse * 0.24})`
          : tile === 40 ? `rgba(255, 130, 80, ${0.30 + pulse * 0.22})`
          : tile === 41 ? `rgba(130, 230, 255, ${0.32 + pulse * 0.24})`
          : tile === 48 ? (unlockedChamp ? `rgba(255, 215, 90, ${0.42 + pulse * 0.30})` : 'rgba(140, 140, 150, 0.25)')
          : `rgba(110, 210, 145, ${0.28 + pulse * 0.2})`;
        ctx.fillStyle = glowCol;
        ctx.beginPath();
        ctx.arc(px + 22, py + 22, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        const iconMap = {
          29: '🌙', 35: '🏡', 30: '💎', 40: '♨️',
          41: '❄️', 46: '🌙', 48: unlockedChamp ? '👑' : '🔒', 49: '🏡'
        };
        ctx.fillText(iconMap[tile] || '✨', px + 22, py + 28);
      } else if (tile === 31) {
        // 第五章「星光靜謐湖畔」深邃湖水
        ctx.fillStyle = '#1E3A6E';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        const tw = 0.35 + 0.5 * Math.sin(time * 2.5 + tx * 1.7 + ty * 1.1);
        ctx.fillStyle = `rgba(255, 246, 175, ${Math.max(0.1, tw)})`;
        ctx.beginPath();
        ctx.arc(px + ((tx * 13) % 28) + 8, py + ((ty * 17) % 28) + 8, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(135, 210, 245, 0.28)';
        ctx.lineWidth = 1.6;
        const wOff = Math.sin(time * 2 + ty) * 2.5;
        ctx.beginPath();
        ctx.moveTo(px + 10 + wOff, py + 24);
        ctx.quadraticCurveTo(px + 22 + wOff, py + 21, px + 34 + wOff, py + 24);
        ctx.stroke();
        if ((tx + ty) % 3 === 0) {
          const rip = (time * 0.48 + (tx * 0.41 + ty * 0.57)) % 1;
          ctx.strokeStyle = `rgba(170, 238, 255, ${(1 - rip) * 0.38})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(px + 22, py + 22, 3 + rip * 10, 1.6 + rip * 5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (tile === 32) {
        // 湖畔蘆葦草叢（可遇敵）
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#2B616E' : '#265764';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = '#5BB5A2';
        ctx.lineWidth = 2;
        const sway = Math.sin(time * 2.8 + tx) * 2;
        ctx.beginPath();
        ctx.moveTo(px + 14, py + 34); ctx.lineTo(px + 14 + sway, py + 15);
        ctx.moveTo(px + 26, py + 36); ctx.lineTo(px + 26 + sway, py + 18);
        ctx.stroke();
        ctx.fillStyle = '#9CF6E6';
        ctx.beginPath();
        ctx.arc(px + 14 + sway, py + 14, 2.2, 0, Math.PI * 2);
        ctx.arc(px + 26 + sway, py + 17, 2.0, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile === 33) {
        // 月夜花草地（可遇敵）
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#2E5673' : '#284C66';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#72EFDD' : '#FFE066';
        ctx.beginPath();
        ctx.arc(px + 14, py + 16, 2.6, 0, Math.PI * 2);
        ctx.arc(px + 30, py + 28, 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile === 34) {
        // 星光許願治癒泉
        ctx.fillStyle = '#9C6D46';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#6D8AA8';
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 19.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#72EFDD';
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 14.5, 0, Math.PI * 2); ctx.fill();
        const r1 = (time * 0.65) % 1;
        const r2 = (time * 0.65 + 0.5) % 1;
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - r1) * 0.85})`;
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 4 + r1 * 9, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - r2) * 0.7})`;
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 4 + r2 * 9, 0, Math.PI * 2); ctx.stroke();
      } else if (tile === 36) {
        // 第六章「水晶地底洞窟」幽暗結晶岩壁
        ctx.fillStyle = '#281F3D';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#3B2D59';
        ctx.strokeStyle = '#1B132B';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(px + 4, py + 6, 36, 32, 9); ctx.fill(); ctx.stroke();
        if ((tx + ty) % 2 === 0) {
          ctx.fillStyle = '#C77DFF';
          ctx.beginPath();
          ctx.moveTo(px + 16, py + 24);
          ctx.lineTo(px + 22, py + 8);
          ctx.lineTo(px + 28, py + 24);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#E0AAFF';
          ctx.beginPath(); ctx.arc(px + 22, py + 15, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      } else if (tile === 37) {
        // 紫晶碎石地（可遇敵）
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#3B2E58' : '#34284E';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if ((tx * 3 + ty) % 3 === 0) {
          ctx.fillStyle = '#6A529C';
          ctx.beginPath();
          ctx.arc(px + 14, py + 18, 2.4, 0, Math.PI * 2);
          ctx.arc(px + 30, py + 28, 2.0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 38) {
        // 地底螢光苔蘚區（可遇敵）
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#2E4D59' : '#284450';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        const glow = 0.5 + 0.4 * Math.sin(time * 3 + tx + ty);
        ctx.fillStyle = `rgba(108, 242, 213, ${glow})`;
        ctx.beginPath();
        ctx.arc(px + 15, py + 15, 2.6, 0, Math.PI * 2);
        ctx.arc(px + 29, py + 28, 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (tile === 39) {
        // 地底靈泉回復點
        ctx.fillStyle = '#564A70';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#7C65AD';
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 19.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5CE1E6';
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 14.5, 0, Math.PI * 2); ctx.fill();
        const r1 = (time * 0.68) % 1;
        const r2 = (time * 0.68 + 0.5) % 1;
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - r1) * 0.85})`;
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 4 + r1 * 9, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - r2) * 0.7})`;
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 4 + r2 * 9, 0, Math.PI * 2); ctx.stroke();
      } else if (tile === 42) {
        // 第七章「極光冰晶雪原」冰晶樹／雪松壁
        const swayX = Math.sin(time * 1.65 + tx * 0.9 + ty * 0.6) * 1.4;
        ctx.fillStyle = '#CBE7F5';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(70, 115, 150, 0.2)';
        ctx.beginPath(); ctx.ellipse(px + 22, py + 38, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6D5244';
        ctx.fillRect(px + 19, py + 28, 6, 9);
        ctx.save();
        ctx.translate(swayX, 0);
        ctx.fillStyle = (tx + ty) % 3 === 0 ? '#6FD5ED' : '#4C8FA6';
        ctx.beginPath();
        ctx.moveTo(px + 22, py + 4); ctx.lineTo(px + 37, py + 29); ctx.lineTo(px + 7, py + 29);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.moveTo(px + 22, py + 4); ctx.lineTo(px + 29, py + 15); ctx.lineTo(px + 15, py + 15);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (tile === 43) {
        // 純白深雪叢（可遇敵）
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#EFF8FF' : '#E3F2FD';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if ((tx * 3 + ty) % 4 === 0) {
          ctx.fillStyle = '#B8DFF5';
          ctx.beginPath();
          ctx.ellipse(px + 16, py + 22, 5, 2.5, 0, 0, Math.PI * 2);
          ctx.ellipse(px + 28, py + 14, 4, 2, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 44) {
        // 極光晶雪地（可遇敵）
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#DCEFFA' : '#D2E8F7';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        if ((tx + ty * 2) % 3 === 0) {
          ctx.fillStyle = '#72EFDD';
          ctx.beginPath();
          ctx.arc(px + 14, py + 17, 2.3, 0, Math.PI * 2);
          ctx.arc(px + 30, py + 29, 2.1, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (tile === 45) {
        // 極光冰晶治癒湧泉
        ctx.fillStyle = '#E5F3FB';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = '#89C8E0';
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 19.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#72EFDD';
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 14.5, 0, Math.PI * 2); ctx.fill();
        const r1 = (time * 0.68) % 1;
        const r2 = (time * 0.68 + 0.5) % 1;
        ctx.lineWidth = 1.8;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - r1) * 0.85})`;
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 4 + r1 * 9, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - r2) * 0.7})`;
        ctx.beginPath(); ctx.arc(px + 22, py + 22, 4 + r2 * 9, 0, Math.PI * 2); ctx.stroke();
      } else if (tile === 47) {
        ctx.fillStyle = '#E6F4FC';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
      } else if (tile === 50) {
        // 冠軍神殿大理石金磚地板
        ctx.fillStyle = (tx + ty) % 2 === 0 ? '#FAF3E3' : '#EFE2C6';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = 'rgba(218, 165, 32, 0.16)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      } else if (tile === 51) {
        // 冠軍神殿黃金石柱
        ctx.fillStyle = '#EAE0CC';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(80, 55, 20, 0.2)';
        ctx.beginPath(); ctx.ellipse(px + 22, py + 38, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFF6DF';
        ctx.strokeStyle = '#9C7328';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(px + 10, py + 6, 24, 30, 5); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFD166';
        ctx.fillRect(px + 8, py + 5, 28, 7);
        ctx.strokeRect(px + 8, py + 5, 28, 7);
        ctx.fillRect(px + 8, py + 30, 28, 7);
        ctx.strokeRect(px + 8, py + 30, 28, 7);
      } else if (tile === 52) {
        // v5.0.1 極光雪原「極光冰晶冰湖」(可湖畔尋寶)
        ctx.fillStyle = '#246696';
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = 'rgba(205, 245, 255, 0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        const wOff = Math.sin(time * 2.2 + tx + ty) * 2.4;
        ctx.strokeStyle = 'rgba(155, 240, 255, 0.45)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(px + 9 + wOff, py + 17);
        ctx.quadraticCurveTo(px + 22 + wOff, py + 14, px + 35 + wOff, py + 17);
        ctx.moveTo(px + 12 - wOff, py + 29);
        ctx.quadraticCurveTo(px + 22 - wOff, py + 26, px + 32 - wOff, py + 29);
        ctx.stroke();
        if ((tx + ty) % 2 === 0) {
          const rip = (time * 0.48 + (tx * 0.39 + ty * 0.53)) % 1;
          ctx.strokeStyle = `rgba(215, 252, 255, ${(1 - rip) * 0.42})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(px + 22, py + 22, 3 + rip * 9, 1.5 + rip * 4.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        const tw = 0.4 + 0.5 * Math.sin(time * 3 + tx * 2 + ty);
        ctx.fillStyle = `rgba(220, 255, 255, ${tw})`;
        ctx.beginPath();
        ctx.arc(px + 15 + (tx % 2) * 14, py + 22, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // 統一 3 色地圖標籤佇列（建築：藍／NPC與生物：橘／區域與湧泉：綠），自動裁切螢幕安全範圍與防重疊錯位
  const MAP_LABEL_THEMES = {
    building: { bg: 'rgba(227, 241, 255, 0.95)', stroke: '#2F6FB8', ink: '#163E70' },
    npc:      { bg: 'rgba(255, 239, 222, 0.95)', stroke: '#D96B27', ink: '#782F05' },
    region:   { bg: 'rgba(230, 249, 235, 0.95)', stroke: '#3B9459', ink: '#18542D' }
  };
  const pendingMapLabels = [];
  const queueMapLabel = (cx, cy, text, category = 'building', priority = 1) => {
    pendingMapLabels.push({ cx, cy, text, category, priority });
  };

  // 傳送點距離偵測（2.5 格內才浮現名稱標籤）與地面發光指示箭頭
  const WARP_PROXIMITY_PX = 2.5 * TILE_SIZE;
  const isNearPlayer = (wx, wy, dist = WARP_PROXIMITY_PX) =>
    Math.hypot(player.x - wx, player.y - wy) <= dist;

  const drawWarpGroundArrow = (wx, wy, dir = 'down', glowRgb = '114, 239, 221') => {
    const pulse = 0.5 + 0.5 * Math.sin(time * 4.2);
    const bob = Math.sin(time * 4.2) * 3.2;
    let dx = 0;
    let dy = 0;
    let angle = 0;
    if (dir === 'up') { dy = -bob; angle = -Math.PI / 2; }
    else if (dir === 'down') { dy = bob; angle = Math.PI / 2; }
    else if (dir === 'left') { dx = -bob; angle = Math.PI; }
    else { dx = bob; angle = 0; }

    ctx.save();
    ctx.translate(wx + dx, wy + dy);

    // 地面柔光暈圈
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 17);
    g.addColorStop(0, `rgba(${glowRgb}, ${(0.42 + pulse * 0.25).toFixed(3)})`);
    g.addColorStop(1, `rgba(${glowRgb}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();

    // 發光指向小箭頭
    ctx.rotate(angle);
    ctx.fillStyle = `rgba(255, 253, 240, ${(0.82 + pulse * 0.18).toFixed(3)})`;
    ctx.strokeStyle = `rgba(${glowRgb}, 0.95)`;
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(8.5, 0);
    ctx.lineTo(-4.5, -7);
    ctx.lineTo(-1.8, 0);
    ctx.lineTo(-4.5, 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const queueWarpIndicatorAndLabel = (exitPos, dir, labelText, glowRgb, labelDx = 0, labelDy = -24) => {
    const wx = (exitPos.tx + 0.5) * TILE_SIZE;
    const wy = (exitPos.ty + 0.5) * TILE_SIZE;
    drawWarpGroundArrow(wx, wy, dir, glowRgb);
    if (isNearPlayer(wx, wy)) {
      queueMapLabel(wx + labelDx, wy + labelDy, labelText, 'region', 4);
    }
  };

  const flushMapLabels = () => {
    const camLeft = Math.round(camera.x);
    const camTop = Math.round(camera.y);
    const vw = camera.width;
    const vh = camera.height;
    // 標籤高度與內距縮小 20%（高 16px、字級 9px、內距 6px）
    const h = 16;
    const padX = 6;
    const radius = 8;
    // 安全顯示區：距離頂部至少 110px、距離底部至少 95px，避開固定 UI 按鈕
    const safeTopBound = camTop + 110;
    const safeBottomBound = Math.max(safeTopBound, camTop + vh - 95 - h);

    ctx.save();
    ctx.font = '700 9px "Zen Maru Gothic", "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const items = [];
    for (const item of pendingMapLabels) {
      if (
        item.cx < camLeft - 64 || item.cx > camLeft + vw + 64 ||
        item.cy < camTop - 36 || item.cy > camTop + vh + 24
      ) {
        continue;
      }
      const tw = Math.ceil(ctx.measureText(item.text).width);
      const w = tw + padX * 2;
      const minCenterX = camLeft + w / 2 + 8;
      const maxCenterX = Math.max(minCenterX, camLeft + vw - w / 2 - 8);
      const clampedCx = Math.max(minCenterX, Math.min(maxCenterX, item.cx));
      const clampedY = Math.max(safeTopBound, Math.min(safeBottomBound, item.cy));
      items.push({ ...item, w, h, x: clampedCx, y: clampedY });
    }

    items.sort((a, b) => (b.priority - a.priority) || (a.y - b.y));

    const placed = [];
    const overlaps = (boxA, boxB) => !(
      boxA.right + 4 < boxB.left ||
      boxA.left - 4 > boxB.right ||
      boxA.bottom + 3 < boxB.top ||
      boxA.top - 3 > boxB.bottom
    );
    const offsets = [0, -19, 19, -38, 38, -57, 57];

    for (const item of items) {
      let chosenY = item.y;
      for (const off of offsets) {
        const candY = Math.max(safeTopBound, Math.min(safeBottomBound, item.y + off));
        const candBox = {
          left: item.x - item.w / 2,
          top: candY,
          right: item.x + item.w / 2,
          bottom: candY + item.h
        };
        if (!placed.some(p => overlaps(candBox, p))) {
          chosenY = candY;
          break;
        }
      }
      const finalBox = {
        left: item.x - item.w / 2,
        top: chosenY,
        right: item.x + item.w / 2,
        bottom: chosenY + item.h
      };
      placed.push(finalBox);

      const theme = MAP_LABEL_THEMES[item.category] || MAP_LABEL_THEMES.building;
      ctx.save();
      ctx.shadowColor = 'rgba(30, 22, 18, 0.16)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1.2;
      ctx.fillStyle = theme.bg;
      ctx.beginPath();
      ctx.roundRect(finalBox.left, finalBox.top, item.w, item.h, radius);
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = theme.stroke;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(finalBox.left, finalBox.top, item.w, item.h, radius);
      ctx.stroke();

      ctx.fillStyle = theme.ink;
      ctx.fillText(item.text, item.x, finalBox.top + item.h / 2 + 0.5);
    }
    ctx.restore();
  };

  if (state.currentMap === 'village') {
    // 1. 繪製新手村「木柵欄豬豬牧場」
    {
      const rx = RANCH_BOUNDS.minTx * TILE_SIZE;
      const ry = RANCH_BOUNDS.minTy * TILE_SIZE;
      const rw = (RANCH_BOUNDS.maxTx - RANCH_BOUNDS.minTx + 1) * TILE_SIZE;
      const rh = (RANCH_BOUNDS.maxTy - RANCH_BOUNDS.minTy + 1) * TILE_SIZE;

      const previewRanch = state.ranchPigs.slice(0, 4);
      const ranchSpots = [
        { x: rx + 96,  y: ry + 48 },
        { x: rx + 138, y: ry + 78 },
        { x: rx + 58,  y: ry + 96 },
        { x: rx + 118, y: ry + 105 }
      ];
      previewRanch.forEach((rp, i) => {
        const sp = ranchSpots[i];
        const wanderX = sp.x + Math.sin(time * 0.9 + i * 2) * 8;
        drawPiggy(ctx, rp.speciesId, wanderX, sp.y, 0.44, getPigRenderOpts(rp, {
          time, facing: Math.cos(time * 0.9 + i * 2) >= 0 ? 1 : -1,
          phase: i * 1.3, nightMode: nightNow
        }));
      });

      ctx.save();
      ctx.fillStyle = 'rgba(42, 34, 28, 0.16)';
      ctx.beginPath();
      ctx.ellipse(rx + 33, ry + 57, 25, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2.2;
      ctx.fillStyle = '#FFF3DF';
      ctx.beginPath(); ctx.roundRect(rx + 10, ry + 26, 46, 30, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#E56343';
      ctx.beginPath(); ctx.moveTo(rx + 5, ry + 28); ctx.lineTo(rx + 33, ry + 8); ctx.lineTo(rx + 61, ry + 28); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#8B5A2B';
      ctx.beginPath(); ctx.roundRect(rx + 27, ry + 38, 12, 18, 4); ctx.fill(); ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = '#5C3D28';
      ctx.lineWidth = 1.8;
      ctx.fillStyle = '#C68B59';
      ctx.fillRect(rx + 4, ry + 5, rw - 8, 5);
      ctx.strokeRect(rx + 4, ry + 5, rw - 8, 5);
      ctx.fillRect(rx + 4, ry + rh - 9, rw - TILE_SIZE - 4, 5);
      ctx.strokeRect(rx + 4, ry + rh - 9, rw - TILE_SIZE - 4, 5);
      ctx.fillRect(rx + 4, ry + 5, 5, rh - 10);
      ctx.strokeRect(rx + 4, ry + 5, 5, rh - 10);
      ctx.fillRect(rx + rw - 9, ry + 5, 5, rh - TILE_SIZE - 8);
      ctx.strokeRect(rx + rw - 9, ry + 5, 5, rh - TILE_SIZE - 8);

      for (let pxPost = rx + 4; pxPost <= rx + rw - 10; pxPost += 24) {
        ctx.fillStyle = '#A47148';
        ctx.fillRect(pxPost, ry + 1, 7, 13);
        ctx.strokeRect(pxPost, ry + 1, 7, 13);
        if (pxPost < rx + rw - TILE_SIZE) {
          ctx.fillRect(pxPost, ry + rh - 13, 7, 12);
          ctx.strokeRect(pxPost, ry + rh - 13, 7, 12);
        }
      }
      queueMapLabel((RANCH_GATE_POS.tx + 0.5) * TILE_SIZE, RANCH_GATE_POS.ty * TILE_SIZE - 14, '🏡 牧場', 'building', 3);
      ctx.restore();
    }

    // 2. 繪製新手村「技能道場小屋」(DOJO_BOUNDS)
    {
      const dx = DOJO_BOUNDS.minTx * TILE_SIZE;
      const dy = DOJO_BOUNDS.minTy * TILE_SIZE;
      const dw = (DOJO_BOUNDS.maxTx - DOJO_BOUNDS.minTx + 1) * TILE_SIZE;
      const dh = (DOJO_BOUNDS.maxTy - DOJO_BOUNDS.minTy + 1) * TILE_SIZE;

      ctx.save();
      ctx.fillStyle = 'rgba(42, 34, 28, 0.16)';
      ctx.beginPath(); ctx.ellipse(dx + dw * 0.5, dy + dh + 2, dw * 0.44, 7, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2.4;
      ctx.fillStyle = '#FFF6E5';
      ctx.beginPath(); ctx.roundRect(dx + 8, dy + 28, dw - 16, dh - 28, 8); ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#4D82D6';
      ctx.beginPath();
      ctx.moveTo(dx, dy + 34);
      ctx.lineTo(dx + dw * 0.5, dy + 4);
      ctx.lineTo(dx + dw, dy + 34);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      ctx.fillStyle = '#8B5A2B';
      ctx.beginPath(); ctx.roundRect(dx + dw * 0.5 - 12, dy + dh - 28, 24, 28, 4); ctx.fill(); ctx.stroke();
      if (!state.chapter4Badge) {
        drawFloatingAlertBubble(ctx, dx + dw * 0.5, dy - 2, time, '#FF595E');
      }
      queueMapLabel(dx + dw * 0.5, dy + dh + 2, '🥋 道場', 'building', 3);
      ctx.restore();
    }

    // 2.5 繪製玩家「自訂榮譽道館」(CUSTOM_GYM_BOUNDS，隨連勝數進化外觀)
    if (typeof CUSTOM_GYM_BOUNDS !== 'undefined') {
      const gx = CUSTOM_GYM_BOUNDS.minTx * TILE_SIZE;
      const gy = CUSTOM_GYM_BOUNDS.minTy * TILE_SIZE;
      const gw = (CUSTOM_GYM_BOUNDS.maxTx - CUSTOM_GYM_BOUNDS.minTx + 1) * TILE_SIZE;
      const gh = (CUSTOM_GYM_BOUNDS.maxTy - CUSTOM_GYM_BOUNDS.minTy + 1) * TILE_SIZE;
      const streak = state.customGym?.winStreak || 0;
      const tier = typeof getCustomGymTier === 'function'
        ? getCustomGymTier(streak)
        : { id: streak >= 5 ? 'crystal' : streak >= 2 ? 'painted' : 'cabin', icon: streak >= 5 ? '💎' : streak >= 2 ? '🌟' : '🪵', name: '榮譽道館' };

      ctx.save();
      ctx.fillStyle = 'rgba(42, 34, 28, 0.16)';
      ctx.beginPath(); ctx.ellipse(gx + gw * 0.5, gy + gh + 2, gw * 0.44, 7, 0, 0, Math.PI * 2); ctx.fill();
      if (tier.id === 'crystal') {
        // 💎 華麗水晶宮殿
        ctx.fillStyle = `rgba(140, 235, 255, ${0.22 + 0.1 * Math.sin(time * 4)})`;
        ctx.beginPath(); ctx.ellipse(gx + gw * 0.5, gy + gh * 0.56, gw * 0.58, gh * 0.52, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#3B6E9C';
        ctx.lineWidth = 2.4;
        ctx.fillStyle = '#E8FAFF';
        ctx.beginPath(); ctx.roundRect(gx + 8, gy + 26, gw - 16, gh - 26, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7CE0FF';
        ctx.beginPath();
        ctx.moveTo(gx + 4, gy + 30); ctx.lineTo(gx + gw * 0.5, gy + 2); ctx.lineTo(gx + gw - 4, gy + 30); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#E3B8FF';
        ctx.beginPath();
        ctx.moveTo(gx + gw * 0.5, gy + 2); ctx.lineTo(gx + gw * 0.5 + 14, gy + 26); ctx.lineTo(gx + gw * 0.5 - 14, gy + 26); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#6D4AFF';
        ctx.beginPath(); ctx.roundRect(gx + 10, gy + gh - 24, 22, 24, 4); ctx.fill(); ctx.stroke();
      } else if (tier.id === 'painted') {
        // 🌟 星光彩繪館
        ctx.strokeStyle = '#4A352F';
        ctx.lineWidth = 2.4;
        ctx.fillStyle = '#FFF5F8';
        ctx.beginPath(); ctx.roundRect(gx + 8, gy + 26, gw - 16, gh - 26, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FF7FA8';
        ctx.beginPath();
        ctx.moveTo(gx + 4, gy + 30); ctx.lineTo(gx + gw * 0.5, gy + 6); ctx.lineTo(gx + gw - 4, gy + 30); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFD166';
        ctx.beginPath(); ctx.arc(gx + gw * 0.5, gy + 19, 5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7E57C2';
        ctx.beginPath(); ctx.roundRect(gx + 10, gy + gh - 24, 22, 24, 4); ctx.fill(); ctx.stroke();
      } else {
        // 🪵 溫馨小木屋
        ctx.strokeStyle = '#4A352F';
        ctx.lineWidth = 2.4;
        ctx.fillStyle = '#F7DFC2';
        ctx.beginPath(); ctx.roundRect(gx + 8, gy + 28, gw - 16, gh - 28, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#B87246';
        ctx.beginPath();
        ctx.moveTo(gx + 4, gy + 32); ctx.lineTo(gx + gw * 0.5, gy + 8); ctx.lineTo(gx + gw - 4, gy + 32); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#7F5539';
        ctx.beginPath(); ctx.roundRect(gx + 10, gy + gh - 24, 22, 24, 4); ctx.fill(); ctx.stroke();
      }
      // 門口腳踏墊
      const doorX = (CUSTOM_GYM_DOOR_POS.tx + 0.5) * TILE_SIZE;
      const doorY = (CUSTOM_GYM_DOOR_POS.ty + 0.5) * TILE_SIZE;
      ctx.fillStyle = tier.id === 'crystal' ? '#9BE8FF' : tier.id === 'painted' ? '#FFB5D0' : '#E8B87D';
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(doorX - 12, doorY - 12, 24, 12, 3); ctx.fill(); ctx.stroke();

      if (streak === 0) {
        drawFloatingAlertBubble(ctx, gx + gw * 0.5, gy - 2, time, '#F59E0B');
      }
      queueMapLabel(
        gx + gw * 0.5,
        gy + gh + 3,
        `${tier.icon} 道館`,
        'building',
        3
      );
      ctx.restore();
    }

    // 3. 新手村路燈柱與村莊每日懸賞木製布告欄 (v3.0)
    const lampR = Math.round(255);
    const lampG = Math.round(244 - 16 * nightMix);
    const lampB = Math.round(194 - 72 * nightMix);
    VILLAGE_LAMPS.forEach(lamp => {
      ctx.save();
      ctx.fillStyle = '#4A352F';
      ctx.fillRect(lamp.x - 2, lamp.y - 16, 4, 18);
      ctx.fillStyle = `rgb(${lampR}, ${lampG}, ${lampB})`;
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(lamp.x, lamp.y - 19, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });

    if (typeof BOUNTY_BOARD_POS !== 'undefined') {
      const bx = (BOUNTY_BOARD_POS.tx + 0.5) * TILE_SIZE;
      const by = (BOUNTY_BOARD_POS.ty + 0.5) * TILE_SIZE;
      ctx.save();
      ctx.fillStyle = 'rgba(59, 46, 42, 0.2)';
      ctx.beginPath(); ctx.ellipse(bx, by + 16, 16, 5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2.2;
      ctx.fillStyle = '#8B5A2B';
      ctx.fillRect(bx - 12, by + 2, 5, 14);
      ctx.fillRect(bx + 7, by + 2, 5, 14);
      ctx.fillStyle = '#D99E64';
      ctx.beginPath(); ctx.roundRect(bx - 17, by - 19, 34, 24, 5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF7DF';
      ctx.fillRect(bx - 13, by - 14, 10, 12);
      ctx.fillStyle = '#FFE4D6';
      ctx.fillRect(bx + 2, by - 13, 11, 10);
      if (typeof hasClaimableBounty === 'function' && hasClaimableBounty()) {
        drawFloatingAlertBubble(ctx, bx + 16, by - 22, time, '#FF595E');
      }
      queueMapLabel(bx, by - 42, '📋 懸賞', 'building', 4);
      ctx.restore();
    }

    // 4. 新手村四方傳送點：平時顯示發光地面箭頭，靠近 2.5 格內浮現簡短名稱
    queueWarpIndicatorAndLabel(VILLAGE_SPA_EXIT, 'right', '♨️ 溫泉鄉', '255, 138, 76', -22, -24);
    queueWarpIndicatorAndLabel(VILLAGE_FOREST_EXIT, 'left', '🌲 森林', '92, 204, 122', 22, -24);
    queueWarpIndicatorAndLabel(VILLAGE_LAKE_EXIT, 'down', '🌙 湖畔', '114, 239, 221', 0, -28);
    queueWarpIndicatorAndLabel(
      VILLAGE_CHAMPION_EXIT,
      'up',
      getEarnedBadgeCount() >= 7 ? '👑 神殿' : '🔒 神殿',
      getEarnedBadgeCount() >= 7 ? '255, 215, 90' : '165, 175, 190',
      0,
      20
    );

    if (state.secretOrchardUnlocked) {
      queueMapLabel(16.5 * TILE_SIZE, 3.0 * TILE_SIZE, '🍎 果園', 'region', 2);
    }

    if (secretPassageFx) {
      secretPassageFx.timer -= dt;
      if (secretPassageFx.timer <= 0) {
        secretPassageFx = null;
      } else {
        const p = 1 - secretPassageFx.timer / secretPassageFx.maxTimer;
        const alpha = 1 - p;
        [8, 9].forEach(rowIdx => {
          const gx = 14.5 * TILE_SIZE;
          const gy = (rowIdx + 0.5) * TILE_SIZE;
          ctx.save();
          ctx.globalAlpha = alpha;
          ctx.strokeStyle = '#FFE27A';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.arc(gx, gy, 10 + p * 26, 0, Math.PI * 2); ctx.stroke();
          for (let k = 0; k < 5; k++) {
            const a = p * 4 + (k * Math.PI * 2) / 5;
            ctx.fillStyle = k % 2 === 0 ? '#79CA72' : '#FFE27A';
            ctx.beginPath(); ctx.arc(gx + Math.cos(a) * (10 + p * 22), gy + Math.sin(a) * (10 + p * 22), 3.5, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        });
      }
    }
  } else if (state.currentMap === 'lava_spa') {
    const bx = BATHHOUSE_BOUNDS.minTx * TILE_SIZE;
    const by = BATHHOUSE_BOUNDS.minTy * TILE_SIZE;
    const bw = (BATHHOUSE_BOUNDS.maxTx - BATHHOUSE_BOUNDS.minTx + 1) * TILE_SIZE;
    const bh = (BATHHOUSE_BOUNDS.maxTy - BATHHOUSE_BOUNDS.minTy + 1) * TILE_SIZE;
    ctx.save();
    ctx.fillStyle = 'rgba(65, 36, 22, 0.18)';
    ctx.beginPath(); ctx.ellipse(bx + bw * 0.5, by + bh + 2, bw * 0.45, 9, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#4A352F';
    ctx.lineWidth = 2.6;
    ctx.fillStyle = '#FFF3DF';
    ctx.beginPath(); ctx.roundRect(bx + 10, by + 38, bw - 20, bh - 38, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#C9422D';
    ctx.beginPath();
    ctx.moveTo(bx - 4, by + 44);
    ctx.lineTo(bx + bw * 0.5, by + 6);
    ctx.lineTo(bx + bw + 4, by + 44);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3B98C6';
    ctx.beginPath(); ctx.roundRect(bx + bw * 0.5 - 24, by + bh - 32, 48, 32, 4); ctx.fill(); ctx.stroke();
    queueMapLabel(bx + bw * 0.5, by - 4, '♨️ 湯屋', 'building', 3);
    ctx.restore();

    SPA_LAMPS.forEach(lamp => {
      ctx.save();
      ctx.fillStyle = '#4A352F';
      ctx.fillRect(lamp.x - 2, lamp.y - 16, 4, 18);
      ctx.fillStyle = '#FFB570';
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(lamp.x, lamp.y - 19, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });

    queueWarpIndicatorAndLabel(SPA_VILLAGE_EXIT, 'left', '🏡 新手村', '110, 210, 145', 22, -24);
    queueWarpIndicatorAndLabel(SPA_CAVERN_EXIT, 'down', '💎 洞窟', '176, 120, 255', 0, -28);
  } else if (state.currentMap === 'acorn_woods') {
    if (dayMix > 0.01) {
      ctx.save();
      FOREST_SUNBEAMS.forEach((sb, idx) => {
        const pulse = 0.85 + 0.15 * Math.sin(time * 1.4 + idx);
        const grad = ctx.createRadialGradient(sb.x, sb.y, 4, sb.x, sb.y, sb.r * pulse);
        grad.addColorStop(0, `rgba(255, 250, 200, ${(0.34 * dayMix).toFixed(3)})`);
        grad.addColorStop(0.6, `rgba(255, 245, 185, ${(0.14 * dayMix).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(255, 245, 185, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(sb.x, sb.y, sb.r * pulse, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    queueMapLabel((FOREST_HEAL_POS.tx + 0.5) * TILE_SIZE, FOREST_HEAL_POS.ty * TILE_SIZE - 18, '🌿 湧泉', 'region', 3);
    queueWarpIndicatorAndLabel(FOREST_VILLAGE_EXIT, 'right', '🏡 新手村', '110, 210, 145', -22, -24);
  } else if (state.currentMap === 'starlight_lake') {
    LAKE_LANTERNS.forEach(lamp => {
      ctx.save();
      ctx.fillStyle = '#5C3D28';
      ctx.fillRect(lamp.x - 2, lamp.y - 16, 4, 18);
      ctx.fillStyle = '#72EFDD';
      ctx.strokeStyle = '#2A334B';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(lamp.x, lamp.y - 19, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });
    queueMapLabel((LAKE_HEAL_POS.tx + 0.5) * TILE_SIZE, LAKE_HEAL_POS.ty * TILE_SIZE - 20, '🌙 許願泉', 'region', 3);
    queueWarpIndicatorAndLabel(LAKE_VILLAGE_EXIT, 'up', '🏡 新手村', '110, 210, 145', 0, 20);
    queueWarpIndicatorAndLabel(LAKE_SNOW_EXIT, 'up', '❄️ 雪原', '130, 230, 255', 0, 20);
  } else if (state.currentMap === 'crystal_cavern') {
    CAVERN_CRYSTAL_NODES.forEach((node, idx) => {
      const pulse = 0.75 + 0.25 * Math.sin(time * 2.5 + idx);
      ctx.save();
      ctx.fillStyle = node.color;
      ctx.strokeStyle = '#1C122E';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(node.x - 8, node.y + 6);
      ctx.lineTo(node.x, node.y - 12 * pulse);
      ctx.lineTo(node.x + 8, node.y + 6);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    });
    queueMapLabel((CAVERN_HEAL_POS.tx + 0.5) * TILE_SIZE, CAVERN_HEAL_POS.ty * TILE_SIZE - 20, '💎 靈泉', 'region', 3);
    queueWarpIndicatorAndLabel(CAVERN_SPA_EXIT, 'up', '♨️ 溫泉鄉', '255, 130, 80', 0, 20);
  } else if (state.currentMap === 'aurora_snowfield') {
    // 圓頂暖呼呼冰屋 (IGLOO_BOUNDS)
    {
      const ix = IGLOO_BOUNDS.minTx * TILE_SIZE;
      const iy = IGLOO_BOUNDS.minTy * TILE_SIZE;
      const iw = (IGLOO_BOUNDS.maxTx - IGLOO_BOUNDS.minTx + 1) * TILE_SIZE;
      const ih = (IGLOO_BOUNDS.maxTy - IGLOO_BOUNDS.minTy + 1) * TILE_SIZE;
      ctx.save();
      ctx.fillStyle = 'rgba(40, 80, 120, 0.16)';
      ctx.beginPath(); ctx.ellipse(ix + iw * 0.5, iy + ih - 6, iw * 0.44, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#F0FAFF';
      ctx.strokeStyle = '#4B7899';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(ix + iw * 0.5, iy + ih - 12, iw * 0.34, Math.PI, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // 冰屋磚線與暖黃小門
      ctx.strokeStyle = 'rgba(130, 190, 225, 0.7)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(ix + iw * 0.5, iy + ih - 12, iw * 0.25, Math.PI * 1.1, -Math.PI * 0.1);
      ctx.stroke();
      ctx.fillStyle = '#FFD08A';
      ctx.strokeStyle = '#4B7899';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(ix + iw * 0.5 - 18, iy + ih - 40, 36, 30, [18, 18, 4, 4]);
      ctx.fill(); ctx.stroke();
      queueMapLabel(ix + iw * 0.5, iy + 12, '❄️ 冰屋', 'building', 3);
      ctx.restore();
    }

    SNOW_LANTERNS.forEach(lamp => {
      ctx.save();
      ctx.fillStyle = '#4B7899';
      ctx.fillRect(lamp.x - 2, lamp.y - 16, 4, 18);
      ctx.fillStyle = '#FFE48A';
      ctx.strokeStyle = '#2B4059';
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(lamp.x, lamp.y - 19, 5.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    });

    queueMapLabel((SNOW_HEAL_POS.tx + 0.5) * TILE_SIZE, SNOW_HEAL_POS.ty * TILE_SIZE - 20, '❄️ 治癒泉', 'region', 3);
    queueWarpIndicatorAndLabel(SNOW_LAKE_EXIT, 'down', '🌙 湖畔', '114, 239, 221', 0, -28);
  } else if (state.currentMap === 'champion_hall') {
    const cx = (CHAMPION_THRONE_POS.tx + 0.5) * TILE_SIZE;
    const cy = (CHAMPION_THRONE_POS.ty + 0.5) * TILE_SIZE;
    ctx.save();
    ctx.fillStyle = 'rgba(75, 50, 15, 0.2)';
    ctx.beginPath(); ctx.ellipse(cx, cy - 10, 52, 10, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFE082';
    ctx.strokeStyle = '#9C7328';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.roundRect(cx - 48, cy - 58, 96, 44, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#D94436';
    ctx.beginPath(); ctx.roundRect(cx - 24, cy - 52, 48, 32, 6); ctx.fill(); ctx.stroke();
    queueMapLabel(cx, cy - 72, '👑 神殿', 'building', 3);
    ctx.restore();
    queueWarpIndicatorAndLabel(CHAMPION_VILLAGE_EXIT, 'down', '🏡 新手村', '110, 210, 145', 0, -28);
  }

  // 四大季節傳說神獸祭壇光環（集齊 7 枚徽章且尚未收服時顯示）
  const activeAltars = getEarnedBadgeCount() >= 7
    ? LEGENDARY_ALTARS.filter(a => a.map === state.currentMap && !state.caughtAltars.includes(a.key))
    : [];
  activeAltars.forEach(altar => {
    const ax = (altar.tx + 0.5) * TILE_SIZE;
    const ay = (altar.ty + 0.5) * TILE_SIZE;
    const pulse = 0.75 + 0.25 * Math.sin(time * 3.8);
    ctx.save();
    ctx.fillStyle = altar.color;
    ctx.globalAlpha = 0.26 * pulse;
    ctx.beginPath(); ctx.arc(ax, ay, 28 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#FFFDF5';
    ctx.strokeStyle = altar.color;
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.ellipse(ax, ay + 10, 18, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  });

  if (player.targetPin && player.path.length > 0) {
    const pulse = 8 + Math.sin(time * 8) * 3;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(player.targetPin.x, player.targetPin.y, pulse, 0, Math.PI * 2);
    ctx.stroke();
  }

  const drawables = [];
  const drawNpcWithBreath = (drawFn, nx, ny, scale = 1) => {
    const breath = Math.sin(time * 2.9 + nx * 0.04) * 0.022;
    ctx.save();
    ctx.translate(nx, ny + 16);
    ctx.scale(1 + breath * 0.45, 1 - breath * 0.45);
    ctx.translate(-nx, -(ny + 16));
    drawFn(ctx, nx, ny, time, scale);
    ctx.restore();
  };

  if (state.currentMap === 'village') {
    const bobbiX = (BOBBI_POS.tx + 0.5) * TILE_SIZE;
    const bobbiY = (BOBBI_POS.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: bobbiY,
      draw: () => {
        drawNpcWithBreath(drawFarmerBobbi, bobbiX, bobbiY, 1.05);
        if (!state.chapter1Badge) drawFloatingAlertBubble(ctx, bobbiX + 16, bobbiY - 26, time, '#FF595E');
        queueMapLabel(bobbiX, bobbiY - 46, state.chapter1Badge ? '🏅 波比' : '⚔️ 波比', 'npc', 3);
      }
    });
    drawables.push({
      y: bobbiY + 2,
      draw: () => drawPiggy(ctx, 'mushroom_king', bobbiX + 36, bobbiY - 2, 0.86, { time, facing: -1, phase: 2.1, nightMode: nightNow })
    });
    if (typeof ARENA_NPC_POS !== 'undefined') {
      const arX = (ARENA_NPC_POS.tx + 0.5) * TILE_SIZE;
      const arY = (ARENA_NPC_POS.ty + 0.5) * TILE_SIZE;
      drawables.push({
        y: arY,
        draw: () => {
          drawNpcWithBreath(drawArenaNpc, arX, arY, 1.02);
          queueMapLabel(arX, arY - 46, '⚔️ 競技場', 'npc', 3);
        }
      });
    }
  } else if (state.currentMap === 'lava_spa') {
    const ameiX = (AMEI_POS.tx + 0.5) * TILE_SIZE;
    const ameiY = (AMEI_POS.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: ameiY,
      draw: () => {
        drawNpcWithBreath(drawOnsenAmei, ameiX, ameiY, 1.05);
        if (!state.chapter2Badge) drawFloatingAlertBubble(ctx, ameiX + 16, ameiY - 26, time, '#FF595E');
        queueMapLabel(ameiX, ameiY - 46, state.chapter2Badge ? '♨️ 阿梅' : '⚔️ 阿梅', 'npc', 3);
      }
    });
    drawables.push({
      y: ameiY + 2,
      draw: () => drawPiggy(ctx, 'steamhog', ameiX + 38, ameiY - 2, 0.86, { time, facing: -1, phase: 1.4, nightMode: nightNow })
    });
  } else if (state.currentMap === 'acorn_woods') {
    const leoX = (LEO_POS.tx + 0.5) * TILE_SIZE;
    const leoY = (LEO_POS.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: leoY,
      draw: () => {
        drawNpcWithBreath(drawRangerLeo, leoX, leoY, 1.05);
        if (!state.chapter3Badge) drawFloatingAlertBubble(ctx, leoX + 16, leoY - 26, time, '#FF595E');
        queueMapLabel(leoX, leoY - 46, state.chapter3Badge ? '🌰 里歐' : '⚔️ 里歐', 'npc', 3);
      }
    });
    drawables.push({
      y: leoY + 2,
      draw: () => drawPiggy(ctx, 'flufflord', leoX + 38, leoY - 2, 0.82, { time, facing: -1, phase: 1.7, nightMode: nightNow })
    });
  } else if (state.currentMap === 'starlight_lake') {
    const ahaiX = (AHAI_POS.tx + 0.5) * TILE_SIZE;
    const ahaiY = (AHAI_POS.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: ahaiY,
      draw: () => {
        drawNpcWithBreath(drawFisherAhai, ahaiX, ahaiY, 1.05);
        if (!state.chapter5Badge) drawFloatingAlertBubble(ctx, ahaiX + 16, ahaiY - 26, time, '#FF595E');
        queueMapLabel(ahaiX, ahaiY - 46, state.chapter5Badge ? '🌙 阿海' : '⚔️ 阿海', 'npc', 3);
      }
    });
    drawables.push({
      y: ahaiY + 2,
      draw: () => drawPiggy(ctx, 'bladeotter', ahaiX + 38, ahaiY - 2, 0.82, { time, facing: -1, phase: 1.2, nightMode: nightNow })
    });
  } else if (state.currentMap === 'crystal_cavern') {
    const profX = (PROF_POS.tx + 0.5) * TILE_SIZE;
    const profY = (PROF_POS.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: profY,
      draw: () => {
        drawNpcWithBreath(drawProfStone, profX, profY, 1.05);
        if (!state.chapter6Badge) drawFloatingAlertBubble(ctx, profX + 16, profY - 26, time, '#FF595E');
        queueMapLabel(profX, profY - 46, state.chapter6Badge ? '💎 博士' : '⚔️ 博士', 'npc', 3);
      }
    });
    drawables.push({
      y: profY + 2,
      draw: () => drawPiggy(ctx, 'gemmole', profX + 38, profY - 2, 0.82, { time, facing: -1, phase: 1.5, nightMode: nightNow })
    });
  } else if (state.currentMap === 'aurora_snowfield') {
    const sherryX = (SHERRY_POS.tx + 0.5) * TILE_SIZE;
    const sherryY = (SHERRY_POS.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: sherryY,
      draw: () => {
        drawNpcWithBreath(drawSnowSherry, sherryX, sherryY, 1.05);
        if (!state.chapter7Badge) drawFloatingAlertBubble(ctx, sherryX + 16, sherryY - 26, time, '#FF595E');
        queueMapLabel(sherryX, sherryY - 46, state.chapter7Badge ? '❄️ 雪莉' : '⚔️ 雪莉', 'npc', 3);
      }
    });
    drawables.push({
      y: sherryY + 2,
      draw: () => drawPiggy(ctx, 'aurofox', sherryX + 38, sherryY - 2, 0.82, { time, facing: -1, phase: 1.8, nightMode: nightNow })
    });
  } else if (state.currentMap === 'champion_hall') {
    const chX = (CHAMPION_THRONE_POS.tx + 0.5) * TILE_SIZE;
    const chY = (CHAMPION_THRONE_POS.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: chY,
      draw: () => {
        drawNpcWithBreath(drawChampionMaster, chX, chY, 1.12);
        if (!state.championTrophy) drawFloatingAlertBubble(ctx, chX + 18, chY - 30, time, '#FF595E');
        queueMapLabel(chX, chY - 50, state.championTrophy ? '👑 阿爾法' : '⚔️ 阿爾法', 'npc', 3);
      }
    });
    drawables.push({
      y: chY + 2,
      draw: () => drawPiggy(ctx, 'genepig', chX + 42, chY - 2, 0.86, { time, facing: -1, phase: 0.9, nightMode: nightNow })
    });
  }

  // v5.0 繪製當前地圖的「村民溫馨支線」NPC（精簡為 2～3 字名稱）
  if (typeof VILLAGER_QUESTS_DB !== 'undefined') {
    const shortVillagerNames = { grandma: '梅婆', painter: '小彩', traveler: '蒼風', xiaoyou: '小悠' };
    VILLAGER_QUESTS_ORDER.forEach(qId => {
      const q = VILLAGER_QUESTS_DB[qId];
      if (!q || q.mapId !== state.currentMap) return;
      const qx = (q.tx + 0.5) * TILE_SIZE;
      const qy = (q.ty + 0.5) * TILE_SIZE;
      const stageDone = state.quests?.[q.id] || 0;
      const readyNow = stageDone < 3 && typeof isQuestStageReady === 'function' && isQuestStageReady(q.id, stageDone);
      drawables.push({
        y: qy,
        draw: () => {
          const breath = Math.sin(time * 2.9 + qx * 0.04) * 0.022;
          ctx.save();
          ctx.translate(qx, qy + 16);
          ctx.scale(1 + breath * 0.45, 1 - breath * 0.45);
          ctx.translate(-qx, -(qy + 16));
          drawQuestVillagerNpc(ctx, q.id, qx, qy, time, 1.03);
          ctx.restore();
          if (readyNow) {
            drawFloatingAlertBubble(ctx, qx + 15, qy - 26, time, '#FF595E');
          } else if (stageDone < 3) {
            drawFloatingAlertBubble(ctx, qx + 15, qy - 26, time, '#F59E0B');
          }
          const shortName = shortVillagerNames[q.id] || q.name.slice(0, 3);
          queueMapLabel(qx, qy - 46, `${q.icon} ${shortName}`, 'npc', 3);
        }
      });
    });
  }

  // 繪製地圖上的季節神獸
  activeAltars.forEach((altar, idx) => {
    const ax = (altar.tx + 0.5) * TILE_SIZE;
    const ay = (altar.ty + 0.5) * TILE_SIZE;
    const sp = SPECIES_DB[altar.speciesId];
    drawables.push({
      y: ay,
      draw: () => {
        drawPiggy(ctx, altar.speciesId, ax, ay - 4, 0.86, { time, facing: 1, phase: idx * 1.1, nightMode: nightNow });
        drawFloatingAlertBubble(ctx, ax + 18, ay - 28, time, '#F59E0B');
        queueMapLabel(ax, ay - 48, `🌟 ${sp.name}`, 'npc', 3);
      }
    });
  });

  // v1.6 跟隨夥伴繪製（含跳躍、愛心粒子與 40 步驚喜「！」氣泡）
  const lead = getLeadPiggy();
  if (lead) {
    const followPt = getBuddyRenderPos();
    const jumpY = player.buddyJumpTimer > 0 ? Math.sin((player.buddyJumpTimer / 0.55) * Math.PI) * 16 : 0;
    drawables.push({
      y: followPt.y,
      draw: () => {
        drawPiggy(ctx, lead.speciesId, followPt.x, followPt.y - jumpY, 0.56, getPigRenderOpts(lead, {
          time, facing: followPt.facing, phase: 1.5, nightMode: nightNow
        }));

        player.buddyHearts.forEach(h => {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, h.life));
          ctx.font = '13px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('🩷', followPt.x + h.xOff, followPt.y + h.yOff);
          ctx.restore();
        });

        if (player.buddyGiftReady) {
          drawFloatingAlertBubble(ctx, followPt.x, followPt.y - 32, time, '#FFD166', '#B82D18');
        }
      }
    });
  }

  drawables.push({
    y: player.y,
    draw: () => drawTrainer(ctx, player.x, player.y, time, player.isMoving, player.facing, state.selectedOutfit)
  });

  if (state.raccoonMerchant && state.raccoonMerchant.mapId === state.currentMap) {
    const rmX = (state.raccoonMerchant.tx + 0.5) * TILE_SIZE;
    const rmY = (state.raccoonMerchant.ty + 0.5) * TILE_SIZE;
    drawables.push({
      y: rmY,
      draw: () => {
        // 地上柔光提示環（平時即有指示），走近 2.5 格內才浮現「商人」標籤
        const pulse = 0.5 + 0.5 * Math.sin(time * 4);
        ctx.save();
        ctx.strokeStyle = `rgba(255, 190, 90, ${(0.4 + pulse * 0.35).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(rmX, rmY + 14, 16 + pulse * 2.5, 6 + pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
        drawNpcWithBreath(drawRaccoonMerchant, rmX, rmY, 1.02);
        drawFloatingAlertBubble(ctx, rmX + 16, rmY - 26, time, '#F59E0B');
        if (isNearPlayer(rmX, rmY)) {
          queueMapLabel(rmX, rmY - 46, '🦝 商人', 'npc', 3);
        }
      }
    });
  }

  for (const wp of activeWilds) {
    if (!wp.active) continue;
    drawables.push({
      y: wp.y,
      draw: () => {
        drawPiggy(ctx, wp.speciesId, wp.x, wp.y, 0.64, {
          time, facing: wp.facing, phase: wp.homeTx, isShiny: wp.isShiny,
          nightMode: nightNow, specialAction: wp.specialAction || null
        });
        // 隱藏野生動物名稱與等級標籤，僅保留可愛狀態小氣泡（如 💤／🫧／🍓）與異色小星光
        const actIcon = wp.specialAction && WILD_SPECIAL_ACTIONS[wp.specialAction]
          ? WILD_SPECIAL_ACTIONS[wp.specialAction].icon
          : '';
        if (actIcon) {
          const bx = wp.x + 13;
          const by = wp.y - 25 + Math.sin(time * 3.2 + wp.homeTx) * 2;
          ctx.save();
          ctx.fillStyle = 'rgba(255, 252, 245, 0.94)';
          ctx.strokeStyle = 'rgba(90, 68, 56, 0.55)';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(bx - 6, by + 8, 2.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(actIcon, bx, by + 0.5);
          ctx.restore();
        }
        if (wp.isShiny) {
          const sx = actIcon ? wp.x - 14 : wp.x + 12;
          const sy = wp.y - 23 + Math.cos(time * 3.6 + wp.homeTx) * 2;
          ctx.save();
          ctx.globalAlpha = 0.72 + 0.28 * Math.sin(time * 5 + wp.homeTx);
          ctx.font = '10px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('✨', sx, sy);
          ctx.restore();
        }
      }
    });
  }

  drawables.sort((a, b) => a.y - b.y).forEach(d => d.draw());

  // 橡果森林日間漂浮日光粒子（隨日夜插值柔順淡出淡入）
  if (state.currentMap === 'acorn_woods' && dayMix > 0.01) {
    ctx.save();
    FOREST_MOTES.forEach(fm => {
      const fx = fm.baseX + Math.sin(time * fm.speed + fm.phase) * fm.ampX;
      const fy = fm.baseY + Math.cos(time * fm.speed * 1.15 + fm.phase) * fm.ampY;
      const alpha = (0.25 + 0.45 * Math.abs(Math.sin(time * 2.2 + fm.phase))) * dayMix;
      ctx.fillStyle = `rgba(255, 248, 175, ${alpha.toFixed(3)})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  // 星光湖畔湖面微光粒子
  if (state.currentMap === 'starlight_lake') {
    ctx.save();
    LAKE_STARLIGHTS.forEach(sl => {
      const fx = sl.baseX + Math.sin(time * sl.speed + sl.phase) * sl.ampX;
      const fy = sl.baseY + Math.cos(time * sl.speed * 1.1 + sl.phase) * sl.ampY;
      const pulse = 0.35 + 0.55 * Math.abs(Math.sin(time * 2.6 + sl.phase));
      ctx.fillStyle = `rgba(180, 250, 245, ${pulse})`;
      ctx.beginPath(); ctx.arc(fx, fy, 2.1, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  // 極光雪原極光光帶與飄雪
  if (state.currentMap === 'aurora_snowfield') {
    ctx.save();
    for (let band = 0; band < 2; band++) {
      const baseY = 90 + band * 120;
      const grad = ctx.createLinearGradient(0, baseY - 40, 0, baseY + 60);
      grad.addColorStop(0, band === 0 ? 'rgba(90, 255, 195, 0)' : 'rgba(130, 195, 255, 0)');
      grad.addColorStop(0.5, band === 0 ? 'rgba(95, 255, 195, 0.16)' : 'rgba(155, 165, 255, 0.14)');
      grad.addColorStop(1, 'rgba(90, 255, 195, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      for (let x = 0; x <= mapW; x += 48) {
        ctx.lineTo(x, baseY + Math.sin(time * 0.9 + x * 0.008 + band * 1.5) * 28);
      }
      ctx.lineTo(mapW, baseY + 80);
      ctx.lineTo(0, baseY + 80);
      ctx.closePath();
      ctx.fill();
    }
    SNOW_FLAKES.forEach(sf => {
      const fx = sf.baseX + Math.sin(time * sf.speed + sf.phase) * sf.ampX;
      const fy = (sf.baseY + time * 18 * sf.speed) % mapH;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.beginPath(); ctx.arc(fx, fy, sf.size, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  // 夜晚模式全域光影（平滑 Alpha 插值過渡 + 暮光色彩漸變 + 時間自適應透明度 + 細膩螢火蟲光點動畫；洞窟與冠軍神殿除外）
  if (nightMix > 0.005 && state.currentMap !== 'crystal_cavern' && state.currentMap !== 'champion_hall') {
    const nowDate = new Date();
    const hourFloat = nowDate.getHours() + nowDate.getMinutes() / 60 + nowDate.getSeconds() / 3600;
    let nightFactor = 0.72; // 日間手動切換夜晚時維持柔和唯美夜色
    let tintPhase = 'midnight';
    if (hourFloat >= 18 && hourFloat < 20) {
      // 18:00 - 20:00 黃昏薄暮漸暗入夜
      const t = (hourFloat - 18) / 2;
      nightFactor = 0.44 + t * 0.42;
      tintPhase = t < 0.65 ? 'dusk' : 'midnight';
    } else if (hourFloat >= 20 || hourFloat < 4) {
      // 20:00 - 04:00 深夜：接近午夜最深邃，前後自然過渡
      const distMidnight = hourFloat >= 20 ? (24 - hourFloat) : hourFloat;
      const curve = Math.cos((distMidnight / 4) * (Math.PI / 2));
      nightFactor = 0.86 + curve * 0.14;
      tintPhase = 'midnight';
    } else if (hourFloat >= 4 && hourFloat < 6) {
      // 04:00 - 06:00 黎明破曉漸亮
      const t = (hourFloat - 4) / 2;
      nightFactor = 0.86 - t * 0.48;
      tintPhase = t > 0.35 ? 'dawn' : 'midnight';
    }

    const baseOverlayByMap = {
      lava_spa:         { top: [44, 20, 62],  bot: [28, 16, 48],  alpha: 0.45 },
      acorn_woods:      { top: [12, 24, 52],  bot: [18, 34, 48],  alpha: 0.49 },
      starlight_lake:   { top: [8, 16, 48],   bot: [16, 30, 62],  alpha: 0.47 },
      aurora_snowfield: { top: [12, 24, 56],  bot: [20, 40, 72],  alpha: 0.41 },
      village:          { top: [18, 22, 66],  bot: [26, 24, 62],  alpha: 0.47 }
    };
    const ov = baseOverlayByMap[state.currentMap] || baseOverlayByMap.village;
    const shift = tintPhase === 'dusk' ? [26, 6, 10] : tintPhase === 'dawn' ? [18, 22, 30] : [0, 0, 0];
    // 日夜過渡中段加入柔暖橘粉暮霞過渡色調，消除生硬跳色
    const twilightGlow = Math.sin(nightMix * Math.PI);
    const twR = Math.round(58 * twilightGlow);
    const twG = Math.round(18 * twilightGlow);
    const twB = Math.round(-8 * twilightGlow);
    const clampCh = v => Math.max(0, Math.min(255, v));

    const atmosBreath = Math.sin(time * 0.45) * 0.014;
    const targetAlpha = Math.max(0.20, Math.min(0.56, ov.alpha * nightFactor + atmosBreath));
    const filterAlpha = targetAlpha * nightMix;
    const topRgba = `rgba(${clampCh(ov.top[0] + shift[0] + twR)}, ${clampCh(ov.top[1] + shift[1] + twG)}, ${clampCh(ov.top[2] + shift[2] + twB)}, ${filterAlpha.toFixed(3)})`;
    const botRgba = `rgba(${clampCh(ov.bot[0] + shift[0] + Math.round(twR * 1.15))}, ${clampCh(ov.bot[1] + shift[1] + twG)}, ${clampCh(ov.bot[2] + shift[2] + twB)}, ${(filterAlpha * 0.86).toFixed(3)})`;
    const nightGrad = ctx.createLinearGradient(0, 0, 0, mapH);
    nightGrad.addColorStop(0, topRgba);
    nightGrad.addColorStop(1, botRgba);
    ctx.fillStyle = nightGrad;
    ctx.fillRect(0, 0, mapW, mapH);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const drawWarmGlow = (gx, gy, radius, rgb, alpha) => {
      const effAlpha = alpha * nightMix;
      if (effAlpha <= 0.004) return;
      const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, radius);
      g.addColorStop(0, `rgba(${rgb}, ${effAlpha.toFixed(3)})`);
      g.addColorStop(0.55, `rgba(${rgb}, ${(effAlpha * 0.42).toFixed(3)})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(gx, gy, radius, 0, Math.PI * 2); ctx.fill();
    };

    const drawDelicateFireflies = (list, palettes, visibilityScale = 1) => {
      if (visibilityScale <= 0.01) return;
      const getPos = (item, t, idx) => ({
        x: item.baseX + Math.sin(t * item.speed + item.phase) * item.ampX + Math.sin(t * 0.41 + idx * 1.7) * 7,
        y: item.baseY + Math.cos(t * item.speed * 1.18 + item.phase) * item.ampY + Math.cos(t * 0.35 + idx * 2.1) * 5
      });
      list.forEach((ff, idx) => {
        const pal = palettes[idx % palettes.length];
        const pos = getPos(ff, time, idx);
        const blinkWave = 0.5 + 0.5 * Math.sin(time * (1.25 + (idx % 4) * 0.28) + ff.phase * 1.35);
        const shimmer = 0.86 + 0.14 * Math.sin(time * 6.4 + idx * 3.1);
        const pulse = (0.12 + 0.88 * Math.pow(blinkWave, 2.1)) * shimmer * visibilityScale;

        // 柔和微光殘影軌跡
        for (let tr = 1; tr <= 3; tr++) {
          const tp = getPos(ff, time - tr * 0.095, idx);
          const trAlpha = pulse * (0.32 - tr * 0.08);
          if (trAlpha > 0.02) {
            ctx.fillStyle = `rgba(${pal.inner}, ${trAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(tp.x, tp.y, Math.max(0.65, 1.65 - tr * 0.32), 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 外層夢幻暈光 + 內層暖光核心
        drawWarmGlow(pos.x, pos.y, 12 + pulse * 11, pal.outer, Math.min(0.62, (0.12 + 0.88 * Math.pow(blinkWave, 2.1)) * shimmer * 0.55));
        drawWarmGlow(pos.x, pos.y, 4.5 + pulse * 3.2, pal.inner, Math.min(0.85, (0.12 + 0.88 * Math.pow(blinkWave, 2.1)) * shimmer * 0.72));

        // 晶亮螢火蟲核心光點
        ctx.fillStyle = `rgba(255, 255, 232, ${((0.35 + 0.65 * Math.pow(blinkWave, 2.1)) * visibilityScale).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 1.15 + pulse * 1.05, 0, Math.PI * 2);
        ctx.fill();

        // 高亮時刻的細緻十字星芒
        if (pulse > 0.65) {
          const ray = 3.2 + pulse * 3.4;
          ctx.strokeStyle = `rgba(255, 255, 220, ${((pulse - 0.55) * 0.95).toFixed(3)})`;
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(pos.x - ray, pos.y); ctx.lineTo(pos.x + ray, pos.y);
          ctx.moveTo(pos.x, pos.y - ray); ctx.lineTo(pos.x, pos.y + ray);
          ctx.stroke();
        }
      });
    };

    const ffVis = Math.min(1.12, 0.78 + nightFactor * 0.34) * nightMix;

    if (state.currentMap === 'village') {
      VILLAGE_LAMPS.forEach(lamp => drawWarmGlow(lamp.x, lamp.y - 18, 56, '255, 218, 115', 0.42));
      drawWarmGlow((RANCH_GATE_POS.tx + 0.5) * TILE_SIZE, RANCH_GATE_POS.ty * TILE_SIZE + 8, 48, '255, 212, 110', 0.34);
      drawWarmGlow(7.5 * TILE_SIZE, 2.5 * TILE_SIZE, 54, '125, 235, 255', 0.32);
      MIRACLE_TREES.forEach(mt => {
        if ((miracleTreeCooldowns[mt.key] || 0) <= 0) {
          drawWarmGlow((mt.tx + 0.5) * TILE_SIZE, (mt.ty + 0.5) * TILE_SIZE, 62, '255, 224, 102', 0.45);
        }
      });
      drawDelicateFireflies(FIREFLIES, [
        { outer: '205, 255, 130', inner: '248, 255, 185' },
        { outer: '255, 226, 125', inner: '255, 246, 195' },
        { outer: '175, 255, 165', inner: '235, 255, 205' }
      ], ffVis);
    } else if (state.currentMap === 'lava_spa') {
      SPA_LAMPS.forEach(lamp => drawWarmGlow(lamp.x, lamp.y - 18, 60, '255, 175, 95', 0.46));
      drawWarmGlow((SPA_HEAL_POS.tx + 0.5) * TILE_SIZE, (SPA_HEAL_POS.ty + 0.5) * TILE_SIZE, 64, '120, 235, 255', 0.38);
      drawDelicateFireflies(SPA_EMBERS, [
        { outer: '255, 160, 88', inner: '255, 224, 155' },
        { outer: '255, 200, 110', inner: '255, 240, 185' }
      ], ffVis);
    } else if (state.currentMap === 'acorn_woods') {
      drawWarmGlow((FOREST_HEAL_POS.tx + 0.5) * TILE_SIZE, (FOREST_HEAL_POS.ty + 0.5) * TILE_SIZE, 64, '125, 245, 215', 0.42);
      drawWarmGlow((LEO_POS.tx + 0.5) * TILE_SIZE, (LEO_POS.ty + 0.5) * TILE_SIZE, 58, '255, 230, 150', 0.36);
      drawDelicateFireflies(FOREST_MOTES, [
        { outer: '180, 255, 160', inner: '232, 255, 205' },
        { outer: '220, 255, 135', inner: '250, 255, 195' }
      ], ffVis);
    } else if (state.currentMap === 'starlight_lake') {
      LAKE_LANTERNS.forEach(lamp => drawWarmGlow(lamp.x, lamp.y - 18, 62, '135, 245, 235', 0.44));
      drawWarmGlow((LAKE_HEAL_POS.tx + 0.5) * TILE_SIZE, (LAKE_HEAL_POS.ty + 0.5) * TILE_SIZE, 66, '114, 239, 221', 0.42);
      drawDelicateFireflies(LAKE_STARLIGHTS, [
        { outer: '140, 248, 235', inner: '225, 255, 250' },
        { outer: '215, 255, 165', inner: '248, 255, 210' }
      ], ffVis);
    } else if (state.currentMap === 'aurora_snowfield') {
      SNOW_LANTERNS.forEach(lamp => drawWarmGlow(lamp.x, lamp.y - 18, 62, '255, 225, 145', 0.44));
      drawWarmGlow((SNOW_HEAL_POS.tx + 0.5) * TILE_SIZE, (SNOW_HEAL_POS.ty + 0.5) * TILE_SIZE, 66, '114, 239, 221', 0.40);
    }

    if (lead && (SPECIES_DB[lead.speciesId]?.glowing || getSpeciesTrait(lead)?.glowing || lead.speciesId === 'mushroom' || lead.speciesId === 'mushroom_king' || lead.speciesId === 'crystal' || lead.speciesId === 'magmapig' || lead.speciesId === 'lunabun' || lead.isShiny)) {
      const followPt = getBuddyRenderPos();
      const rgb = lead.speciesId === 'crystal' ? '255, 130, 200' : lead.speciesId === 'magmapig' ? '255, 145, 75' : lead.speciesId === 'lunabun' || lead.speciesId === 'aurofox' ? '185, 240, 255' : '255, 232, 145';
      drawWarmGlow(followPt.x, followPt.y, 48, rgb, 0.38);
    }
    activeWilds.forEach(wp => {
      if (!wp.active) return;
      if (wp.speciesId === 'crystal') drawWarmGlow(wp.x, wp.y - 6, 48, '255, 135, 205', 0.46);
      else if (wp.speciesId === 'magmapig') drawWarmGlow(wp.x, wp.y - 6, 46, '255, 135, 70', 0.42);
      else if (SPECIES_DB[wp.speciesId]?.glowing || getSpeciesTrait(wp.speciesId)?.glowing || wp.speciesId === 'mushroom' || wp.speciesId === 'lunabun' || wp.isShiny) {
        drawWarmGlow(wp.x, wp.y - 6, 42, '215, 240, 255', 0.36);
      }
    });
    ctx.restore();
  }

  // 在日夜濾鏡之上繪製統一 3 色地圖標籤（洞窟未照明區域仍由後方洞窟視野遮罩覆蓋）
  flushMapLabels();

  ctx.restore();

  // 第六章「水晶地底洞窟」全天候幽暗視野照明遮罩（支援發光生物與發光礦石擴大視線）
  if (state.currentMap === 'crystal_cavern') {
    if (!window._cavernLightCanvas) {
      window._cavernLightCanvas = document.createElement('canvas');
    }
    const lc = window._cavernLightCanvas;
    const vw = Math.max(1, Math.round(camera.width));
    const vh = Math.max(1, Math.round(camera.height));
    if (lc.width !== vw || lc.height !== vh) {
      lc.width = vw;
      lc.height = vh;
    }
    const lctx = lc.getContext('2d');
    const camX = Math.round(camera.x);
    const camY = Math.round(camera.y);

    lctx.globalCompositeOperation = 'source-over';
    lctx.clearRect(0, 0, vw, vh);
    lctx.fillStyle = 'rgba(10, 6, 24, 0.88)';
    lctx.fillRect(0, 0, vw, vh);

    lctx.globalCompositeOperation = 'destination-out';
    const punchLight = (wx, wy, rad) => {
      const sx = wx - camX;
      const sy = wy - camY;
      const g = lctx.createRadialGradient(sx, sy, Math.max(8, rad * 0.22), sx, sy, rad);
      g.addColorStop(0, 'rgba(0,0,0,1)');
      g.addColorStop(0.65, 'rgba(0,0,0,0.68)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(sx, sy, rad, 0, Math.PI * 2);
      lctx.fill();
    };

    const playerRadius = 92 + (hasGlowingCreatureInParty() ? 65 : 0) + (hasGlowOreInParty() ? 95 : 0);
    punchLight(player.x, player.y, playerRadius);
    CAVERN_CRYSTAL_NODES.forEach(n => punchLight(n.x, n.y, n.r + 12));
    punchLight((CAVERN_HEAL_POS.tx + 0.5) * TILE_SIZE, (CAVERN_HEAL_POS.ty + 0.5) * TILE_SIZE, 86);
    punchLight((PROF_POS.tx + 0.5) * TILE_SIZE, (PROF_POS.ty + 0.5) * TILE_SIZE, 82);
    punchLight((CAVERN_SPA_EXIT.tx + 0.5) * TILE_SIZE, (CAVERN_SPA_EXIT.ty + 0.5) * TILE_SIZE, 64);

    activeWilds.forEach(wp => {
      if (!wp.active) return;
      if (SPECIES_DB[wp.speciesId]?.glowing || getSpeciesTrait(wp.speciesId)?.glowing || wp.isShiny) {
        punchLight(wp.x, wp.y, 68);
      }
    });

    ctx.drawImage(lc, 0, 0, vw, vh);

    // 在黑暗上方疊加微弱晶石星塵
    ctx.save();
    CAVERN_SPARKLES.forEach(cs => {
      const fx = cs.baseX - camX + Math.sin(time * cs.speed + cs.phase) * cs.ampX;
      const fy = cs.baseY - camY + Math.cos(time * cs.speed * 1.1 + cs.phase) * cs.ampY;
      if (fx < -10 || fx > vw + 10 || fy < -10 || fy > vh + 10) return;
      const alpha = 0.25 + 0.45 * Math.abs(Math.sin(time * 2.4 + cs.phase));
      ctx.fillStyle = `rgba(216, 168, 255, ${alpha})`;
      ctx.beginPath(); ctx.arc(fx, fy, 1.9, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  // v5.0.1 湖畔尋寶浮動按鈕與桌面生態缸觀賞模式繪製
  if (typeof updateFishingButtonVisibility === 'function') {
    updateFishingButtonVisibility();
  }
  if (typeof deskMode !== 'undefined' && deskMode && typeof updateAndDrawDeskDiorama === 'function') {
    updateAndDrawDeskDiorama(ctx, dt, time, nightNow);
  }
}


/* 8.1 戰鬥全螢幕特效與戰鬥舞台繪製 */

function triggerBattleFullscreenVfx(kind) {
  if (!kind) return;
  const particles = [];
  if (kind === 'meteors') {
    for (let i = 0; i < 16; i++) {
      particles.push({
        x: Math.random() * 1.15,
        y: -0.1 - Math.random() * 0.4,
        vx: -0.55 - Math.random() * 0.35,
        vy: 0.85 + Math.random() * 0.45,
        len: 26 + Math.random() * 24,
        color: i % 2 === 0 ? '#FFE885' : '#FFB5EC'
      });
    }
  } else if (kind === 'rainbowHearts') {
    for (let i = 0; i < 18; i++) {
      particles.push({
        x: 0.1 + Math.random() * 0.8,
        y: 0.5 + Math.random() * 0.45,
        vy: -0.35 - Math.random() * 0.25,
        size: 7 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2
      });
    }
  } else if (kind === 'sakuraStorm') {
    for (let i = 0; i < 28; i++) {
      particles.push({
        x: Math.random() * 1.1,
        y: Math.random() * 1.0,
        vx: -0.38 - Math.random() * 0.32,
        vy: 0.28 + Math.random() * 0.28,
        rot: Math.random() * Math.PI * 2,
        size: 4 + Math.random() * 4
      });
    }
  }
  battle.fullscreenVfx = { kind, timer: 1.25, maxTimer: 1.25, particles };
}


function triggerBattleShake(intensity = 7, duration = 0.28) {
  battle.shakeIntensity = Math.max(battle.shakeIntensity, intensity);
  battle.shakeTime = Math.max(battle.shakeTime, duration);
}

function spawnBattleParticles(kind, xRatio, yRatio, count = 8) {
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.9;
    const speed = 28 + Math.random() * 44;
    battle.particles.push({
      kind,
      xRatio: xRatio + (Math.random() - 0.5) * 0.14,
      yRatio: yRatio + (Math.random() - 0.5) * 0.08,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 18,
      size: kind === 'spark' ? 4 + Math.random() * 4 : 7 + Math.random() * 5,
      life: 0.85 + Math.random() * 0.45,
      maxLife: 1.25
    });
  }
}

function spawnBattleFx(text, xRatio, yRatio, color = '#3B2E2A', kind = 'normal') {
  const life = kind === 'combo' ? 1.5 : 1.25;
  battle.fxQueue.push({
    text, xRatio, yRatio, color, kind,
    big: kind !== 'normal',
    life, maxLife: life
  });
}


function updateAndDrawBattle(dt, time) {
  const ctx = battleCtx;
  const rect = battleCanvas.getBoundingClientRect();
  const w = rect.width || 390;
  const h = rect.height || 360;
  const nightNow = isNightMode();
  battleNightBlend = updateDayNightBlend(battleNightBlend, nightNow, dt, 2.6);
  const battleNightMix = easeSmoothDayNight(battleNightBlend);
  const curMap = state.currentMap;
  const isSpaBattle = curMap === 'lava_spa';
  const isForestBattle = curMap === 'acorn_woods';
  const isLakeBattle = curMap === 'starlight_lake';
  const isCavernBattle = curMap === 'crystal_cavern';
  const isSnowBattle = curMap === 'aurora_snowfield';
  const isChampionBattle = curMap === 'champion_hall';

  ctx.clearRect(0, 0, w, h);

  const animDt = state.battleSpeed2x ? dt * 2 : dt;
  let shakeX = 0, shakeY = 0;
  if (battle.shakeTime > 0) {
    battle.shakeTime = Math.max(0, battle.shakeTime - animDt);
    const mag = battle.shakeIntensity * (battle.shakeTime / 0.35);
    shakeX = (Math.random() - 0.5) * 2 * Math.min(battle.shakeIntensity, mag);
    shakeY = (Math.random() - 0.5) * 2 * Math.min(battle.shakeIntensity, mag);
    if (battle.shakeTime <= 0) battle.shakeIntensity = 0;
  }

  ctx.save();
  ctx.translate(shakeX, shakeY);

  const fillBattleSky = (useNight) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    if (isChampionBattle) {
      sky.addColorStop(0, '#3D1E2E');
      sky.addColorStop(0.55, '#6B3448');
      sky.addColorStop(0.56, '#EDE4D3');
      sky.addColorStop(1, '#D1C0A5');
    } else if (isCavernBattle) {
      sky.addColorStop(0, '#16102A');
      sky.addColorStop(0.55, '#2E2052');
      sky.addColorStop(0.56, '#483D6B');
      sky.addColorStop(1, '#31284B');
    } else if (isSnowBattle) {
      if (useNight) {
        sky.addColorStop(0, '#0E1C36');
        sky.addColorStop(0.55, '#1D4456');
        sky.addColorStop(0.56, '#BCE4F2');
        sky.addColorStop(1, '#97CADE');
      } else {
        sky.addColorStop(0, '#B9E3F5');
        sky.addColorStop(0.55, '#EBF9FF');
        sky.addColorStop(0.56, '#F4FCFF');
        sky.addColorStop(1, '#D3EEF7');
      }
    } else if (isLakeBattle) {
      if (useNight) {
        sky.addColorStop(0, '#101B44');
        sky.addColorStop(0.55, '#233B70');
        sky.addColorStop(0.56, '#3B708A');
        sky.addColorStop(1, '#2B5369');
      } else {
        sky.addColorStop(0, '#BBE8F7');
        sky.addColorStop(0.55, '#EBF8FD');
        sky.addColorStop(0.56, '#84C6DC');
        sky.addColorStop(1, '#68AFC8');
      }
    } else if (isSpaBattle) {
      if (useNight) {
        sky.addColorStop(0, '#2B1B42');
        sky.addColorStop(0.55, '#663448');
        sky.addColorStop(0.56, '#C8784B');
        sky.addColorStop(1, '#8C4E32');
      } else {
        sky.addColorStop(0, '#FFD8B8');
        sky.addColorStop(0.55, '#FFF0DD');
        sky.addColorStop(0.56, '#F2AE78');
        sky.addColorStop(1, '#D8864D');
      }
    } else if (isForestBattle) {
      if (useNight) {
        sky.addColorStop(0, '#16243D');
        sky.addColorStop(0.55, '#2E4C4A');
        sky.addColorStop(0.56, '#48764E');
        sky.addColorStop(1, '#33593B');
      } else {
        sky.addColorStop(0, '#C4EBC9');
        sky.addColorStop(0.55, '#EEF8DB');
        sky.addColorStop(0.56, '#8AC576');
        sky.addColorStop(1, '#68A458');
      }
    } else if (useNight) {
      sky.addColorStop(0, '#1B204A');
      sky.addColorStop(0.55, '#373B74');
      sky.addColorStop(0.56, '#5D8E62');
      sky.addColorStop(1, '#44704D');
    } else {
      sky.addColorStop(0, '#DFF3F8');
      sky.addColorStop(0.55, '#F5F7EA');
      sky.addColorStop(0.56, '#A8DA95');
      sky.addColorStop(1, '#85BE75');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(-16, -16, w + 32, h + 32);
  };

  if (battleNightMix <= 0.005) {
    fillBattleSky(false);
  } else if (battleNightMix >= 0.995) {
    fillBattleSky(true);
  } else {
    fillBattleSky(false);
    ctx.save();
    ctx.globalAlpha = battleNightMix;
    fillBattleSky(true);
    ctx.restore();
  }

  if (isChampionBattle) {
    // 冠軍神殿金色立柱與紅毯舞台
    ctx.fillStyle = '#C93B3B';
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h * 0.56); ctx.lineTo(w * 0.66, h * 0.56);
    ctx.lineTo(w * 0.84, h); ctx.lineTo(w * 0.16, h);
    ctx.closePath();
    ctx.fill();
    [w * 0.14, w * 0.86].forEach(px => {
      ctx.fillStyle = '#E8C472';
      ctx.fillRect(px - 14, 16, 28, h * 0.48);
      ctx.fillStyle = '#FFF5DC';
      ctx.fillRect(px - 9, 16, 18, h * 0.48);
    });
  } else if (isCavernBattle) {
    // 水晶地底洞窟發光晶簇
    [
      { x: w * 0.16, y: h * 0.54, s: 1.0, c: '#C67BFF' },
      { x: w * 0.84, y: h * 0.55, s: 1.15, c: '#5CE1E6' },
      { x: w * 0.48, y: h * 0.55, s: 0.75, c: '#7CFFCB' }
    ].forEach(cr => {
      ctx.fillStyle = cr.c;
      ctx.beginPath();
      ctx.moveTo(cr.x, cr.y - 36 * cr.s);
      ctx.lineTo(cr.x + 14 * cr.s, cr.y);
      ctx.lineTo(cr.x - 14 * cr.s, cr.y);
      ctx.closePath();
      ctx.fill();
    });
  } else if (isSnowBattle) {
    // 極光冰晶雪原：極光絲帶與雪峰
    const aur = ctx.createLinearGradient(0, h * 0.08, w, h * 0.36);
    aur.addColorStop(0, 'rgba(84, 240, 178, 0.28)');
    aur.addColorStop(0.5, 'rgba(92, 225, 230, 0.34)');
    aur.addColorStop(1, 'rgba(182, 128, 255, 0.26)');
    ctx.fillStyle = aur;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.20 + Math.sin(time) * 8);
    ctx.quadraticCurveTo(w * 0.5, h * 0.06, w, h * 0.22 + Math.cos(time) * 8);
    ctx.lineTo(w, h * 0.36);
    ctx.quadraticCurveTo(w * 0.5, h * 0.20, 0, h * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = nightNow ? '#7EAFC7' : '#DDF3FA';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.56); ctx.lineTo(w * 0.25, h * 0.38); ctx.lineTo(w * 0.52, h * 0.56);
    ctx.lineTo(w * 0.78, h * 0.40); ctx.lineTo(w, h * 0.56);
    ctx.fill();
  } else if (isLakeBattle) {
    // 星光湖畔漣漪與木棧橋剪影
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(w * (0.2 + i * 0.2), h * (0.64 + (i % 2) * 0.1), 28, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (isSpaBattle) {
    // 溫泉鄉火山丘與冒熱氣泉池背景
    ctx.fillStyle = nightNow ? '#753E2A' : '#B86E43';
    ctx.beginPath();
    ctx.ellipse(w * 0.25, h * 0.56, w * 0.45, 36, 0, Math.PI, 0);
    ctx.ellipse(w * 0.78, h * 0.56, w * 0.4, 28, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = 'rgba(110, 220, 245, 0.48)';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.62, w * 0.36, 16, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (isForestBattle) {
    // 迷霧橡果森林樹冠山丘與柔和光束
    ctx.fillStyle = nightNow ? '#365C41' : '#589650';
    ctx.beginPath();
    ctx.ellipse(w * 0.22, h * 0.56, w * 0.44, 42, 0, Math.PI, 0);
    ctx.ellipse(w * 0.80, h * 0.56, w * 0.42, 36, 0, Math.PI, 0);
    ctx.fill();
    if (!nightNow) {
      ctx.fillStyle = 'rgba(255, 249, 196, 0.28)';
      ctx.beginPath();
      ctx.moveTo(w * 0.18, 0); ctx.lineTo(w * 0.36, 0); ctx.lineTo(w * 0.54, h * 0.65); ctx.lineTo(w * 0.30, h * 0.65);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.fillStyle = nightNow ? '#507D58' : '#99CE89';
    ctx.beginPath();
    ctx.ellipse(w * 0.25, h * 0.56, w * 0.45, 36, 0, Math.PI, 0);
    ctx.ellipse(w * 0.78, h * 0.56, w * 0.4, 28, 0, Math.PI, 0);
    ctx.fill();
  }

  if (nightNow && !isCavernBattle && !isChampionBattle) {
    ctx.fillStyle = '#FFF6C9';
    ctx.beginPath(); ctx.arc(w * 0.82, h * 0.16, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isSpaBattle ? '#3B2245' : isSnowBattle ? '#11223F' : '#24295A';
    ctx.beginPath(); ctx.arc(w * 0.84, h * 0.145, 11, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < 10; i++) {
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 2.5 + i));
      ctx.fillStyle = `rgba(255, 250, 205, ${tw})`;
      ctx.beginPath();
      ctx.arc(w * (0.12 + (i * 0.08) % 0.62), h * (0.08 + ((i * 7) % 19) * 0.018), 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (!nightNow && !isCavernBattle && !isChampionBattle) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.beginPath();
    ctx.arc(w * 0.22, h * 0.16, 18, 0, Math.PI * 2);
    ctx.arc(w * 0.27, h * 0.14, 22, 0, Math.PI * 2);
    ctx.arc(w * 0.33, h * 0.16, 16, 0, Math.PI * 2);
    ctx.fill();
  }

  const enemyX = w * 0.72;
  const enemyY = h * 0.47;
  const playerX = w * 0.28;
  const playerY = h * 0.78;

  ctx.fillStyle = (nightNow || isCavernBattle || isChampionBattle) ? 'rgba(18, 25, 45, 0.34)' : 'rgba(65, 110, 58, 0.24)';
  ctx.beginPath();
  ctx.ellipse(enemyX, enemyY + 28, 56, 14, 0, 0, Math.PI * 2);
  ctx.ellipse(playerX, playerY + 32, 66, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  if (battle.enemyFlash > 0) battle.enemyFlash = Math.max(0, battle.enemyFlash - animDt * 4);
  if (battle.playerFlash > 0) battle.playerFlash = Math.max(0, battle.playerFlash - animDt * 4);

  if (battle.enemy && battle.enemy.hp > 0) {
    if (battle.enemyFlash === 0 || Math.floor(battle.enemyFlash * 16) % 2 === 0) {
      drawPiggy(
        ctx, battle.enemy.speciesId,
        enemyX + battle.enemyOffset.x, enemyY + battle.enemyOffset.y, 1.32,
        getPigRenderOpts(battle.enemy, {
          time, facing: -1, status: battle.enemy.status, shieldTurns: battle.enemy.shieldTurns, phase: 0.3, nightMode: nightNow
        })
      );
    }
  }

  const lead = getLeadPiggy();
  if (lead && lead.hp > 0) {
    if (battle.playerFlash === 0 || Math.floor(battle.playerFlash * 16) % 2 === 0) {
      drawPiggy(
        ctx, lead.speciesId,
        playerX + battle.playerOffset.x, playerY + battle.playerOffset.y, 1.48,
        getPigRenderOpts(lead, {
          time, facing: 1, status: lead.status, shieldTurns: lead.shieldTurns, phase: 1.8, nightMode: nightNow
        })
      );
    }
  }

  if (battle.truffleAnim) {
    battle.truffleAnim.t += animDt;
    const t = battle.truffleAnim.t;
    let tx = enemyX, ty = enemyY, rot = 0;
    if (t < 0.45) {
      const p = t / 0.45;
      tx = playerX + (enemyX - playerX) * p;
      ty = playerY + (enemyY - playerY) * p - Math.sin(p * Math.PI) * 90;
      rot = p * 8;
    } else {
      rot = Math.sin((t - 0.45) * 18) * 0.35;
    }
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(rot);
    ctx.fillStyle = '#7F5539';
    ctx.strokeStyle = '#3B2E2A';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFE5B4';
    ctx.beginPath(); ctx.arc(-3, -3, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  for (let i = battle.particles.length - 1; i >= 0; i--) {
    const pt = battle.particles[i];
    pt.life -= animDt;
    if (pt.life <= 0) { battle.particles.splice(i, 1); continue; }
    pt.xRatio += (pt.vx * animDt) / w;
    pt.yRatio += (pt.vy * animDt) / h;
    const alpha = pt.life < 0.3 ? pt.life / 0.3 : 1;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(w * pt.xRatio, h * pt.yRatio);
    if (pt.kind === 'heart') {
      const s = pt.size * 0.08;
      ctx.scale(s, s);
      ctx.fillStyle = '#FF75A0';
      ctx.strokeStyle = '#FFFDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(-10, -4, -12, -14, -4, -14);
      ctx.bezierCurveTo(-1, -14, 0, -10, 0, -8);
      ctx.bezierCurveTo(0, -10, 1, -14, 4, -14);
      ctx.bezierCurveTo(12, -14, 10, -4, 0, 4);
      ctx.fill(); ctx.stroke();
    } else if (pt.kind === 'star') {
      const r = pt.size * 0.7;
      ctx.fillStyle = '#FFD166';
      ctx.strokeStyle = '#FFFDF8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.4); ctx.lineTo(r * 0.45, -r * 0.45);
      ctx.lineTo(r * 1.4, 0); ctx.lineTo(r * 0.45, r * 0.45);
      ctx.lineTo(0, r * 1.4); ctx.lineTo(-r * 0.45, r * 0.45);
      ctx.lineTo(-r * 1.4, 0); ctx.lineTo(-r * 0.45, -r * 0.45);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#FFD166';
      ctx.beginPath(); ctx.arc(0, 0, pt.size * 0.45, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  if (typeof updateAndDrawBattleComboVfx === 'function') {
    updateAndDrawBattleComboVfx(ctx, w, h, animDt, time);
  }

  for (let i = battle.fxQueue.length - 1; i >= 0; i--) {
    const fx = battle.fxQueue[i];
    fx.life -= animDt;
    if (fx.life <= 0) { battle.fxQueue.splice(i, 1); continue; }
    const progress = 1 - fx.life / fx.maxLife;
    const alpha = fx.life < 0.28 ? fx.life / 0.28 : 1;
    let popScale = 1;
    if (progress < 0.14) popScale = 0.4 + (progress / 0.14) * 1.05;
    else if (progress < 0.28) popScale = 1.45 - ((progress - 0.14) / 0.14) * 0.45;
    const fontSize = fx.kind === 'combo' ? 25 : fx.kind === 'crit' ? 23 : 16;
    const px = w * fx.xRatio;
    const py = h * fx.yRatio - Math.sin(Math.min(1, progress * 1.4) * Math.PI * 0.5) * 30;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(px, py);
    ctx.scale(popScale, popScale);
    ctx.font = `900 ${fontSize}px "PingFang TC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = fx.kind === 'combo' || fx.kind === 'crit' ? '#3B2E2A' : '#FFFDF8';
    ctx.lineWidth = fx.kind === 'combo' ? 6 : 5;
    ctx.strokeText(fx.text, 0, 0);
    ctx.fillStyle = fx.color;
    ctx.fillText(fx.text, 0, 0);
    ctx.restore();
  }

  if (battle.fullscreenVfx) {
    const vfx = battle.fullscreenVfx;
    vfx.timer -= animDt;
    if (vfx.timer <= 0) {
      battle.fullscreenVfx = null;
    } else {
      const pRatio = 1 - vfx.timer / vfx.maxTimer;
      const fade = vfx.timer < 0.35 ? vfx.timer / 0.35 : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      if (vfx.kind === 'meteors') {
        const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
        bgGrad.addColorStop(0, 'rgba(32, 16, 68, 0.42)');
        bgGrad.addColorStop(1, 'rgba(255, 180, 225, 0.14)');
        ctx.fillStyle = bgGrad;
        ctx.fillRect(0, 0, w, h);
        vfx.particles.forEach(m => {
          m.x += m.vx * animDt;
          m.y += m.vy * animDt;
          const mx = m.x * w;
          const my = m.y * h;
          ctx.strokeStyle = m.color;
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(mx - m.vx * m.len, my - m.vy * m.len);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(mx, my, 3.6, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (vfx.kind === 'rainbowHearts') {
        const ringCols = ['rgba(255,140,180,0.65)', 'rgba(255,215,110,0.65)', 'rgba(130,235,215,0.65)', 'rgba(180,150,255,0.65)'];
        ringCols.forEach((c, idx) => {
          ctx.strokeStyle = c;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.52, (pRatio * 220) + idx * 18, 0, Math.PI * 2);
          ctx.stroke();
        });
        vfx.particles.forEach(pt => {
          pt.y += pt.vy * animDt;
          const px = pt.x * w + Math.sin(time * 4 + pt.phase) * 8;
          const py = pt.y * h;
          ctx.save();
          ctx.translate(px, py);
          ctx.scale(pt.size * 0.08, pt.size * 0.08);
          ctx.fillStyle = '#FF75A0';
          ctx.beginPath();
          ctx.moveTo(0, 4);
          ctx.bezierCurveTo(-10, -4, -12, -14, -4, -14);
          ctx.bezierCurveTo(-1, -14, 0, -10, 0, -8);
          ctx.bezierCurveTo(0, -10, 1, -14, 4, -14);
          ctx.bezierCurveTo(12, -14, 10, -4, 0, 4);
          ctx.fill();
          ctx.restore();
        });
      } else if (vfx.kind === 'sakuraStorm') {
        ctx.fillStyle = 'rgba(255, 190, 220, 0.25)';
        ctx.fillRect(0, 0, w, h);
        vfx.particles.forEach(s => {
          s.x += s.vx * animDt;
          s.y += s.vy * animDt;
          s.rot += animDt * 4;
          if (s.x < -0.05) s.x = 1.05;
          if (s.y > 1.05) s.y = -0.05;
          ctx.save();
          ctx.translate(s.x * w, s.y * h);
          ctx.rotate(s.rot);
          ctx.fillStyle = '#FF9ECA';
          ctx.beginPath();
          ctx.ellipse(0, 0, s.size * 1.4, s.size * 0.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
      }
      ctx.restore();
    }
  }

  ctx.restore();
}



/* 9.1 牧場家具與牧場舞台繪製 */

function drawRanchFurniture(ctx, w, h, time, nightNow) {
  const placed = state.ranchFurniturePlaced || [];
  placed.forEach(fid => {
    const f = RANCH_FURNITURE_DB[fid];
    if (!f) return;
    const fx = f.xRatio * w;
    const fy = f.yRatio * h;

    ctx.save();
    if (fid === 'pond') {
      ctx.fillStyle = '#8B897E';
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(fx, fy + 4, 34, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const waterGrad = ctx.createRadialGradient(fx - 6, fy, 4, fx, fy + 3, 30);
      waterGrad.addColorStop(0, nightNow ? '#5BC0E8' : '#96E8FF');
      waterGrad.addColorStop(1, nightNow ? '#2B6E90' : '#4BA8D4');
      ctx.fillStyle = waterGrad;
      ctx.beginPath();
      ctx.ellipse(fx, fy + 3, 28, 11.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.4;
      const rPulse = 10 + ((time * 12) % 14);
      ctx.beginPath();
      ctx.ellipse(fx, fy + 3, rPulse, rPulse * 0.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (fid === 'trampoline') {
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2;
      [-20, 0, 20].forEach(lx => {
        ctx.beginPath();
        ctx.moveTo(fx + lx, fy + 4);
        ctx.lineTo(fx + lx, fy + 14);
        ctx.stroke();
      });
      ctx.fillStyle = '#FF7B54';
      ctx.beginPath();
      ctx.ellipse(fx, fy + 2, 28, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFE484';
      ctx.beginPath();
      ctx.ellipse(fx, fy + 1, 21, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (fid === 'campfire') {
      const glow = ctx.createRadialGradient(fx, fy - 4, 4, fx, fy - 4, 38);
      glow.addColorStop(0, 'rgba(255, 180, 75, 0.45)');
      glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(fx, fy - 4, 38, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 1.8;
      ctx.fillStyle = '#8C5E3C';
      ctx.beginPath(); ctx.roundRect(fx - 14, fy + 1, 28, 6, 3); ctx.fill(); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        ctx.fillStyle = '#9A948A';
        ctx.beginPath();
        ctx.arc(fx + Math.cos(ang) * 15, fy + 4 + Math.sin(ang) * 5, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      const flicker = Math.sin(time * 12) * 2.5;
      ctx.fillStyle = '#FF6F3C';
      ctx.beginPath();
      ctx.moveTo(fx - 9, fy + 2);
      ctx.quadraticCurveTo(fx - 10, fy - 14, fx + flicker * 0.4, fy - 20 - flicker * 0.5);
      ctx.quadraticCurveTo(fx + 10, fy - 14, fx + 9, fy + 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#FFD95A';
      ctx.beginPath();
      ctx.moveTo(fx - 5, fy + 2);
      ctx.quadraticCurveTo(fx - 4, fy - 9, fx + flicker * 0.25, fy - 13);
      ctx.quadraticCurveTo(fx + 4, fy - 9, fx + 5, fy + 2);
      ctx.closePath();
      ctx.fill();
    } else if (fid === 'truffle_pillow') {
      ctx.fillStyle = 'rgba(59, 46, 42, 0.16)';
      ctx.beginPath();
      ctx.ellipse(fx, fy + 11, 28, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2;
      ctx.fillStyle = '#B87A4E';
      ctx.beginPath();
      ctx.ellipse(fx, fy + 2, 26, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#FFF3DF';
      ctx.beginPath();
      ctx.ellipse(fx - 5, fy - 1, 7, 4, -0.2, 0, Math.PI * 2);
      ctx.ellipse(fx + 8, fy + 3, 5, 3, 0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (fid === 'golden_trophy') {
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2;
      ctx.fillStyle = '#8C5E3C';
      ctx.beginPath(); ctx.roundRect(fx - 13, fy + 2, 26, 10, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.moveTo(fx - 10, fy - 16);
      ctx.lineTo(fx + 10, fy - 16);
      ctx.quadraticCurveTo(fx + 9, fy - 3, fx + 3, fy - 1);
      ctx.lineTo(fx + 4, fy + 2);
      ctx.lineTo(fx - 4, fy + 2);
      ctx.lineTo(fx - 3, fy - 1);
      ctx.quadraticCurveTo(fx - 9, fy - 3, fx - 10, fy - 16);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      const spk = 0.4 + 0.6 * Math.abs(Math.sin(time * 5));
      ctx.fillStyle = `rgba(255, 250, 190, ${spk})`;
      ctx.beginPath(); ctx.arc(fx + 5, fy - 12, 2.5, 0, Math.PI * 2); ctx.fill();
    } else if (fid === 'grandma_teapot') {
      // 梅婆贈送：暖心花茶木桌＋冒熱氣紅茶壺
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 1.9;
      ctx.fillStyle = '#9C6B3B';
      ctx.fillRect(fx - 3, fy + 2, 6, 12);
      ctx.fillStyle = '#E8C59B';
      ctx.beginPath(); ctx.ellipse(fx, fy + 1, 20, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF7EB';
      ctx.beginPath(); ctx.ellipse(fx, fy, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#E57A6B';
      ctx.beginPath(); ctx.arc(fx - 2, fy - 5, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      const steam = (time * 0.8) % 1;
      ctx.strokeStyle = `rgba(255, 255, 255, ${0.85 - steam * 0.7})`;
      ctx.beginPath(); ctx.moveTo(fx - 2, fy - 12 - steam * 8); ctx.lineTo(fx, fy - 18 - steam * 8); ctx.stroke();
    } else if (fid === 'painter_easel') {
      // 小彩贈送：木頭畫架與極光溫泉寫生畫布
      ctx.strokeStyle = '#4A352F';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fx - 12, fy + 14); ctx.lineTo(fx, fy - 18); ctx.lineTo(fx + 12, fy + 14);
      ctx.stroke();
      ctx.fillStyle = '#FFFDF8';
      ctx.beginPath(); ctx.roundRect(fx - 11, fy - 14, 22, 18, 3); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#72EFDD';
      ctx.fillRect(fx - 8, fy - 11, 16, 6);
      ctx.fillStyle = '#FF9EBB';
      ctx.beginPath(); ctx.arc(fx - 2, fy - 2, 3.2, 0, Math.PI * 2); ctx.fill();
    } else if (fid === 'aurora_lantern') {
      // 蒼風贈送：極光許願提燈
      const glow = ctx.createRadialGradient(fx, fy - 6, 2, fx, fy - 6, 30);
      glow.addColorStop(0, 'rgba(114, 239, 221, 0.55)');
      glow.addColorStop(0.6, 'rgba(140, 175, 255, 0.25)');
      glow.addColorStop(1, 'rgba(114, 239, 221, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(fx, fy - 6, 30, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#2B4C5E';
      ctx.lineWidth = 2;
      ctx.fillStyle = '#80FFDB';
      ctx.beginPath(); ctx.roundRect(fx - 7, fy - 14, 14, 18, 4); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#3A748F';
      ctx.beginPath(); ctx.moveTo(fx - 10, fy - 14); ctx.lineTo(fx, fy - 21); ctx.lineTo(fx + 10, fy - 14); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  });
}


function updateAndDrawRanch(dt, time) {
  const rect = ranchCanvas.getBoundingClientRect();
  const w = rect.width || 360;
  const h = rect.height || 220;
  const nightNow = isNightMode();
  const ctx = ranchCtx;

  ctx.clearRect(0, 0, w, h);

  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.42);
  if (nightNow) {
    sky.addColorStop(0, '#1D224E');
    sky.addColorStop(1, '#3B4278');
  } else {
    sky.addColorStop(0, '#CBEBF7');
    sky.addColorStop(1, '#EFF8E5');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.44);

  ctx.fillStyle = nightNow ? '#4F7A54' : '#9ED682';
  ctx.fillRect(0, h * 0.40, w, h * 0.60);

  if (nightNow) {
    ctx.fillStyle = '#FFF5C4';
    ctx.beginPath(); ctx.arc(w * 0.85, h * 0.16, 11, 0, Math.PI * 2); ctx.fill();
  }

  ctx.save();
  ctx.strokeStyle = '#4A352F';
  ctx.lineWidth = 2.4;
  ctx.fillStyle = '#FFF3DF';
  ctx.beginPath(); ctx.roundRect(w * 0.12, h * 0.22, 62, 42, 6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#E56343';
  ctx.beginPath(); ctx.moveTo(w * 0.10, h * 0.24); ctx.lineTo(w * 0.12 + 31, h * 0.06); ctx.lineTo(w * 0.14 + 62, h * 0.24); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8B5A2B';
  ctx.beginPath(); ctx.roundRect(w * 0.12 + 22, h * 0.22 + 18, 18, 24, 4); ctx.fill(); ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = '#5C3D28';
  ctx.lineWidth = 1.8;
  ctx.fillStyle = '#C68B59';
  ctx.fillRect(10, h * 0.42, w - 20, 6);
  ctx.strokeRect(10, h * 0.42, w - 20, 6);
  for (let px = 16; px < w - 16; px += 34) {
    ctx.fillStyle = '#A47148';
    ctx.fillRect(px, h * 0.38, 8, 18);
    ctx.strokeRect(px, h * 0.38, 8, 18);
  }
  ctx.restore();

  drawRanchFurniture(ctx, w, h, time, nightNow);

  // v4.0 遠征中於牧場天空繪製漂浮熱氣球
  if (state.expedition) {
    const expDone = Date.now() >= state.expedition.endTime;
    const bx = w * 0.72 + Math.sin(time * 0.9) * 16;
    const by = h * 0.19 + Math.cos(time * 1.4) * 5;
    ctx.save();
    ctx.strokeStyle = '#4A352F';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(bx - 7, by + 11); ctx.lineTo(bx - 4, by + 20);
    ctx.moveTo(bx + 7, by + 11); ctx.lineTo(bx + 4, by + 20);
    ctx.stroke();
    ctx.fillStyle = '#A47148';
    ctx.beginPath(); ctx.roundRect(bx - 6, by + 19, 12, 8, 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = expDone ? '#FFD166' : '#FF7B54';
    ctx.beginPath(); ctx.ellipse(bx, by, 14, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFF3B0';
    ctx.beginPath(); ctx.ellipse(bx, by, 5.5, 14.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = 'bold 10.5px "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    const bTag = expDone ? '🎁 可領取！' : '🎈 遠征中';
    const btw = ctx.measureText(bTag).width + 10;
    ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
    ctx.beginPath(); ctx.roundRect(bx - btw / 2, by - 31, btw, 15, 5); ctx.fill();
    ctx.fillStyle = expDone ? '#B85000' : '#2C5E8A';
    ctx.fillText(bTag, bx, by - 20);
    ctx.restore();
  }

  if (ranchActors.length === 0) {
    ctx.fillStyle = nightNow ? 'rgba(255,253,248,0.85)' : 'rgba(59,46,42,0.58)';
    ctx.font = '700 13px "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('牧場裡目前空空的，去野外收服更多夥伴吧！', w * 0.5, h * 0.72);
  }

  const placedFurn = state.ranchFurniturePlaced || [];
  ranchActors.forEach((a, idx) => {
    if (a.jumpTimer > 0) a.jumpTimer = Math.max(0, a.jumpTimer - dt);
    const dx = a.targetXRatio - a.xRatio;
    const dy = a.targetYRatio - a.yRatio;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.01) {
      a.activeFurnId = null;
      const spd = 0.09;
      a.xRatio += (dx / dist) * spd * dt;
      a.yRatio += (dy / dist) * spd * dt;
      if (Math.abs(dx) > 0.002) a.facing = dx > 0 ? 1 : -1;
    } else {
      a.activeFurnId = a.targetFurnId || null;
      a.waitTimer -= dt;
      if (a.activeFurnId === 'truffle_pillow') {
        a.furnHeartTimer = (a.furnHeartTimer || 0) - dt;
        if (a.furnHeartTimer <= 0) {
          a.furnHeartTimer = 1.25;
          ranchHearts.push({
            x: a.xRatio * w + (Math.random() - 0.5) * 18,
            y: a.yRatio * h - 18,
            vy: -20,
            life: 0.95
          });
        }
      }
      if (a.waitTimer <= 0) {
        a.activeFurnId = null;
        if (placedFurn.length > 0 && Math.random() < 0.65) {
          const pickId = placedFurn[Math.floor(Math.random() * placedFurn.length)];
          const f = RANCH_FURNITURE_DB[pickId];
          if (f) {
            a.targetFurnId = pickId;
            a.targetXRatio = pickId === 'campfire' ? f.xRatio + (idx % 2 === 0 ? -0.07 : 0.07) : f.xRatio;
            a.targetYRatio = pickId === 'campfire' ? f.yRatio + 0.06 : f.yRatio - 0.01;
            a.waitTimer = 2.8 + Math.random() * 2.2;
          }
        } else {
          a.targetFurnId = null;
          a.targetXRatio = 0.14 + Math.random() * 0.72;
          a.targetYRatio = 0.55 + Math.random() * 0.32;
          a.waitTimer = 1.6 + Math.random() * 2.2;
        }
      }
    }

    let extraY = a.jumpTimer > 0 ? Math.sin((a.jumpTimer / 0.52) * Math.PI) * 18 : 0;
    let happyPet = false;
    if (a.activeFurnId === 'trampoline') {
      extraY += Math.abs(Math.sin(time * 5.2 + idx * 0.9)) * 26;
      happyPet = true;
    } else if (a.activeFurnId === 'pond') {
      extraY += Math.sin(time * 4.5 + idx) * 2.5;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.6;
      const spl = 14 + ((time * 18 + idx * 5) % 10);
      ctx.beginPath();
      ctx.ellipse(a.xRatio * w, a.yRatio * h + 10, spl, spl * 0.38, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (a.activeFurnId === 'truffle_pillow') {
      happyPet = true;
    }

    drawPiggy(ctx, a.pig.speciesId, a.xRatio * w, a.yRatio * h - extraY, 0.76, getPigRenderOpts(a.pig, {
      time, facing: a.facing, phase: idx * 1.1, nightMode: nightNow, happyPet
    }));
  });

  for (let i = ranchHearts.length - 1; i >= 0; i--) {
    const ht = ranchHearts[i];
    ht.life -= dt;
    ht.y += ht.vy * dt;
    if (ht.life <= 0) { ranchHearts.splice(i, 1); continue; }
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, ht.life));
    ctx.font = '15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🩷', ht.x, ht.y);
    ctx.restore();
  }
}



/* 9.6 特寫撫摸舞台繪製 */

function updateAndDrawPetting(dt, time) {
  if (!pettingCanvas || !pettingCtx) return;
  const pig = findPiggyByUid(activePettingUid);
  if (!pig) return;

  const rect = pettingCanvas.getBoundingClientRect();
  const w = rect.width || 360;
  const h = rect.height || 400;
  const ctx = pettingCtx;
  const nightNow = isNightMode();

  if (petHappyTimer > 0) petHappyTimer = Math.max(0, petHappyTimer - dt);

  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.56;
  const glow = ctx.createRadialGradient(cx, cy - 10, 24, cx, cy - 10, Math.min(w, h) * 0.45);
  glow.addColorStop(0, petHappyTimer > 0 ? 'rgba(255, 192, 218, 0.72)' : 'rgba(255, 244, 214, 0.78)');
  glow.addColorStop(1, 'rgba(255, 244, 214, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy - 10, Math.min(w, h) * 0.45, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.fillStyle = '#B7E29B';
  ctx.strokeStyle = '#4A352F';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 72, Math.min(130, w * 0.34), 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  const scale = Math.max(2.3, Math.min(3.1, Math.min(w, h) / 135));
  drawPiggy(ctx, pig.speciesId, cx, cy, scale, getPigRenderOpts(pig, {
    time,
    facing: 1,
    phase: 0.2,
    nightMode: nightNow,
    happyPet: petHappyTimer > 0
  }));

  for (let i = petHearts.length - 1; i >= 0; i--) {
    const ht = petHearts[i];
    ht.life -= dt;
    if (ht.life <= 0) { petHearts.splice(i, 1); continue; }
    ht.x += ht.vx * dt;
    ht.y += ht.vy * dt;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, ht.life * 1.2));
    ctx.font = `${Math.round(ht.size)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('🩷', ht.x, ht.y);
    ctx.restore();
  }
}



/* 9.10 拍立得相框繪製 */

function drawPolaroidFrame(canvas, photo) {
  if (!canvas || !photo) return;
  const size = 150;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(size * dpr);
  canvas.height = Math.round(size * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const night = isNightMode();
  const sky = ctx.createLinearGradient(0, 0, 0, size * 0.58);
  sky.addColorStop(0, night ? '#272E62' : '#BFE6FA');
  sky.addColorStop(1, night ? '#48548C' : '#EEF8DF');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, size, size * 0.62);

  ctx.fillStyle = night ? '#4A7250' : '#96CE7B';
  ctx.fillRect(0, size * 0.58, size, size * 0.42);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.beginPath(); ctx.ellipse(34, 28, 18, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(116, 22, 16, 7, 0, 0, Math.PI * 2); ctx.fill();

  drawPiggy(ctx, photo.speciesId, size * 0.5, size * 0.56, 1.48, {
    isShiny: Boolean(photo.isShiny),
    facing: 1,
    time: 1.2,
    nightMode: night,
    specialAction: photo.specialAction || null
  });
}



/* 9.12A 森林障礙賽跑舞台繪製 */

function drawRaceScene(time) {
  if (!raceCanvas || !raceCtx) return;
  const rect = raceCanvas.getBoundingClientRect();
  const w = rect.width || 340;
  const h = rect.height || 180;
  const ctx = raceCtx;
  // 繪製橫向捲軸賽道
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#D7F1FF';
  ctx.fillRect(0, 0, w, h * 0.25);
  ctx.fillStyle = '#97D27D';
  ctx.fillRect(0, h * 0.22, w, h * 0.78);

  const playerX = raceState.racers[0]?.x || 24;
  const camX = Math.max(0, Math.min(raceState.trackLength - w + 90, playerX - w * 0.28));

  const laneH = (h - h * 0.26) / 4;
  for (let i = 0; i < 4; i++) {
    const ly = h * 0.24 + i * laneH;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 244, 214, 0.45)' : 'rgba(255, 232, 186, 0.32)';
    ctx.fillRect(0, ly, w, laneH - 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, ly + laneH - 1); ctx.lineTo(w, ly + laneH - 1); ctx.stroke();
  }

  // 終點線
  const finishScreenX = raceState.trackLength - camX;
  if (finishScreenX >= -20 && finishScreenX <= w + 20) {
    for (let ry = h * 0.24; ry < h; ry += 10) {
      ctx.fillStyle = Math.floor(ry / 10) % 2 === 0 ? '#2D2522' : '#FFFFFF';
      ctx.fillRect(finishScreenX, ry, 8, 10);
    }
  }

  // 賽道障礙與加速草地
  raceState.obstacles.forEach(obs => {
    const sx = obs.x - camX;
    if (sx < -40 || sx > w + 40) return;
    for (let i = 0; i < 4; i++) {
      const cy = h * 0.24 + i * laneH + laneH * 0.54;
      if (obs.type === 'boost') {
        ctx.fillStyle = 'rgba(72, 205, 112, 0.85)';
        ctx.beginPath(); ctx.ellipse(sx, cy + 5, 16, 7, 0, 0, Math.PI * 2); ctx.fill();
      } else if (obs.type === 'mud') {
        ctx.fillStyle = 'rgba(130, 86, 52, 0.88)';
        ctx.beginPath(); ctx.ellipse(sx, cy + 5, 15, 7, 0, 0, Math.PI * 2); ctx.fill();
      } else if (obs.type === 'hurdle') {
        ctx.fillStyle = '#B87B49';
        ctx.strokeStyle = '#4A352F';
        ctx.lineWidth = 1.5;
        ctx.fillRect(sx - 4, cy - 10, 8, 18);
        ctx.strokeRect(sx - 4, cy - 10, 8, 18);
      }
    }
  });

  // 繪製跑者
  raceState.racers.forEach(r => {
    const sx = r.x - camX;
    const sy = h * 0.24 + r.lane * laneH + laneH * 0.50;
    const hop = r.jumpTimer > 0 ? Math.sin((r.jumpTimer / 0.42) * Math.PI) * 16 : Math.abs(Math.sin(time * 12 + r.lane)) * 3;
    drawPiggy(ctx, r.speciesId, sx, sy - hop, r.isPlayer ? 0.60 : 0.56, {
      ...r.renderOpts,
      time,
      facing: 1,
      phase: r.lane * 0.9
    });
    if (r.isPlayer) {
      ctx.fillStyle = '#E56343';
      ctx.font = 'bold 10px "PingFang TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('YOU', sx, sy - 24 - hop);
    }
  });
}


/* 9.12B 雙打 2v2 競技場舞台繪製 */

function updateAndDrawArena(dt, time) {
  if (!arenaCanvas || !arenaCtx) return;
  const rect = arenaCanvas.getBoundingClientRect();
  const w = rect.width || 360;
  const h = rect.height || 300;
  const ctx = arenaCtx;
  ctx.clearRect(0, 0, w, h);

  let shakeX = 0, shakeY = 0;
  if (arenaState.shakeTime > 0) {
    arenaState.shakeTime = Math.max(0, arenaState.shakeTime - dt);
    const mag = (arenaState.shakeIntensity || 6) * (arenaState.shakeTime / 0.35);
    shakeX = (Math.random() - 0.5) * 2 * Math.min(arenaState.shakeIntensity || 8, mag);
    shakeY = (Math.random() - 0.5) * 2 * Math.min(arenaState.shakeIntensity || 8, mag);
    if (arenaState.shakeTime <= 0) arenaState.shakeIntensity = 0;
  }
  ctx.save();
  ctx.translate(shakeX, shakeY);

  const night = isNightMode();
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, night ? '#1E244D' : '#D2EEFF');
  bg.addColorStop(0.55, night ? '#384276' : '#F4FAE8');
  bg.addColorStop(1, night ? '#486E4E' : '#96CD7E');
  ctx.fillStyle = bg;
  ctx.fillRect(-16, -16, w + 32, h + 32);

  // 繪製競技場地板光圈
  const drawPad = (px, py, rw, rh, col) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(px, py, rw, rh, 0, 0, Math.PI * 2); ctx.fill();
  };
  drawPad(w * 0.28, h * 0.72, 92, 28, 'rgba(255, 240, 195, 0.55)');
  drawPad(w * 0.72, h * 0.36, 92, 28, 'rgba(255, 224, 210, 0.55)');

  // 繪製兩位敵人（右上方）
  const enemySlots = [ { x: 0.62, y: 0.32 }, { x: 0.80, y: 0.40 } ];
  arenaState.enemies.forEach((en, idx) => {
    if (en.hp <= 0) return;
    if (en.lunge > 0) en.lunge = Math.max(0, en.lunge - dt * 3.5);
    const pos = enemySlots[idx] || enemySlots[0];
    const ex = pos.x * w - en.lunge * 18;
    const ey = pos.y * h + en.lunge * 10;
    drawPiggy(ctx, en.speciesId, ex, ey, 1.02, {
      ...en.renderOpts, time, facing: -1, phase: idx * 1.1
    });
  });

  // 繪製我方兩隻夥伴（左下方）
  const allySlots = [ { x: 0.20, y: 0.64 }, { x: 0.38, y: 0.72 } ];
  arenaState.allies.forEach((al, idx) => {
    if (al.hp <= 0) return;
    if (al.lunge > 0) al.lunge = Math.max(0, al.lunge - dt * 3.5);
    const pos = allySlots[idx] || allySlots[0];
    const ax = pos.x * w + al.lunge * 18;
    const ay = pos.y * h - al.lunge * 10;
    drawPiggy(ctx, al.speciesId, ax, ay, 1.12, {
      ...al.renderOpts, time, facing: 1, phase: idx * 1.3
    });
  });

  if (typeof updateAndDrawArenaComboVfx === 'function') {
    updateAndDrawArenaComboVfx(ctx, w, h, dt, time);
  }

  // 傷害飄字
  for (let i = arenaState.effects.length - 1; i >= 0; i--) {
    const ef = arenaState.effects[i];
    ef.life -= dt;
    if (ef.life <= 0) { arenaState.effects.splice(i, 1); continue; }
    ctx.save();
    ctx.globalAlpha = Math.min(1, ef.life * 1.4);
    ctx.font = '900 18px "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    const tx = ef.xRatio * w;
    const ty = ef.yRatio * h - (1 - ef.life) * 26;
    ctx.strokeText(ef.text, tx, ty);
    ctx.fillStyle = ef.color;
    ctx.fillText(ef.text, tx, ty);
    ctx.restore();
  }
  ctx.restore();
}



/* 10.1 標題畫面繪製 */

function updateAndDrawTitle(time) {
  const rect = titleCanvas.getBoundingClientRect();
  const w = rect.width;
  const h = rect.height;
  if (w <= 0 || h <= 0) return;

  const night = isNightMode();
  const ctx = titleCtx;
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.54;

  const halo = ctx.createRadialGradient(cx, cy - 12, 16, cx, cy - 12, Math.min(w, h) * 0.46);
  if (night) {
    halo.addColorStop(0, 'rgba(180, 196, 255, 0.35)');
    halo.addColorStop(0.55, 'rgba(110, 130, 220, 0.16)');
    halo.addColorStop(1, 'rgba(110, 130, 220, 0)');
  } else {
    halo.addColorStop(0, 'rgba(255, 250, 224, 0.95)');
    halo.addColorStop(0.55, 'rgba(255, 224, 194, 0.45)');
    halo.addColorStop(1, 'rgba(255, 224, 194, 0)');
  }
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(cx, cy - 12, Math.min(w, h) * 0.46, 0, Math.PI * 2); ctx.fill();

  if (night) {
    ctx.fillStyle = '#FFF5C4';
    ctx.beginPath(); ctx.arc(w * 0.80, h * 0.18, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#24295A';
    ctx.beginPath(); ctx.arc(w * 0.83, h * 0.165, 12, 0, Math.PI * 2); ctx.fill();
  }

  ctx.save();
  ctx.fillStyle = night ? '#4F7A54' : '#9AD286';
  ctx.strokeStyle = '#4A352F';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(cx, cy + 56, w * 0.36, 30, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  const flowers = [
    { x: cx - 72, y: cy + 52, c: '#FFF5B8' },
    { x: cx + 68, y: cy + 48, c: '#FF9EBB' },
    { x: cx - 44, y: cy + 68, c: '#FFFFFF' },
    { x: cx + 42, y: cy + 67, c: '#FFF5B8' }
  ];
  flowers.forEach(f => {
    ctx.fillStyle = f.c;
    ctx.beginPath(); ctx.arc(f.x, f.y, 4.5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();

  const lead = getLeadPiggy();
  const mascotSpecies = lead ? lead.speciesId : 'mushroom';
  drawPiggy(ctx, mascotSpecies, cx, cy - 4, 2.05, getPigRenderOpts(lead, {
    time, facing: 1, phase: 0.4, nightMode: night
  }));

  for (let i = 0; i < 6; i++) {
    const angle = time * 0.7 + (i * Math.PI * 2) / 6;
    const sx = cx + Math.cos(angle) * (w * 0.34);
    const sy = cy - 16 + Math.sin(angle * 1.5) * 44;
    const twinkle = 0.45 + 0.55 * Math.sin(time * 3.5 + i);
    ctx.save();
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = i % 2 === 0 ? '#FFE27A' : '#FFB5C5';
    ctx.beginPath(); ctx.arc(sx, sy, 3.2 + twinkle * 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}



/* 9.12 湖畔尋寶舞台繪製 */

function drawFishingScene(time) {
  if (!fishingCanvas || !fishingCtx) return;
  const rect = fishingCanvas.getBoundingClientRect();
  const w = rect.width || 340;
  const h = rect.height || 210;
  const ctx = fishingCtx;
  ctx.clearRect(0, 0, w, h);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  if (fishingState.waterType === 'snow') {
    grad.addColorStop(0, '#5FA8D3');
    grad.addColorStop(1, '#1B4965');
  } else {
    grad.addColorStop(0, '#2C538A');
    grad.addColorStop(1, '#14264C');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // 水面微光與水底結晶倒影
  for (let i = 0; i < 4; i++) {
    const fx = ((time * (22 + i * 7) + i * 95) % (w + 60)) - 30;
    const fy = h * (0.45 + (i % 3) * 0.16) + Math.sin(time * 2 + i) * 5;
    ctx.fillStyle = 'rgba(130, 225, 255, 0.24)';
    ctx.beginPath(); ctx.ellipse(fx, fy, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
  }

  const bx = w * 0.5;
  const by = h * 0.58 + (fishingState.phase === 'bite' ? 11 + Math.sin(time * 26) * 4 : Math.sin(time * 3.5) * 3);

  // 尋寶線
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(w * 0.12, h * 0.08);
  ctx.quadraticCurveTo(w * 0.34, h * 0.26, bx, by - 8);
  ctx.stroke();

  // 水波紋
  fishingState.ripples.forEach(rp => {
    ctx.strokeStyle = `rgba(215, 250, 255, ${Math.max(0, rp.alpha)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(bx, h * 0.60, rp.r, rp.r * 0.42, 0, 0, Math.PI * 2); ctx.stroke();
  });

  // 可愛紅白浮標
  if (fishingState.phase !== 'idle') {
    ctx.save();
    ctx.strokeStyle = '#3B2E2A';
    ctx.lineWidth = 2;
    ctx.fillStyle = '#E5484D';
    ctx.beginPath(); ctx.arc(bx, by - 4, 8, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#FFFDF8';
    ctx.beginPath(); ctx.arc(bx, by - 4, 8, 0, Math.PI); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // 感應到大驚嘆號
  if (fishingState.phase === 'bite') {
    ctx.save();
    const pop = 1 + Math.sin(time * 22) * 0.1;
    ctx.translate(bx, by - 36);
    ctx.scale(pop, pop);
    ctx.fillStyle = '#FFD166';
    ctx.strokeStyle = '#4A352F';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#C92A2A';
    ctx.font = '900 22px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('！', 0, 1);
    ctx.restore();
  }

  // 若剛撈到寶物顯示大圖示
  if (fishingState.phase === 'result' && fishingState.lastCatch) {
    ctx.save();
    const bounce = Math.abs(Math.sin(time * 4)) * 6;
    ctx.fillStyle = 'rgba(255, 253, 248, 0.92)';
    ctx.strokeStyle = '#4A352F';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(w * 0.5, h * 0.36 - bounce, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = '32px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(fishingState.lastCatch.icon, w * 0.5, h * 0.36 - bounce + 2);
    ctx.restore();
  }
}


/* 9.13 節奏料理音遊舞台繪製 */

function drawRhythmScene(time) {
  if (!rhythmCanvas || !rhythmCtx) return;
  const rect = rhythmCanvas.getBoundingClientRect();
  const w = rect.width || 340;
  const h = rect.height || 230;
  const ctx = rhythmCtx;
  ctx.clearRect(0, 0, w, h);

  // 溫馨廚房背景＋中央料理大鍋
  const cx = w * 0.56;
  const cy = h * 0.56;
  const beatBounce = Math.abs(Math.sin((rhythmGame.elapsed / rhythmGame.beatInterval) * Math.PI)) * 6;

  // 可愛小豬跟著節拍在鍋旁搖擺
  const targetPig = findPiggyByUid(selectedKitchenPigUid) || getLeadPiggy();
  if (targetPig) {
    const swayAngle = Math.sin((rhythmGame.elapsed / rhythmGame.beatInterval) * Math.PI) * 0.14;
    ctx.save();
    ctx.translate(w * 0.22, h * 0.65 - beatBounce * 0.8);
    ctx.rotate(swayAngle);
    drawPiggy(ctx, targetPig.speciesId, 0, 0, 0.92, getPigRenderOpts(targetPig, { time, facing: 1 }));
    ctx.restore();
  }

  // 鍋子與灶火
  ctx.save();
  ctx.fillStyle = '#FF6F3C';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 44, 28 + beatBounce * 0.6, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#52423C';
  ctx.strokeStyle = '#2B201C';
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.roundRect(cx - 42, cy - 2, 84, 42, [8, 8, 22, 22]); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFE082';
  ctx.beginPath(); ctx.ellipse(cx, cy - 2, 38, 11, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // 中央鍋鏟判定圓圈
  ctx.strokeStyle = '#E56343';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy - 24, 26, 0, Math.PI * 2); ctx.stroke();
  ctx.font = '24px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('🍳', cx, cy - 23);

  // 縮放節拍音符圓圈
  rhythmGame.notes.forEach(n => {
    if (n.judged) return;
    if (rhythmGame.elapsed < n.spawnTime) return;
    const progress = (rhythmGame.elapsed - n.spawnTime) / (n.hitTime - n.spawnTime);
    const radius = Math.max(12, 26 + (1 - progress) * 70);
    ctx.strokeStyle = progress > 0.82 ? '#FF4D6D' : '#FFB703';
    ctx.lineWidth = 3.5;
    ctx.globalAlpha = Math.min(1, progress * 1.4);
    ctx.beginPath(); ctx.arc(cx, cy - 24, radius, 0, Math.PI * 2); ctx.stroke();
  });
  ctx.globalAlpha = 1;

  // 浮動判定字
  rhythmGame.popTexts.forEach(pt => {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = Math.min(1, pt.life * 1.6);
    ctx.font = '900 18px "PingFang TC", sans-serif';
    ctx.fillText(pt.text, cx, cy - 66 - (0.7 - pt.life) * 28);
  });
  ctx.restore();
}


/* 9.14 全自動生態缸 / 桌面觀賞模式 */

/* -------------------------------------------------------------------------
   9.14 v5.0「全自動生態缸 / 桌面掛機模式」（Cozy Desk Companion Mode）
   ------------------------------------------------------------------------- */
let deskMode = false;
const deskDiorama = {
  giftTimer: 7.0,
  activeGift: null, // { id, icon, label, qty, bornAt }
  berryArcTimer: 2.5,
  berryToss: null,  // { t, duration }
  pigEatJump: 0
};

const DESK_GIFT_POOL = [
  { key: 'wildTruffles',  icon: '🌰', label: '野生松露', qty: 1 },
  { key: 'sweetBerries',  icon: '🫐', label: '香甜漿果', qty: 1 },
  { key: 'apples',        icon: '🍎', label: '紅蘋果',   qty: 1 },
  { key: 'truffles',      icon: '🍙', label: '香甜松露', qty: 1 },
  { key: 'gold_truffle',  icon: '🍄', label: '黃金松露', qty: 1, isHeld: true }
];

function toggleDeskMode(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !deskMode;
  deskMode = next;
  document.body.classList.toggle('desk-mode', deskMode);
  const exitBtn = document.getElementById('btn-exit-desk-mode');
  if (exitBtn) exitBtn.classList.toggle('hidden', !deskMode);
  if (deskMode) {
    if (cameraMode && typeof toggleCameraMode === 'function') toggleCameraMode(false);
    player.path = [];
    player.targetPin = null;
    deskDiorama.giftTimer = 5.5;
    showToast('🌿 已進入【桌面生態缸觀賞模式】！小動物們會自己生活並送出驚喜禮物喔～');
  }
  updateFishingButtonVisibility();
  resizeCanvases();
}

function handleDeskCanvasTap(lx, ly, w, h) {
  if (!deskDiorama.activeGift) return;
  const gx = w * 0.5;
  const gy = h * 0.54;
  if (Math.hypot(lx - gx, ly - gy) < 54) {
    const g = deskDiorama.activeGift;
    if (g.isHeld) {
      state.bag.heldItems[g.key] = (state.bag.heldItems[g.key] || 0) + g.qty;
    } else {
      state.bag[g.key] = (state.bag[g.key] || 0) + g.qty;
    }
    deskDiorama.activeGift = null;
    deskDiorama.giftTimer = 11.0;
    SoundFX.coinGift();
    triggerHaptic([20, 20, 40]);
    updateExploreHud();
    saveGameState(true);
    showToast(`🎁 收到小夥伴推來的禮物：【${g.icon} ${g.label} ×${g.qty}】！`);
  }
}

function updateAndDrawDeskDiorama(ctx, dt, time, nightNow) {
  const vw = camera.width || 380;
  const vh = camera.height || 640;

  // 1. 樹上松鼠丟果子給小豬吃
  deskDiorama.berryArcTimer -= dt;
  if (deskDiorama.berryArcTimer <= 0 && !deskDiorama.berryToss) {
    deskDiorama.berryToss = { t: 0, duration: 1.1 };
    deskDiorama.berryArcTimer = 4.2;
  }
  if (deskDiorama.berryToss) {
    deskDiorama.berryToss.t += dt;
    if (deskDiorama.berryToss.t >= deskDiorama.berryToss.duration) {
      deskDiorama.berryToss = null;
      deskDiorama.pigEatJump = 0.65;
    }
  }
  if (deskDiorama.pigEatJump > 0) deskDiorama.pigEatJump = Math.max(0, deskDiorama.pigEatJump - dt);

  ctx.save();
  // 左側樹冠與松鼠丟果子動畫
  const treeX = Math.max(54, vw * 0.14);
  const treeY = vh * 0.30;
  ctx.fillStyle = '#7A4F2B';
  ctx.fillRect(treeX - 6, treeY + 6, 12, 42);
  ctx.fillStyle = nightNow ? '#3B6E47' : '#58B368';
  ctx.beginPath(); ctx.arc(treeX, treeY, 26, 0, Math.PI * 2); ctx.fill();
  drawPiggy(ctx, 'acornrel', treeX + 4, treeY - 12, 0.44, { time, facing: 1, phase: 0.4, nightMode: nightNow });

  const eaterX = treeX + 48;
  const eaterY = treeY + 46 - (deskDiorama.pigEatJump > 0 ? Math.sin((deskDiorama.pigEatJump / 0.65) * Math.PI) * 10 : 0);
  drawPiggy(ctx, 'mushroom', eaterX, eaterY, 0.46, { time, facing: -1, phase: 1.2, nightMode: nightNow, specialAction: deskDiorama.pigEatJump > 0 ? 'eat_berry' : null });

  if (deskDiorama.berryToss) {
    const p = deskDiorama.berryToss.t / deskDiorama.berryToss.duration;
    const bx = (treeX + 8) + (eaterX - (treeX + 8)) * p;
    const by = (treeY - 8) + (eaterY - (treeY - 8)) * p - Math.sin(p * Math.PI) * 32;
    ctx.fillStyle = '#E63946';
    ctx.beginPath(); ctx.arc(bx, by, 4.5, 0, Math.PI * 2); ctx.fill();
  }

  // 2. 水池旁仰泳發呆的水獺
  const otterX = vw * 0.80 + Math.sin(time * 0.8) * 18;
  const otterY = vh * 0.32 + Math.cos(time * 1.1) * 6;
  ctx.fillStyle = 'rgba(92, 200, 240, 0.48)';
  ctx.beginPath(); ctx.ellipse(vw * 0.80, vh * 0.34, 42, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.ellipse(otterX, otterY + 5, 16 + Math.sin(time * 3) * 3, 6, 0, 0, Math.PI * 2); ctx.stroke();
  drawPiggy(ctx, 'shellotter', otterX, otterY, 0.44, { time, facing: Math.cos(time * 0.8) >= 0 ? 1 : -1, phase: 2.1, nightMode: nightNow });

  // 3. 屋頂眨眼睛打瞌睡的星夜貓頭鷹（夜晚發光）
  const owlX = vw * 0.50;
  const owlY = Math.max(58, vh * 0.16);
  ctx.fillStyle = '#B85A42';
  ctx.strokeStyle = '#4A352F';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(owlX - 32, owlY + 14); ctx.lineTo(owlX, owlY - 4); ctx.lineTo(owlX + 32, owlY + 14); ctx.closePath(); ctx.fill(); ctx.stroke();
  drawPiggy(ctx, 'starowl', owlX, owlY - 8, 0.44, { time, facing: 1, phase: 0.7, nightMode: nightNow, specialAction: nightNow ? null : 'nap_sleep' });

  // 4. 定時把撿到的松露／果子／道具推到螢幕中央送給玩家
  if (!deskDiorama.activeGift) {
    deskDiorama.giftTimer -= dt;
    if (deskDiorama.giftTimer <= 0) {
      const picked = DESK_GIFT_POOL[Math.floor(Math.random() * DESK_GIFT_POOL.length)];
      deskDiorama.activeGift = { ...picked, bornAt: time };
    }
  } else {
    const gx = vw * 0.50;
    const gy = vh * 0.54;
    const pulse = 1 + Math.sin(time * 4.5) * 0.08;
    const g = deskDiorama.activeGift;
    drawPiggy(ctx, getLeadPiggy()?.speciesId || 'truffle', gx - 34, gy + 4, 0.52, { time, facing: 1, nightMode: nightNow });
    ctx.save();
    ctx.translate(gx, gy);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(255, 248, 205, 0.94)';
    ctx.strokeStyle = '#C98A16';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(g.icon, 0, 1);
    ctx.restore();
    ctx.fillStyle = 'rgba(45, 34, 28, 0.80)';
    ctx.beginPath(); ctx.roundRect(gx - 68, gy + 28, 136, 22, 999); ctx.fill();
    ctx.fillStyle = '#FFFDF8';
    ctx.font = 'bold 11px "PingFang TC", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`👆 點擊領取 ${g.label}`, gx, gy + 42.5);
  }
  // 5. 夜晚觀賞模式細緻螢火蟲漂浮光點（隨日夜插值平滑淡入淡出）
  const deskNightMix = typeof nightFilterBlend === 'number' ? easeSmoothDayNight(nightFilterBlend) : (nightNow ? 1 : 0);
  if (deskNightMix > 0.01) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) {
      const bx = vw * (0.12 + ((i * 37) % 78) / 100);
      const by = vh * (0.18 + ((i * 53) % 66) / 100);
      const fx = bx + Math.sin(time * (0.65 + (i % 3) * 0.2) + i * 1.3) * 18;
      const fy = by + Math.cos(time * (0.8 + (i % 4) * 0.15) + i * 0.9) * 12;
      const pulse = (0.18 + 0.82 * Math.pow(0.5 + 0.5 * Math.sin(time * (1.3 + (i % 3) * 0.3) + i * 1.5), 2.1)) * deskNightMix;
      const g = ctx.createRadialGradient(fx, fy, 1, fx, fy, 12 + pulse * 8);
      g.addColorStop(0, `rgba(235, 255, 175, ${(pulse * 0.65).toFixed(3)})`);
      g.addColorStop(0.5, `rgba(205, 255, 130, ${(pulse * 0.28).toFixed(3)})`);
      g.addColorStop(1, 'rgba(205, 255, 130, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(fx, fy, 12 + pulse * 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgba(255, 255, 232, ${((0.4 + 0.6 * (pulse / Math.max(0.01, deskNightMix))) * deskNightMix).toFixed(3)})`;
      ctx.beginPath(); ctx.arc(fx, fy, 1.3 + pulse * 0.9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}


const deskModeBtn = document.getElementById('btn-desk-mode');
if (deskModeBtn) {
  deskModeBtn.addEventListener('click', () => {
    SoundFX.tap();
    toggleDeskMode(true);
  });
}
const exitDeskModeBtn = document.getElementById('btn-exit-desk-mode');
if (exitDeskModeBtn) {
  exitDeskModeBtn.addEventListener('click', () => {
    SoundFX.tap();
    toggleDeskMode(false);
  });
}


/* 9.18 鈺鈺兔加入動畫與 Retina Canvas 尺寸適配 */

function updateAndDrawYuyubunJoin(dt, time) {
  if (!yuyubunJoinCanvas || !yuyubunJoinCtx) return;
  const rect = yuyubunJoinCanvas.getBoundingClientRect();
  const w = rect.width || 330;
  const h = rect.height || 196;
  const ctx = yuyubunJoinCtx;

  ctx.clearRect(0, 0, w, h);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#2B174D');
  bg.addColorStop(0.55, '#72316F');
  bg.addColorStop(1, '#FFD4E6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // 流星雨背景
  for (let i = 0; i < 4; i++) {
    const progress = (time * 0.65 + i * 0.27) % 1;
    const mx = w * (0.95 - progress * 0.85) + i * 24;
    const my = h * (0.05 + progress * 0.55);
    ctx.strokeStyle = 'rgba(255, 240, 175, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + 22, my - 14);
    ctx.stroke();
  }

  // 櫻花花田地景
  ctx.fillStyle = '#FFA3C8';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.94, w * 0.55, 34, 0, 0, Math.PI * 2);
  ctx.fill();

  // 星光躍出光圈
  const haloR = 54 + Math.sin(time * 4) * 5;
  const halo = ctx.createRadialGradient(w * 0.5, h * 0.52, 8, w * 0.5, h * 0.52, haloR);
  halo.addColorStop(0, 'rgba(255, 250, 230, 0.92)');
  halo.addColorStop(0.6, 'rgba(255, 195, 225, 0.42)');
  halo.addColorStop(1, 'rgba(255, 195, 225, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.52, haloR, 0, Math.PI * 2);
  ctx.fill();

  // 鈺鈺兔開心瞇眼跳躍登場
  const hop = Math.abs(Math.sin(time * 3.4)) * 9;
  drawPiggy(ctx, 'yuyubun', w * 0.5, h * 0.56 - hop, 1.75, {
    time,
    facing: 1,
    joinSmile: true,
    accessory: 'crown',
    speciesId: 'yuyubun'
  });

  // 飄落粉色櫻花花瓣
  yuyubunJoinPetals.forEach(p => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rot += dt * 2.4;
    if (p.x < -0.05) p.x = 1.05;
    if (p.y > 1.05) p.y = -0.05;
    ctx.save();
    ctx.translate(p.x * w, p.y * h);
    ctx.rotate(p.rot);
    ctx.fillStyle = 'rgba(255, 185, 220, 0.92)';
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 1.3, p.size * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}


/* 9.19 動物生態小劇場木偶戲台動畫繪製 */
function drawTheaterBackdrop(ctx, w, h, backdrop, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.76);
  let groundTop = '#9AD979';
  let groundBot = '#73BD57';

  if (backdrop === 'sakura') {
    sky.addColorStop(0, '#FFE0F0');
    sky.addColorStop(1, '#FFF6DA');
    groundTop = '#F8BBD0';
    groundBot = '#E895B8';
  } else if (backdrop === 'fire') {
    sky.addColorStop(0, '#5A2218');
    sky.addColorStop(1, '#F28B50');
    groundTop = '#C26B4A';
    groundBot = '#8E432C';
  } else if (backdrop === 'water') {
    sky.addColorStop(0, '#B3ECFF');
    sky.addColorStop(1, '#E9FAFF');
    groundTop = '#7CD4F2';
    groundBot = '#4FB0D8';
  } else if (backdrop === 'forest') {
    sky.addColorStop(0, '#B9E9C2');
    sky.addColorStop(1, '#EFFAE6');
    groundTop = '#89C972';
    groundBot = '#61A64D';
  } else if (backdrop === 'night') {
    sky.addColorStop(0, '#1D2254');
    sky.addColorStop(1, '#4C3B7E');
    groundTop = '#3B487A';
    groundBot = '#283259';
  } else if (backdrop === 'cave') {
    sky.addColorStop(0, '#2B1F47');
    sky.addColorStop(1, '#5B3E82');
    groundTop = '#6A548E';
    groundBot = '#483768';
  } else if (backdrop === 'snow') {
    sky.addColorStop(0, '#B8E0FF');
    sky.addColorStop(1, '#F3FAFF');
    groundTop = '#EBF7FF';
    groundBot = '#C5E4FA';
  } else {
    sky.addColorStop(0, '#BEE9FF');
    sky.addColorStop(1, '#FFF8DF');
  }

  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // 背景裝飾細節
  if (backdrop === 'night' || backdrop === 'cave') {
    for (let i = 0; i < 14; i++) {
      const sx = w * (0.08 + ((i * 37) % 84) / 100);
      const sy = h * (0.08 + ((i * 23) % 46) / 100);
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 2.4 + i));
      ctx.fillStyle = backdrop === 'cave' ? `rgba(220, 175, 255, ${tw})` : `rgba(255, 248, 180, ${tw})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 1.5 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (backdrop === 'sakura') {
    // 柔和櫻花樹枝剪影與飄落花瓣
    ctx.fillStyle = 'rgba(255, 165, 200, 0.45)';
    ctx.beginPath();
    ctx.arc(w * 0.18, h * 0.18, 34, 0, Math.PI * 2);
    ctx.arc(w * 0.84, h * 0.2, 30, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 8; i++) {
      const px = (w * ((i * 0.17 + time * 0.08) % 1.1)) - w * 0.05;
      const py = (h * ((i * 0.21 + time * 0.16) % 0.85));
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(time * 1.8 + i);
      ctx.fillStyle = 'rgba(255, 170, 208, 0.85)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.5, 2.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (backdrop === 'snow') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 12; i++) {
      const sx = (w * ((i * 0.13 + Math.sin(time + i) * 0.03) % 1 + 1) % 1);
      const sy = h * ((i * 0.19 + time * 0.14) % 0.8);
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // 軟萌白雲
    ctx.fillStyle = backdrop === 'fire' ? 'rgba(255, 210, 160, 0.22)' : 'rgba(255, 255, 255, 0.72)';
    const drift = Math.sin(time * 0.45) * 8;
    [
      [w * 0.22 + drift, h * 0.2, 18],
      [w * 0.76 - drift, h * 0.22, 16]
    ].forEach(([cx, cy, r]) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.arc(cx - r * 0.75, cy + 4, r * 0.72, 0, Math.PI * 2);
      ctx.arc(cx + r * 0.78, cy + 4, r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 後景丘陵
  ctx.fillStyle = groundTop;
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.82, w * 0.65, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  // 木偶戲台木紋舞台地板
  const stageY = h * 0.73;
  const woodGrad = ctx.createLinearGradient(0, stageY, 0, h);
  woodGrad.addColorStop(0, '#E9BA86');
  woodGrad.addColorStop(0.2, '#D79E63');
  woodGrad.addColorStop(1, '#AE743E');
  ctx.fillStyle = woodGrad;
  ctx.fillRect(0, stageY, w, h - stageY);

  ctx.strokeStyle = 'rgba(92, 50, 22, 0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, stageY);
  ctx.lineTo(w, stageY);
  ctx.stroke();

  // 木板條紋
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(110, 62, 28, 0.2)';
  for (let i = 1; i <= 5; i++) {
    const x = (w / 6) * i;
    ctx.beginPath();
    ctx.moveTo(x, stageY);
    ctx.lineTo(x + (x - w * 0.5) * 0.14, h);
    ctx.stroke();
  }

  // 舞台頂端聚光燈柔光
  const spot = ctx.createRadialGradient(w * 0.5, h * 0.52, 12, w * 0.5, h * 0.52, w * 0.42);
  spot.addColorStop(0, 'rgba(255, 250, 220, 0.28)');
  spot.addColorStop(1, 'rgba(255, 250, 220, 0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);

  // 左右可愛絨布戲台布幕
  [0, 1].forEach(side => {
    const isRight = side === 1;
    ctx.save();
    ctx.fillStyle = '#D94A5E';
    ctx.strokeStyle = '#6E2632';
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (!isRight) {
      ctx.moveTo(0, 0);
      ctx.lineTo(30, 0);
      ctx.quadraticCurveTo(18, h * 0.42, 24, h * 0.78);
      ctx.quadraticCurveTo(10, h * 0.85, 0, h * 0.88);
    } else {
      ctx.moveTo(w, 0);
      ctx.lineTo(w - 30, 0);
      ctx.quadraticCurveTo(w - 18, h * 0.42, w - 24, h * 0.78);
      ctx.quadraticCurveTo(w - 10, h * 0.85, w, h * 0.88);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
}

function drawTheaterProp(ctx, prop, px, py, time, actTime) {
  if (!prop || prop === 'none') return;
  const pop = Math.min(1, actTime / 0.28);
  const popEase = 0.5 + 0.5 * Math.sin(pop * Math.PI * 0.5);
  ctx.save();
  ctx.translate(px, py);
  ctx.scale(popEase, popEase);
  const outline = '#4A352F';
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';

  if (prop === 'sunbeam') {
    const alpha = 0.22 + 0.08 * Math.sin(time * 3);
    ctx.fillStyle = `rgba(255, 236, 130, ${alpha})`;
    ctx.beginPath();
    ctx.moveTo(-42, -110);
    ctx.lineTo(14, -110);
    ctx.lineTo(44, 18);
    ctx.lineTo(-44, 18);
    ctx.closePath();
    ctx.fill();
  } else if (prop === 'mushroom_glow') {
    const pulse = 0.4 + 0.35 * Math.sin(time * 6);
    const g = ctx.createRadialGradient(0, -18, 4, 0, -18, 40);
    g.addColorStop(0, `rgba(170, 255, 160, ${pulse})`);
    g.addColorStop(1, 'rgba(170, 255, 160, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -18, 40, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === 'shadow_spot') {
    ctx.fillStyle = 'rgba(42, 30, 56, 0.36)';
    ctx.beginPath();
    ctx.ellipse(-28, 12, 26 + Math.sin(time * 8) * 3, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === 'truffle' || prop === 'roast_truffle') {
    // 黑松露／香噴噴烤松露
    ctx.fillStyle = prop === 'roast_truffle' ? '#7B4625' : '#4E372B';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.ellipse(0, 0, 14, 11, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = prop === 'roast_truffle' ? '#FFD166' : '#8C624A';
    ctx.beginPath();
    ctx.arc(-4, -3, 2.4, 0, Math.PI * 2);
    ctx.arc(4, 1, 2, 0, Math.PI * 2);
    ctx.fill();
    if (prop === 'roast_truffle') {
      // 熱騰騰烤香氣白煙
      for (let i = 0; i < 3; i++) {
        const sy = -14 - ((time * 24 + i * 9) % 24);
        const sx = -6 + i * 6 + Math.sin(time * 4 + i) * 3;
        ctx.fillStyle = 'rgba(255, 252, 240, 0.78)';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (prop === 'fire_spark') {
    for (let i = 0; i < 4; i++) {
      const a = time * 4 + i * 1.5;
      const fx = Math.cos(a) * (10 + i * 3);
      const fy = -8 - Math.abs(Math.sin(a * 1.2)) * 16;
      ctx.fillStyle = i % 2 === 0 ? '#FF6B35' : '#FFD166';
      ctx.beginPath();
      ctx.arc(fx, fy, 4.5 - i * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (prop === 'acorn' || prop === 'giant_acorn') {
    const s = prop === 'giant_acorn' ? 1.38 : 1;
    ctx.scale(s, s);
    ctx.fillStyle = '#C97B36';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.ellipse(0, 2, 11, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#6D4325';
    ctx.beginPath();
    ctx.ellipse(0, -7, 13, 6.5, 0, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(2, -18);
    ctx.stroke();
  } else if (prop === 'mirror') {
    // 可愛立鏡
    ctx.fillStyle = '#E6A4B4';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.ellipse(0, -14, 15, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#DCF4FF';
    ctx.beginPath();
    ctx.ellipse(0, -14, 11, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-5, -22);
    ctx.lineTo(3, -10);
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 6);
    ctx.lineTo(0, 15);
    ctx.moveTo(-9, 15);
    ctx.lineTo(9, 15);
    ctx.stroke();
  } else if (prop === 'shell') {
    ctx.fillStyle = '#FFB5C8';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.arc(0, 2, 14, Math.PI, 0);
    ctx.lineTo(6, 12);
    ctx.lineTo(-6, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'pearl') {
    const g = ctx.createRadialGradient(-3, -4, 1, 0, 0, 13);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.6, '#FFE6F4');
    g.addColorStop(1, '#B3E5FC');
    ctx.fillStyle = g;
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'cake' || prop === 'strawberry') {
    ctx.fillStyle = '#FFF1C9';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.roundRect(-14, -4, 28, 16, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(-15, -7, 30, 7, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FF4D6D';
    ctx.beginPath();
    ctx.arc(0, -11, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'crystal' || prop === 'gem') {
    ctx.fillStyle = prop === 'gem' ? '#FF7EB6' : '#C79EFF';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(12, -2);
    ctx.lineTo(7, 12);
    ctx.lineTo(-7, 12);
    ctx.lineTo(-12, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'honey') {
    ctx.fillStyle = '#F7B733';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.roundRect(-12, -8, 24, 21, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFE899';
    ctx.beginPath();
    ctx.roundRect(-13, -12, 26, 7, 3);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'onsen_towel') {
    ctx.fillStyle = '#FFFDF8';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.roundRect(-14, -6, 28, 13, 4);
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'bubble') {
    ctx.fillStyle = 'rgba(170, 240, 255, 0.55)';
    ctx.strokeStyle = '#6BC8E8';
    ctx.beginPath();
    ctx.arc(0, -6 + Math.sin(time * 3) * 4, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(-5, -11 + Math.sin(time * 3) * 4, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (prop === 'crown') {
    ctx.fillStyle = '#FFD13B';
    ctx.strokeStyle = outline;
    ctx.beginPath();
    ctx.moveTo(-13, 6);
    ctx.lineTo(-15, -8);
    ctx.lineTo(-5, -1);
    ctx.lineTo(0, -11);
    ctx.lineTo(5, -1);
    ctx.lineTo(15, -8);
    ctx.lineTo(13, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (prop === 'sakura' || prop === 'hearts' || prop === 'star' || prop === 'snowflake' || prop === 'lightning' || prop === 'cloud' || prop === 'leaf') {
    const emojiMap = {
      sakura: '🌸', hearts: '💕', star: '🌟',
      snowflake: '❄️', lightning: '⚡', cloud: '☁️', leaf: '🌿'
    };
    ctx.font = '26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emojiMap[prop] || '✨', 0, Math.sin(time * 3.5) * 4);
  }

  ctx.restore();
}

function drawTheaterBubble(ctx, emoji, bx, by, time, actTime) {
  if (!emoji) return;
  const pop = Math.min(1, actTime / 0.22);
  const scale = 0.65 + 0.35 * Math.sin(pop * Math.PI * 0.5);
  const bob = Math.sin(time * 4.5) * 3.5;

  ctx.save();
  ctx.translate(bx, by + bob);
  ctx.scale(scale, scale);

  ctx.fillStyle = 'rgba(255, 253, 248, 0.96)';
  ctx.strokeStyle = '#6E3426';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.roundRect(-20, -18, 40, 32, 14);
  ctx.fill();
  ctx.stroke();

  // 小氣泡尾尖
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.moveTo(-8, 13);
  ctx.lineTo(-14, 21);
  ctx.lineTo(-1, 13);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.font = '19px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(emoji, 0, -1);
  ctx.restore();
}

function updateAndDrawTheater(dt, time) {
  if (!theaterCanvas || !theaterCtx) return;
  const rect = theaterCanvas.getBoundingClientRect();
  const w = rect.width || 336;
  const h = rect.height || 222;
  const ctx = theaterCtx;

  const ts = typeof theaterState !== 'undefined' ? theaterState : null;
  if (!ts || !ts.speciesId) return;

  ts.actTime = (ts.actTime || 0) + dt;
  const script = typeof getCreatureTheater === 'function' ? getCreatureTheater(ts.speciesId) : null;
  const act = script && script.acts ? script.acts[ts.actIdx] || script.acts[0] : null;
  const anim = act ? act.anim : 'hop_bounce';
  const prop = act ? act.prop : 'none';
  const bubble = act ? act.bubble : '✨';
  const backdrop = script ? script.backdrop : 'meadow';

  ctx.clearRect(0, 0, w, h);
  drawTheaterBackdrop(ctx, w, h, backdrop, time);

  // 角色位置與 Q 彈舞台動作計算
  let actorX = w * 0.45;
  let actorY = h * 0.62;
  let rot = 0;
  let sx = 1;
  let sy = 1;
  let facing = 1;
  let extraOpts = { time, facing: 1, isShiny: !!ts.isShiny };

  const t = ts.actTime;
  if (anim === 'nap_sway') {
    rot = Math.sin(t * 1.8) * 0.06;
    sx = 1 + Math.sin(t * 2.1) * 0.03;
    sy = 1 - Math.sin(t * 2.1) * 0.03;
    extraOpts.specialAction = 'nap_sleep';
  } else if (anim === 'glow_grow') {
    const pulse = 1 + Math.sin(t * 5) * 0.07;
    sx = pulse;
    sy = pulse;
    actorY -= Math.abs(Math.sin(t * 4.2)) * 8;
    const g = ctx.createRadialGradient(actorX, actorY - 12, 8, actorX, actorY - 12, 62);
    g.addColorStop(0, 'rgba(255, 250, 175, 0.58)');
    g.addColorStop(1, 'rgba(255, 250, 175, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(actorX, actorY - 12, 62, 0, Math.PI * 2);
    ctx.fill();
  } else if (anim === 'startle_spin') {
    const cycle = t % 1.4;
    if (cycle < 0.45) {
      actorY -= Math.sin((cycle / 0.45) * Math.PI) * 28;
      rot = (cycle / 0.45) * Math.PI * 2;
    } else {
      actorX += Math.sin(t * 24) * 3;
    }
    sx = 0.96;
    sy = 1.06;
  } else if (anim === 'inhale_puff') {
    const swell = 0.5 + 0.5 * Math.sin(t * 3.4);
    sx = 1 + swell * 0.14;
    sy = 1 + swell * 0.08;
    actorY += swell * 3;
  } else if (anim === 'sneeze_fire') {
    const phase = t % 1.3;
    if (phase < 0.3) {
      actorX -= 5 + Math.sin(t * 40) * 2.5;
      rot = -0.14;
    } else if (phase < 0.6) {
      actorX += 14;
      rot = 0.16;
      sx = 1.12;
      sy = 0.9;
    }
  } else if (anim === 'happy_munch') {
    actorY -= Math.abs(Math.sin(t * 6.5)) * 9;
    sx = 1 + Math.sin(t * 13) * 0.05;
    sy = 1 - Math.sin(t * 13) * 0.05;
    extraOpts.happyPet = true;
  } else if (anim === 'cheek_stuff') {
    actorY -= Math.abs(Math.sin(t * 5.2)) * 6;
    sx = 1.14;
    sy = 0.96;
  } else if (anim === 'wobble_balance') {
    rot = Math.sin(t * 5.5) * 0.24;
    actorX += Math.sin(t * 5.5) * 8;
  } else if (anim === 'tail_thumbsup') {
    actorY -= Math.abs(Math.sin(t * 4)) * 12;
    extraOpts.joinSmile = true;
  } else if (anim === 'mirror_preen') {
    rot = Math.sin(t * 2.6) * 0.08;
    facing = 1;
  } else if (anim === 'blush_puff') {
    sx = 1.06 + Math.sin(t * 4) * 0.04;
    sy = 0.96 - Math.sin(t * 4) * 0.04;
    extraOpts.happyPet = true;
  } else if (anim === 'twirl_hug') {
    const cycle = t % 1.8;
    if (cycle < 0.65) {
      rot = Math.sin((cycle / 0.65) * Math.PI * 2) * 0.25;
      facing = cycle < 0.32 ? -1 : 1;
    }
    const leap = Math.abs(Math.sin(t * 3.8));
    actorY -= leap * 18;
    sx = 1 + leap * 0.12;
    sy = 1 + leap * 0.12;
    extraOpts.joinSmile = true;
  } else if (anim === 'shell_crack') {
    actorY -= Math.abs(Math.sin(t * 8)) * 8;
    rot = Math.sin(t * 8) * 0.1;
  } else if (anim === 'sparkle_dazzle') {
    actorY -= Math.abs(Math.sin(t * 3.5)) * 11;
    rot = Math.sin(t * 3.5) * 0.12;
    extraOpts.joinSmile = true;
  } else if (anim === 'sleep_sneak') {
    actorX += Math.sin(t * 2.2) * 18;
    actorY -= Math.abs(Math.sin(t * 6)) * 5;
  } else if (anim === 'swim_splash') {
    actorY += Math.sin(t * 4.5) * 6;
    rot = Math.sin(t * 4.5) * 0.12;
  } else if (anim === 'curl_roll') {
    rot = t * 4.2;
    actorX += Math.sin(t * 2.5) * 14;
    actorY -= Math.abs(Math.sin(t * 5)) * 8;
  } else if (anim === 'dig_pop') {
    const popY = Math.max(0, 26 - (t % 1.4) * 60);
    actorY += popY;
    actorY -= Math.abs(Math.sin(t * 4.5)) * 9;
  } else if (anim === 'glide_soar') {
    actorY -= 18 + Math.sin(t * 4.5) * 8;
    actorX += Math.sin(t * 2.5) * 20;
    rot = Math.cos(t * 2.5) * 0.12;
  } else {
    actorY -= Math.abs(Math.sin(t * 4.2)) * 12;
  }

  // 道具放在角色前方右側（陽光與影子放背景層）
  if (prop === 'sunbeam' || prop === 'shadow_spot' || prop === 'mushroom_glow') {
    drawTheaterProp(ctx, prop, actorX, actorY - 6, time, ts.actTime);
  }

  // 繪製舞台主角
  ctx.save();
  ctx.translate(actorX, actorY);
  ctx.rotate(rot);
  ctx.scale(sx, sy);
  extraOpts.facing = facing;
  drawPiggy(ctx, ts.speciesId, 0, 0, 1.72, extraOpts);

  // 臉頰鼓鼓 / 害羞腮紅疊加
  if (anim === 'cheek_stuff' || anim === 'wobble_balance') {
    ctx.fillStyle = 'rgba(255, 195, 165, 0.85)';
    ctx.strokeStyle = '#4A352F';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(16, 4, 10, 0, Math.PI * 2);
    ctx.arc(-6, 5, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  if (anim === 'blush_puff') {
    ctx.fillStyle = 'rgba(255, 110, 150, 0.52)';
    ctx.beginPath();
    ctx.ellipse(-6, 2, 9, 5.5, 0, 0, Math.PI * 2);
    ctx.ellipse(20, 2, 8.5, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 前景道具
  if (prop && prop !== 'none' && prop !== 'sunbeam' && prop !== 'shadow_spot' && prop !== 'mushroom_glow') {
    drawTheaterProp(ctx, prop, w * 0.72, h * 0.67, time, ts.actTime);
  }

  // 頭頂可愛表情氣泡
  drawTheaterBubble(ctx, bubble, actorX + 38, actorY - 62, time, ts.actTime);

  // 飄浮星星／愛心粒子
  if (anim === 'twirl_hug' || anim === 'sparkle_dazzle' || anim === 'glow_grow' || anim === 'blush_puff') {
    for (let i = 0; i < 6; i++) {
      const a = time * 1.8 + i * (Math.PI / 3);
      const px = actorX + Math.cos(a) * (46 + (i % 2) * 14);
      const py = actorY - 16 + Math.sin(a * 1.3) * 26;
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(anim === 'blush_puff' ? '💕' : '✨', px, py);
    }
  }
}

function resizeCanvases() {
  const dpr = window.devicePixelRatio || 1;
  [titleCanvas, mapCanvas, battleCanvas, ranchCanvas, pettingCanvas, raceCanvas, arenaCanvas, fishingCanvas, rhythmCanvas, yuyubunJoinCanvas, theaterCanvas].forEach(cvs => {
    if (!cvs) return;
    const rect = cvs.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      cvs.width = Math.round(rect.width * dpr);
      cvs.height = Math.round(rect.height * dpr);
      const c = cvs.getContext('2d');
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (cvs === mapCanvas) {
        camera.width = rect.width;
        camera.height = rect.height;
      }
    }
  });
}

window.addEventListener('resize', resizeCanvases);

