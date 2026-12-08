// js/engine.js
export class RhythmGameEngine {
  constructor(canvas, onGameEnd) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.onGameEnd = onGameEnd;
    this.audioCtx = null;
    this.isPlaying = false;
    this.rafId = null;

    // 저장된 터치 싱크 보정값(ms) 불러오기
    const savedOffset = localStorage.getItem('muriz_offset_ms');
    this.userOffsetMs = savedOffset ? parseInt(savedOffset, 10) : 0;
  }

  setOffset(ms) {
    this.userOffsetMs = Math.max(-300, Math.min(300, Math.round(ms)));
    localStorage.setItem('muriz_offset_ms', this.userOffsetMs);
  }

  initAudio() {
    if (!this.audioCtx) {
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.audioCtx.state === 'suspended') {
      return this.audioCtx.resume();
    }
    return Promise.resolve();
  }

  // --- 싱크 보정(캘리브레이션) 기능 ---
  async startCalibration(onProgress) {
    this.stopCalibration();
    await this.initAudio();
    this.calibTaps = [];
    this.calibCallback = onProgress;
    this.calibBpm = 100; // 0.6초 간격 메트로놈
    this.calibStartTime = this.audioCtx.currentTime + 0.3;

    // 4번의 기준 비프음 예약 (준비 2박자 후 실제 측정 4박자)
    const secPerBeat = 60 / this.calibBpm;
    for (let i = 0; i < 8; i++) {
      this.playSynthTone('metronome', this.calibStartTime + i * secPerBeat);
    }
  }

  recordCalibrationTap() {
    if (!this.calibStartTime) return;
    const secPerBeat = 60 / this.calibBpm;
    const elapsed = this.audioCtx.currentTime - this.calibStartTime;
    const nearestBeat = Math.round(elapsed / secPerBeat);
    const diffMs = (elapsed - nearestBeat * secPerBeat) * 1000;

    // ±250ms 이내의 유효한 터치만 기록
    if (Math.abs(diffMs) <= 250) {
      this.calibTaps.push(diffMs);
      const count = this.calibTaps.length;

      if (count >= 4) {
        const avg = this.calibTaps.reduce((a, b) => a + b, 0) / count;
        this.setOffset(avg);
        this.stopCalibration();
        if (this.calibCallback) this.calibCallback(4, this.userOffsetMs, true);
      } else {
        if (this.calibCallback) this.calibCallback(count, 0, false);
      }
    }
  }

  stopCalibration() {
    this.calibStartTime = null;
  }

  // --- 메인 게임 시작 ---
  async startStage(stageData) {
    this.stop();
    this.stage = stageData;
    this.notes = stageData.notes.map((n) => ({
      ...n,
      cuePlayed: false,
      judged: false,
    }));

    this.stats = {
      phase: 'idle',
      combo: 0,
      score: 0,
      perfect: 0,
      barely: 0,
      miss: 0,
      lastJudgment: '박자에 맞춰 터치!',
      beatProgress: 0,
    };

    await this.initAudio();

    // 배경 이미지 및 오디오 로드 (파일이 없으면 null 반환 -> 기본 배경색/신디음으로 대체)
    this.bgImage = stageData.bgUrl ? await this.loadImage(stageData.bgUrl) : null;
    this.bgmBuffer = stageData.bgmUrl ? await this.loadAudio(stageData.bgmUrl) : null;
    this.cueBuffer = stageData.cueUrl ? await this.loadAudio(stageData.cueUrl) : null;
    this.hitBuffer = stageData.hitUrl ? await this.loadAudio(stageData.hitUrl) : null;

    this.startTime = this.audioCtx.currentTime + 0.2;
    this.lastMetronomeBeat = -1;

    if (this.bgmBuffer) {
      this.bgmSource = this.audioCtx.createBufferSource();
      this.bgmSource.buffer = this.bgmBuffer;
      this.bgmSource.connect(this.audioCtx.destination);
      this.bgmSource.start(this.startTime);
    }

    this.isPlaying = true;
    this.loop();
  }

  stop() {
    this.isPlaying = false;
    if (this.rafId) cancelAnimationFrame(this.rafId);
    if (this.bgmSource) {
      try { this.bgmSource.stop(); } catch (e) {}
      this.bgmSource = null;
    }
  }

  loadImage(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  async loadAudio(url) {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const buf = await res.arrayBuffer();
      return await this.audioCtx.decodeAudioData(buf);
    } catch {
      return null;
    }
  }

  playSynthTone(type, time) {
    const t = Math.max(this.audioCtx.currentTime, time);
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    if (type === 'metronome') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(330, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    } else if (type === 'cue') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(660, t);
      osc.frequency.exponentialRampToValueAtTime(880, t + 0.08);
      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    } else if (type === 'hit') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(180, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.1);
      gain.gain.setValueAtTime(0.4, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    }

    osc.connect(gain);
    gain.connect(this.audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  playBuffer(buffer, time) {
    const src = this.audioCtx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.audioCtx.destination);
    src.start(Math.max(this.audioCtx.currentTime, time));
  }

  // 판정용 박자 계산 (사용자 보정값 반영)
  getAdjustedBeat() {
    const offsetSec = this.userOffsetMs / 1000;
    const elapsed = this.audioCtx.currentTime - this.startTime - offsetSec;
    return elapsed * (this.stage.bpm / 60);
  }

  // 오디오 재생용 실제 박자 계산
  getRawBeat() {
    const elapsed = this.audioCtx.currentTime - this.startTime;
    return elapsed * (this.stage.bpm / 60);
  }

  handleInput() {
    if (!this.isPlaying) return;

    if (this.hitBuffer) this.playBuffer(this.hitBuffer, 0);
    else this.playSynthTone('hit', 0);

    const currentBeat = this.getAdjustedBeat();
    const secPerBeat = 60 / this.stage.bpm;

    const target = this.notes.find(
      (n) => !n.judged && Math.abs(n.hitBeat - currentBeat) * secPerBeat <= 0.25
    );

    if (target) {
      target.judged = true;
      const diffSec = Math.abs(target.hitBeat - currentBeat) * secPerBeat;

      if (diffSec <= 0.09) {
        this.stats.lastJudgment = 'PERFECT!';
        this.stats.score += 100;
        this.stats.perfect += 1;
        this.stats.combo += 1;
      } else {
        this.stats.lastJudgment = 'BARELY';
        this.stats.score += 50;
        this.stats.barely += 1;
        this.stats.combo += 1;
      }
      this.setPhase('hit', 220);
    }
  }

  setPhase(phase, durationMs) {
    this.stats.phase = phase;
    clearTimeout(this.phaseTimer);
    this.phaseTimer = setTimeout(() => {
      if (this.stats.phase === phase) this.stats.phase = 'idle';
    }, durationMs);
  }

  // 배경 이미지를 화면 비율에 맞게 꽉 채워 그리기 (CSS background-size: cover 효과)
  drawCoverImage(img, width, height) {
    const imgRatio = img.width / img.height;
    const canvasRatio = width / height;
    let drawW, drawH, offsetX, offsetY;

    if (canvasRatio > imgRatio) {
      drawW = width;
      drawH = width / imgRatio;
      offsetX = 0;
      offsetY = (height - drawH) / 2;
    } else {
      drawH = height;
      drawW = height * imgRatio;
      offsetX = (width - drawW) / 2;
      offsetY = 0;
    }
    this.ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  }

  loop() {
    if (!this.isPlaying) return;

    const rawBeat = this.getRawBeat();
    const adjustedBeat = this.getAdjustedBeat();
    const secPerBeat = 60 / this.stage.bpm;
    this.stats.beatProgress = rawBeat >= 0 ? rawBeat % 1 : 0;

    // BGM이 없을 때 기본 메트로놈 재생
    const wholeBeat = Math.floor(rawBeat);
    if (!this.bgmBuffer && wholeBeat >= 0 && wholeBeat > this.lastMetronomeBeat) {
      this.lastMetronomeBeat = wholeBeat;
      const nextBeatTime = this.startTime + wholeBeat * secPerBeat;
      this.playSynthTone('metronome', nextBeatTime);
    }

    // 신호음 재생 (실제 오디오 시간 기준) & 미스 체크 (보정 시간 기준)
    for (const note of this.notes) {
      if (!note.cuePlayed && rawBeat >= note.cueBeat - 0.15) {
        note.cuePlayed = true;
        const exactCueTime = this.startTime + note.cueBeat * secPerBeat;
        if (this.cueBuffer) this.playBuffer(this.cueBuffer, exactCueTime);
        else this.playSynthTone('cue', exactCueTime);
        this.setPhase('cue', 200);
      }

      if (!note.judged && (adjustedBeat - note.hitBeat) * secPerBeat > 0.25) {
        note.judged = true;
        this.stats.lastJudgment = 'MISS';
        this.stats.miss += 1;
        this.stats.combo = 0;
        this.setPhase('miss', 220);
      }
    }

    if (rawBeat >= this.stage.totalBeats) {
      this.stop();
      this.onGameEnd(this.stats);
      return;
    }

    // 1. 배경 그리기 (그리신 배경 그림이 있으면 그림 출력, 없으면 밝은 테마색 출력)
    const { width, height } = this.canvas;
    if (this.bgImage) {
      this.drawCoverImage(this.bgImage, width, height);
    } else {
      this.ctx.fillStyle = this.stage.bgColor || '#FFF8EB';
      this.ctx.fillRect(0, 0, width, height);
    }

    // 2. 멤버별 고유 캐릭터/연출 실행
    this.stage.render(this.ctx, width, height, this.stats);

    // 3. 상단 공통 UI (밝은 배경에서도 잘 보이도록 흰색 박스 배지 위에 표시)
    const dpr = window.devicePixelRatio || 1;
    const boxW = 260 * dpr;
    const boxH = 68 * dpr;
    const boxX = (width - boxW) / 2;
    const boxY = 65 * dpr;

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    this.ctx.beginPath();
    this.ctx.roundRect(boxX, boxY, boxW, boxH, 16 * dpr);
    this.ctx.fill();

    this.ctx.fillStyle = '#22252A';
    this.ctx.textAlign = 'center';
    this.ctx.font = `900 ${22 * dpr}px sans-serif`;
    this.ctx.fillText(this.stats.lastJudgment, width / 2, boxY + 32 * dpr);

    this.ctx.fillStyle = '#555';
    this.ctx.font = `700 ${13 * dpr}px sans-serif`;
    this.ctx.fillText(`SCORE: ${this.stats.score}  |  COMBO: ${this.stats.combo}`, width / 2, boxY + 54 * dpr);

    this.rafId = requestAnimationFrame(() => this.loop());
  }
}