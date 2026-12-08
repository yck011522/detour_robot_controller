const switcher = document.getElementById('language');
let language = 'en';
function setLanguage(next) {
 language = next;
 document.documentElement.lang = next === 'zh' ? 'zh-Hant' : 'en';
 document.querySelectorAll('[data-language]').forEach(el => { el.hidden = el.dataset.language !== next; });
 switcher.textContent = next === 'en' ? '繁體中文' : 'English';
 switcher.setAttribute('aria-label', next === 'en' ? 'Switch to Traditional Chinese' : '切換至英文');
 try { localStorage.setItem('detour-language',next); } catch {}
}
switcher.addEventListener('click', () => setLanguage(language === 'en' ? 'zh' : 'en'));
let preferred; try { preferred = localStorage.getItem('detour-language'); } catch {}
if(preferred === 'zh') setLanguage('zh');

const clips = [...document.querySelectorAll('video')];
const visibleClips = new Set();
clips.forEach(video => { video.muted = true; video.defaultMuted = true; });
function syncClips() {
 clips.forEach(video => {
  if (visibleClips.has(video) && !document.hidden) video.play().catch(() => {});
  else video.pause();
 });
}
if ('IntersectionObserver' in window) {
 const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => { if(entry.isIntersecting && entry.intersectionRatio >= 0.2) visibleClips.add(entry.target); else visibleClips.delete(entry.target); });
  syncClips();
 }, {threshold:0.2});
 clips.forEach(video => observer.observe(video));
} else {
 clips.forEach(video => visibleClips.add(video)); syncClips();
}
let filmPlayer, filmReady = false, filmVisible = false;
function syncFilm() {
 if(!filmReady) return;
 if(filmVisible && !document.hidden) filmPlayer.playVideo(); else filmPlayer.pauseVideo();
}
const frame = document.getElementById('project-film');
if ('IntersectionObserver' in window) {
 const observer = new IntersectionObserver(entries => {
  filmVisible = entries[0].isIntersecting;
  syncFilm();
 },{threshold:0.3});
 observer.observe(frame);
} else filmVisible = true;
window.onYouTubeIframeAPIReady = () => {
 filmPlayer = new YT.Player('project-film', {events:{
  onReady: event => {filmReady = true; event.target.mute(); syncFilm();},
  onError: () => { frame.dataset.playback = 'unavailable'; }
 }});
};
const api = document.createElement('script');
api.src = 'https://www.youtube.com/iframe_api'; api.async = true;
document.head.appendChild(api);
document.addEventListener('visibilitychange', () => { syncClips(); syncFilm(); });

// Touch scrolling stays native; mouse dragging shares the same scroll container.
const makingStrip = document.getElementById('making-strip');
if (makingStrip) {
 let drag = null;
 let suppressClick = false;
 makingStrip.addEventListener('dragstart', event => event.preventDefault());
 makingStrip.addEventListener('pointerdown', event => {
  if(event.pointerType !== 'mouse' || event.button !== 0) return;
  // Leave the native video control bar available for pause and sound.
  const video = event.target.closest('video');
  if(video && event.clientY > video.getBoundingClientRect().bottom - 48) return;
  suppressClick = false;
  drag = {id:event.pointerId,x:event.clientX,y:event.clientY,left:makingStrip.scrollLeft,active:false};
 });
 makingStrip.addEventListener('pointermove', event => {
  if(!drag || event.pointerId !== drag.id) return;
  if((event.buttons & 1) === 0) { finishDrag(event); return; }
  const dx = event.clientX - drag.x;
  if(!drag.active) {
   if(Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(event.clientY-drag.y)) return;
   drag.active = true; suppressClick = true;
   makingStrip.classList.add('is-dragging');
   makingStrip.setPointerCapture(event.pointerId);
  }
  event.preventDefault();
  makingStrip.scrollLeft = drag.left - dx;
 },{passive:false});
 function finishDrag(event) {
  if(!drag || event.pointerId !== drag.id) return;
  if(makingStrip.hasPointerCapture(event.pointerId)) makingStrip.releasePointerCapture(event.pointerId);
  makingStrip.classList.remove('is-dragging'); drag = null;
 }
 makingStrip.addEventListener('pointerup',finishDrag);
 makingStrip.addEventListener('pointercancel',finishDrag);
 makingStrip.addEventListener('lostpointercapture',() => {makingStrip.classList.remove('is-dragging');drag=null;});
 makingStrip.addEventListener('click',event => {
  if(suppressClick) {event.preventDefault();event.stopPropagation();suppressClick=false;}
 },true);
 makingStrip.addEventListener('keydown',event => {
  if(event.target !== makingStrip || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
  event.preventDefault();
  const behaviour = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
  if(event.key==='Home' || event.key==='End') makingStrip.scrollTo({left:event.key==='Home'?0:makingStrip.scrollWidth,behavior:behaviour});
  else makingStrip.scrollBy({left:(event.key==='ArrowLeft'?-1:1)*makingStrip.clientWidth*0.7,behavior:behaviour});
 });
}
