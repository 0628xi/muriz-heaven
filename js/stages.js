// js/stages.js

function drawPlaceholderCharacter(ctx, width, height, stats, themeColor, shapeType) {
  const cx = width / 2;
  const cy = height / 2 + 40;
  const bounce = Math.sin(stats.beatProgress * Math.PI) * 18;
  const baseSize = Math.min(width, height) * 0.16;

  ctx.save();
  ctx.translate(cx, cy - bounce);

  // 상태별 색상 변화
  if (stats.phase === 'cue') ctx.fillStyle = '#FFD166';
  else if (stats.phase === 'hit') ctx.fillStyle = '#06D6A0';
  else if (stats.phase === 'miss') ctx.fillStyle = '#EF476F';
  else ctx.fillStyle = themeColor;

  const scale = stats.phase === 'hit' ? 1.25 : (stats.phase === 'cue' ? 1.12 : 1.0);
  ctx.scale(scale, scale);

  if (shapeType === 'circle') {
    ctx.beginPath();
    ctx.arc(0, 0, baseSize, 0, Math.PI * 2);
    ctx.fill();
  } else if (shapeType === 'diamond') {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-baseSize * 0.8, -baseSize * 0.8, baseSize * 1.6, baseSize * 1.6);
  } else {
    ctx.beginPath();
    ctx.roundRect(-baseSize, -baseSize, baseSize * 2, baseSize * 2, 24);
    ctx.fill();
  }

  ctx.restore();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  const labelMap = { idle: '대기', cue: '준비!', hit: '성공!', miss: '미스' };
  ctx.fillText(labelMap[stats.phase], cx, cy - bounce + 9);
}

export const STAGES = {
  member1: {
    name: "멤버 1",
    role: "VOCAL",
    themeColor: "#FF6B6B",
    bgColor: "#FFF0F0",
    bgUrl: "./assets/member1/bg.png", // 나중에 이 경로에 그림 넣으면 자동 적용
    bpm: 115,
    totalBeats: 20,
    notes: [
      { cueBeat: 4, hitBeat: 5 },
      { cueBeat: 8, hitBeat: 9 },
      { cueBeat: 12, hitBeat: 13 },
      { cueBeat: 16, hitBeat: 17 },
    ],
    render(ctx, width, height, stats) {
      drawPlaceholderCharacter(ctx, width, height, stats, this.themeColor, 'circle');
    }
  },
  member2: {
    name: "멤버 2",
    role: "GUITAR",
    themeColor: "#339AF0",
    bgColor: "#EDF7FF",
    bgUrl: "./assets/member2/bg.png",
    bpm: 125,
    totalBeats: 22,
    notes: [
      { cueBeat: 4, hitBeat: 6 },
      { cueBeat: 8, hitBeat: 10 },
      { cueBeat: 12, hitBeat: 14 },
      { cueBeat: 16, hitBeat: 18 },
    ],
    render(ctx, width, height, stats) {
      drawPlaceholderCharacter(ctx, width, height, stats, this.themeColor, 'square');
    }
  },
  member3: {
    name: "멤버 3",
    role: "BASS",
    themeColor: "#20C997",
    bgColor: "#EBFAF5",
    bgUrl: "./assets/member3/bg.png",
    bpm: 110,
    totalBeats: 20,
    notes: [
      { cueBeat: 4, hitBeat: 5 },
      { cueBeat: 6, hitBeat: 7 },
      { cueBeat: 10, hitBeat: 11 },
      { cueBeat: 14, hitBeat: 15 },
    ],
    render(ctx, width, height, stats) {
      drawPlaceholderCharacter(ctx, width, height, stats, this.themeColor, 'diamond');
    }
  },
  member4: {
    name: "멤버 4",
    role: "DRUMS",
    themeColor: "#9775FA",
    bgColor: "#F5F0FF",
    bgUrl: "./assets/member4/bg.png",
    bpm: 130,
    totalBeats: 24,
    notes: [
      { cueBeat: 4, hitBeat: 5 },
      { cueBeat: 8, hitBeat: 9 },
      { cueBeat: 8.5, hitBeat: 9.5 },
      { cueBeat: 14, hitBeat: 15 },
      { cueBeat: 14.5, hitBeat: 15.5 },
    ],
    render(ctx, width, height, stats) {
      drawPlaceholderCharacter(ctx, width, height, stats, this.themeColor, 'circle');
    }
  },
  member5: {
    name: "멤버 5",
    role: "KEYBOARD",
    themeColor: "#FF922B",
    bgColor: "#FFF5EB",
    bgUrl: "./assets/member5/bg.png",
    bpm: 118,
    totalBeats: 20,
    notes: [
      { cueBeat: 4, hitBeat: 5 },
      { cueBeat: 8, hitBeat: 9 },
      { cueBeat: 12, hitBeat: 13 },
      { cueBeat: 16, hitBeat: 17 },
    ],
    render(ctx, width, height, stats) {
      drawPlaceholderCharacter(ctx, width, height, stats, this.themeColor, 'square');
    }
  },
  member6: {
    name: "멤버 6",
    role: "SYNTH",
    themeColor: "#15AABF",
    bgColor: "#EBF9FC",
    bgUrl: "./assets/member6/bg.png",
    bpm: 128,
    totalBeats: 20,
    notes: [
      { cueBeat: 4, hitBeat: 5 },
      { cueBeat: 8, hitBeat: 9 },
      { cueBeat: 12, hitBeat: 13 },
      { cueBeat: 16, hitBeat: 17 },
    ],
    render(ctx, width, height, stats) {
      drawPlaceholderCharacter(ctx, width, height, stats, this.themeColor, 'diamond');
    }
  },
  member7: {
    name: "멤버 7",
    role: "RAP / DJ",
    themeColor: "#F06595",
    bgColor: "#FFF0F6",
    bgUrl: "./assets/member7/bg.png",
    bpm: 105,
    totalBeats: 20,
    notes: [
      { cueBeat: 4, hitBeat: 5 },
      { cueBeat: 8, hitBeat: 9 },
      { cueBeat: 12, hitBeat: 13 },
      { cueBeat: 16, hitBeat: 17 },
    ],
    render(ctx, width, height, stats) {
      drawPlaceholderCharacter(ctx, width, height, stats, this.themeColor, 'circle');
    }
  },
  member8: {
    name: "멤버 8",
    role: "LEADER",
    themeColor: "#5C7CFA",
    bgColor: "#EEF2FF",
    bgUrl: "./assets/member8/bg.png",
    bpm: 122,
    totalBeats: 20,
    notes: [
      { cueBeat: 4, hitBeat: 5 },
      { cueBeat: 8, hitBeat: 9 },
      { cueBeat: 12, hitBeat: 13 },
      { cueBeat: 16, hitBeat: 17 },
    ],
    render(ctx, width, height, stats) {
      drawPlaceholderCharacter(ctx, width, height, stats, this.themeColor, 'square');
    }
  }
};