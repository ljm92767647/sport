/* COURTSIDE — 시작 화면과 종목 상세의 레이아웃 재구성 (기존 동작은 그대로 둔다) */
(() => {
  'use strict';
  const META = {
    tennis:        ['Tennis','테니스','RACKET SPORT','점수 → 게임 → 세트. 코트 위 판정 기준과<br>내 스윙 노트를 한 화면에서 본다.'],
    baseball:      ['Baseball','야구','BAT & BALL','이닝과 아웃카운트, 주자와 수비 위치.<br>타석에서 쓰는 스윙 노트까지.'],
    golf:          ['Golf','골프','LONG GAME','친 횟수 + 벌타 = 내 점수.<br>스윙 자세와 거리 조절을 함께 본다.'],
    bowling:       ['Bowling','볼링','LANE SPORT','프레임과 스트라이크·스페어 계산.<br>스윙의 기본과 내 릴리스 노트.'],
    billiards:     ['Billiards','당구','CUE SPORT','공의 회전이 경로를 결정한다.<br>위치별 경로를 그림으로 정리했다.'],
    'table-tennis':['Table Tennis','탁구','RACKET SPORT','그립이 모든 기술의 출발점.<br>드라이브와 스매싱을 나눠 본다.']
  };
  const IDS = Object.keys(META);
  const img = id => `assets/sport-background-${id}.webp`;

  function boot() {
    const nav   = document.querySelector('.sportnav');
    const stage = document.querySelector('.sport-stage');
    const main  = document.querySelector('main');
    const cards = [...document.querySelectorAll('.glass-card')];
    const tabs  = [...document.querySelectorAll('.sportnav [data-sport]')];
    if (!nav || !stage || !main || !cards.length) return false;
    document.documentElement.classList.add('sn-rx');

    /* 상단바 워드마크 */
    if (!nav.querySelector('.sn-wm')) {
      const wm = document.createElement('span');
      wm.className = 'sn-wm';
      wm.textContent = 'SPORTS NOTE';
      nav.querySelector('.tabs')?.before(wm);
    }

    /* 시작 화면 — 에디토리얼 블록 */
    const hero = document.createElement('div');
    hero.className = 'sn-hero';
    hero.innerHTML =
      '<p class="sn-eyebrow"><i></i><b></b><s></s></p>' +
      '<h1 class="sn-disp"><button type="button" class="sn-title-button"></button></h1><p class="sn-ko"></p><span class="sn-rule"></span>' +
      '<div class="sn-cta"><button type="button" class="sn-btn">ENTER <em>→</em></button></div>';
    stage.append(hero);

    /* 시작 화면 — 하단 필름스트립 */
    const strip = document.createElement('div');
    strip.className = 'sn-strip';
    strip.innerHTML = IDS.map((id, i) =>
      `<button type="button" class="sn-th" data-i="${i}" data-id="${id}" style="background-image:url(${img(id)})">` +
      `<em>0${i + 1}</em><span>${META[id][0]}<br>${META[id][1]}</span></button>`).join('') +
      '<span class="sn-stripmeta"><u></u></span>';
    stage.append(strip);
    strip.querySelectorAll('.sn-th').forEach(b =>
      b.addEventListener('click', () => tabs[+b.dataset.i]?.click()));
    hero.querySelector('.sn-btn').addEventListener('click', () =>
      document.querySelector('.glass-card.is-current')?.click());
    hero.querySelector('.sn-title-button').addEventListener('click', () =>
      document.querySelector('.glass-card.is-current')?.click());

    // The filmstrip owns its gestures; the stage's card swipe must not steal them.
    let drag = null, suppressClick = false;
    strip.addEventListener('pointerdown', event => {
      event.stopPropagation();
      suppressClick = false;
      if (event.pointerType === 'mouse' && event.button === 0)
        drag = {id:event.pointerId, x:event.clientX, left:strip.scrollLeft};
    });
    strip.addEventListener('pointermove', event => {
      event.stopPropagation();
      if (!drag || drag.id !== event.pointerId) return;
      if (Math.abs(event.clientX - drag.x) > 6) {
        suppressClick = true;
        strip.setPointerCapture(event.pointerId);
        strip.scrollLeft = drag.left - (event.clientX - drag.x);
      }
    });
    for (const type of ['pointerup','pointercancel']) strip.addEventListener(type, event => {
      event.stopPropagation();
      drag = null;
      if (strip.hasPointerCapture(event.pointerId)) strip.releasePointerCapture(event.pointerId);
    });
    strip.addEventListener('click', event => {
      if (suppressClick) { event.preventDefault(); event.stopImmediatePropagation(); suppressClick = false; }
    }, true);
    strip.addEventListener('wheel', event => event.stopPropagation(), {passive:true});
    let selectedIndex = -1;
    function centerSelected() {
      const selected = strip.querySelector('.is-on');
      if (!selected || drag) return;
      strip.scrollTo({left:selected.offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2, behavior:'smooth'});
    }
    strip.addEventListener('transitionend', event => {
      if (event.propertyName === 'width' && event.target.classList.contains('is-on')) centerSelected();
    });
    addEventListener('resize', centerSelected);

    /* 종목 상세 — 사진 띠 */
    const band = document.createElement('div');
    band.className = 'sn-band';
    band.innerHTML = '<img alt="" aria-hidden="true"><span class="sn-bscrim"></span>' +
      '<div class="sn-bandin"><h2></h2><s></s><nav class="sn-chips" aria-label="종목 설명 메뉴"></nav></div>';
    main.before(band);
    const returnChip = document.createElement('button');
    returnChip.type = 'button';
    returnChip.className = 'sn-chip sn-return';
    returnChip.textContent = '←';
    returnChip.setAttribute('aria-label', '종목 선택 화면으로 돌아가기');
    returnChip.addEventListener('click', () => stage.querySelector('.stage-return').click());

    /* 종목 상세 — 왼쪽 목차 */
    const rail = document.createElement('aside');
    rail.className = 'sn-rail';
    rail.innerHTML = '<p class="sn-railttl">ON THIS PAGE</p><nav></nav><p class="sn-railnote"></p>';
    main.prepend(rail);

    const idx = () => Math.max(0, cards.findIndex(c => c.classList.contains('is-current')));
    let opened = null;

    function folds(panel) {
      return [...panel.children].filter(c => c.tagName === 'DETAILS');
    }
    function go(panel, d) {
      d.open = true;
      requestAnimationFrame(() => d.scrollIntoView({behavior: 'smooth', block: 'start'}));
    }
    function paint() {
      const i = idx(), id = IDS[i], m = META[id];
      if (!m) return;
      hero.querySelector('.sn-eyebrow b').textContent = `0${i + 1} / 06`;
      hero.querySelector('.sn-eyebrow s').textContent = m[2];
      const disp = hero.querySelector('.sn-disp');
      disp.querySelector('button').textContent = m[0];
      disp.querySelector('button').setAttribute('aria-label', `${m[1]} 내용 보기`);
      disp.classList.toggle('is-long', m[0].length > 9);
      hero.querySelector('.sn-ko').textContent = m[1];
      strip.querySelector('.sn-stripmeta u').textContent = `0${i + 1} / 06`;
      strip.querySelectorAll('.sn-th').forEach((b, k) => b.classList.toggle('is-on', k === i));
      strip.querySelectorAll('.sn-th').forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
      if (selectedIndex !== i) { selectedIndex = i; requestAnimationFrame(centerSelected); }

      const panel = document.getElementById(id);
      const fs = panel ? folds(panel) : [];

      band.querySelector('img').src = img(id);
      band.querySelector('h2').textContent = m[0];
      band.querySelector('s').textContent = m[1];
      const chips = band.querySelector('.sn-chips');
      chips.replaceChildren(returnChip);
      const list = rail.querySelector('nav');
      list.textContent = '';
      fs.forEach((d, k) => {
        const label = d.querySelector(':scope>summary>span')?.textContent.trim() || `섹션 ${k + 1}`;
        const chip = document.createElement('button');
        chip.type = 'button'; chip.className = 'sn-chip' + (k === 0 ? ' is-on' : '');
        chip.textContent = label.replace(/^(테니스|야구·크리켓|야구|골프|볼링|당구|탁구)\s*/, '') || label;
        chip.addEventListener('click', () => go(panel, d));
        chips.append(chip);
        const a = document.createElement('button');
        a.type = 'button'; a.className = 'sn-rl' + (k === 0 ? ' is-on' : '');
        a.innerHTML = `<u>0${k + 1}</u><span>${label}</span>`;
        a.addEventListener('click', () => go(panel, d));
        list.append(a);
      });
      /* 종목에 처음 들어가면 첫 섹션은 펼쳐 둔다 */
      if (document.body.classList.contains('reading-mode') && opened !== id) {
        opened = id;
        if (fs[0]) fs[0].open = true;
      }
      if (!document.body.classList.contains('reading-mode')) opened = null;

      const note = panel?.querySelector('.note');
      const rn = rail.querySelector('.sn-railnote');
      rn.textContent = note ? note.textContent.trim() : '';
      rn.hidden = !note;
    }

    /* 현재 종목이 바뀌면 다시 그린다 */
    const obs = new MutationObserver(paint);
    cards.forEach(c => obs.observe(c, {attributes: true, attributeFilter: ['class']}));
    obs.observe(document.body, {attributes: true, attributeFilter: ['class']});
    addEventListener('hashchange', () => setTimeout(paint, 0));
    paint();
    document.documentElement.classList.remove('sn-starting');

    /* 읽는 중인 섹션을 목차에 표시 */
    const spy = () => {
      const panel = document.getElementById(IDS[idx()]);
      if (!panel || !document.body.classList.contains('reading-mode')) return;
      const fs = folds(panel);
      let at = 0;
      fs.forEach((d, k) => { if (d.getBoundingClientRect().top <= 160) at = k; });
      rail.querySelectorAll('.sn-rl').forEach((a, k) => a.classList.toggle('is-on', k === at));
      band.querySelectorAll('.sn-chip:not(.sn-return)').forEach((c, k) => c.classList.toggle('is-on', k === at));
    };
    addEventListener('scroll', () => requestAnimationFrame(spy), {passive: true});
    return true;
  }

  if (!boot()) {
    const t = setInterval(() => { if (boot()) clearInterval(t); }, 60);
    setTimeout(() => clearInterval(t), 6000);
  }
})();
