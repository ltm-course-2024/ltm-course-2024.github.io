/* Operating-date intervals are kept separate from the fixed source-map geometries. */
(() => {
  'use strict';
  const DAY = 86400000;
  const dayNumber = iso => Math.round(Date.parse(`${iso}T00:00:00Z`) / DAY);
  const isoDate = day => new Date(day * DAY).toISOString().slice(0, 10);
  const dateFormatter = new Intl.DateTimeFormat('fr-CH', {year: 'numeric', timeZone: 'UTC'});

  function periodState(period, day) {
    const start = period.start;
    const end = period.end;
    const possible = day >= dayNumber(start.earliest) && (!end || day < dayNumber(end.latest));
    const date = new Date(day * DAY);
    const serviceDay = !period.weekdays || period.weekdays.includes(date.getUTCDay());
    return {
      active: possible && serviceDay,
      uncertain: possible && (day < dayNumber(start.latest) || (end && day >= dayNumber(end.earliest)) || Boolean(period.uncertain)),
      restricted: Boolean(period.service_note),
      planned: period.status === 'planned'
    };
  }

  function routeState(route, day) {
    const periods = route.periods.filter(period => periodState(period, day).active);
    return {
      periods,
      active: periods.length > 0,
      uncertain: periods.some(period => periodState(period, day).uncertain),
      restricted: periods.some(period => periodState(period, day).restricted),
      planned: periods.some(period => periodState(period, day).planned),
      key: periods.map(period => `${period.id}:${Number(periodState(period, day).uncertain)}`).join('|')
    };
  }

  function createTimeline(history, onChange) {
    const slider = document.getElementById('timeline-slider');
    const output = document.getElementById('timeline-date');
    const button = document.getElementById('timeline-play');
    const ticks = document.getElementById('timeline-ticks');
    const minimum = dayNumber(history.timeline.min);
    const maximum = dayNumber(history.timeline.max);
    let current = dayNumber(history.timeline.initial);
    let playing = false;
    let frame = null;
    let previousFrame = null;
    let playhead = current;
    slider.min = String(minimum);
    slider.max = String(maximum);
    slider.step = '1';
    slider.value = String(current);
    for (const year of history.timeline.ticks) {
      const tick = document.createElement('span');
      const nearEnd = year !== history.timeline.ticks.at(-1) && (Number(isoDate(maximum).slice(0, 4)) - year < 8);
      const nearStart = year !== history.timeline.ticks[0] && (year - Number(isoDate(minimum).slice(0, 4)) < 8);
      tick.className = `timeline-tick${nearEnd || nearStart ? ' narrow-tick' : ''}`;
      const date = year === history.timeline.ticks.at(-1) ? maximum : Math.max(minimum, dayNumber(`${year}-01-01`));
      tick.style.left = `${100 * (date - minimum) / (maximum - minimum)}%`;
      tick.innerHTML = `<span>${year}</span>`;
      ticks.appendChild(tick);
    }

    function setDate(day, force = false) {
      const next = Math.max(minimum, Math.min(maximum, Math.round(day)));
      if (next === current && !force) return;
      current = next;
      slider.value = String(current);
      slider.style.setProperty('--range-progress', `${100 * (current - minimum) / (maximum - minimum)}%`);
      const label = dateFormatter.format(new Date(current * DAY));
      output.textContent = label;
      output.dateTime = isoDate(current);
      slider.setAttribute('aria-valuetext', label);
      onChange(current);
    }

    function pause() {
      playing = false;
      cancelAnimationFrame(frame);
      frame = null;
      previousFrame = null;
      button.dataset.playing = 'false';
      button.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-label', 'Lancer l’animation');
    }

    function advance(timestamp) {
      if (!playing) return;
      if (previousFrame !== null) playhead += Math.min(200, timestamp - previousFrame) * history.timeline.days_per_second / 1000;
      previousFrame = timestamp;
      setDate(playhead);
      if (current >= maximum) {pause(); return;}
      frame = requestAnimationFrame(advance);
    }

    function play() {
      if (current >= maximum) setDate(minimum);
      playhead = current;
      previousFrame = null;
      playing = true;
      button.dataset.playing = 'true';
      button.setAttribute('aria-pressed', 'true');
      button.setAttribute('aria-label', 'Mettre en pause');
      frame = requestAnimationFrame(advance);
    }

    slider.addEventListener('input', () => {pause(); setDate(Number(slider.value));});
    button.addEventListener('click', () => playing ? pause() : play());
    document.addEventListener('visibilitychange', () => {if (document.hidden) pause();});
    L.DomEvent.disableClickPropagation(document.getElementById('timeline'));
    L.DomEvent.disableScrollPropagation(document.getElementById('timeline'));
    setDate(current, true);
    return {setDate: day => {pause(); setDate(typeof day === 'string' ? dayNumber(day) : day);},
      pause, play, get day() {return current;}, get playing() {return playing;}};
  }

  window.TramTimeline = {dayNumber, isoDate, periodState, routeState, createTimeline};
})();
