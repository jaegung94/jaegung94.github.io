(() => {
  const viewer = document.querySelector('.viewer');
  if (!viewer?.showModal) return;
  const photos = Array.from(document.querySelectorAll('.photos a'));
  const frame = viewer.querySelector('img');
  const caption = viewer.querySelector('span');
  const [previous, next, close] = viewer.querySelectorAll('button');
  let position;
  function show(i) {
    position = (i + photos.length) % photos.length;
    const link = photos[position];
    frame.src = link.href;
    frame.alt = link.querySelector('img').alt;
    caption.textContent = frame.alt;
  }
  photos.forEach((link, i) => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(i);
      viewer.showModal();
    });
  });
  previous.hidden = next.hidden = photos.length === 1;
  previous.onclick = () => show(position - 1);
  next.onclick = () => show(position + 1);
  close.onclick = () => viewer.close();
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') show(position - 1);
    if (event.key === 'ArrowRight') show(position + 1);
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
})();
