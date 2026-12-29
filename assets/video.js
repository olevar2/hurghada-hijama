'use strict';
for (const button of document.querySelectorAll('button[data-video]')) {
  button.addEventListener('click', () => {
    const {video, start, end, title} = button.dataset;
    if (!/^[A-Za-z0-9_-]{11}$/.test(video)) return;
    const url = new URL(`/embed/${video}`, 'https://www.youtube-nocookie.com');
    url.searchParams.set('autoplay', '1');
    url.searchParams.set('playsinline', '1');
    url.searchParams.set('rel', '0');
    if (Number(start) > 0) url.searchParams.set('start', String(Number(start)));
    if (Number(end) > Number(start)) url.searchParams.set('end', String(Number(end)));
    const player = document.createElement('iframe');
    player.title = title;
    player.src = url.href;
    player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    player.allowFullscreen = true;
    player.referrerPolicy = 'strict-origin-when-cross-origin';
    button.replaceWith(player);
    player.focus({preventScroll:true});
  }, {once:true});
}
