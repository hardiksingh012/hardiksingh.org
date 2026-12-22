// Both letters and the navigation are readable if scripting is unavailable.
const byId = id => document.getElementById(id);
const root = document.documentElement;
const theme = byId('theme');
function showThemeLabel() {
  const dark = root.dataset.theme === 'dark';
  theme.querySelector('span').textContent = dark ? 'Light mode' : 'Dark mode';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#101b32' : '#fbf9f2';
}
theme.hidden = false;
showThemeLabel();
theme.addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  showThemeLabel();
  try {localStorage.setItem('theme',root.dataset.theme)} catch {}
});

const menu = byId('menu');
const small = matchMedia('(max-width:780px)');
if (menu) {
  const nav = byId('navigation');
  function setOpen(requested) {
    const open = small.matches && requested;
    nav.hidden = small.matches && !open;
    menu.setAttribute('aria-expanded',String(open));
    menu.setAttribute('aria-label',open ? 'Close menu' : 'Open menu');
  }
  menu.hidden = false;
  setOpen(false);
  small.addEventListener('change', () => setOpen(false));
  menu.addEventListener('click', event => {
    setOpen(nav.hidden);
    if (event.detail === 0 && !nav.hidden) nav.querySelector('a').focus();
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && small.matches && !nav.hidden) {
      setOpen(false);
      menu.focus();
    }
  });
  document.addEventListener('focusin',event => {
    if (!event.target.closest('header')) setOpen(false);
  });
}

const list = document.querySelector('.recipients');
if (list) {
  const tabs = Array.from(list.querySelectorAll('a'));
  const ids = tabs.map(a => a.hash.slice(1));
  list.setAttribute('role','tablist');
  function orientation(){
    list.setAttribute('aria-orientation',small.matches ? 'horizontal' : 'vertical');
  }
  orientation();
  small.addEventListener('change',orientation);
  const letterBox = document.querySelector('.post');
  function choose(id, userAction = false) {
    letterBox.classList.toggle('turn',userAction);
    tabs.forEach((tab,i) => {
      const active = ids[i] === id;
      tab.setAttribute('aria-selected',String(active));
      tab.tabIndex = active ? 0 : -1;
      byId(ids[i]).hidden = !active;
    });
  }
  tabs.forEach((tab,i) => {
    const panel = byId(ids[i]);
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls',panel.id);
    panel.setAttribute('role','tabpanel');
    panel.tabIndex = 0;
    panel.querySelector('.letter-foot').hidden = false;
    tab.addEventListener('click',event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      choose(panel.id,true);
      if (small.matches || letterBox.getBoundingClientRect().top < 0) {
        (small.matches ? list : letterBox).scrollIntoView({block:'start'});
      }
    });
    tab.addEventListener('keydown',event => {
      const arrows = small.matches ? ['ArrowLeft','ArrowRight'] : ['ArrowUp','ArrowDown'];
      if (![...arrows,'Home','End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? ids.length-1 :
        (i+ids.length+(event.key === arrows[0] ? -1 : 1)) % ids.length;
      choose(ids[next],true);
      tabs[next].focus();
    });
    const swap = panel.querySelector('button');
    swap.addEventListener('click', () => {
      const target = byId(swap.dataset.next);
      choose(target.id,true);
      target.focus({preventScroll:true});
      (small.matches ? list : letterBox).scrollIntoView({block:'start'});
    });
  });
  list.closest('.examples').classList.add('enhanced');
  function fromLocation() {
    const hash = location.hash.slice(1);
    if (ids.includes(hash)) {
      choose(hash);
      (small.matches ? list : letterBox).scrollIntoView({behavior:'instant'});
    }
  }
  choose(ids[0]);
  fromLocation();
  window.addEventListener('hashchange',fromLocation);
  for (const link of document.querySelectorAll('a[href="#examples"]')) {
    link.addEventListener('click', () => choose('first'));
  }
}

const copy = document.querySelector('.copy');
if (copy) {
  const feedback = document.querySelector('.confirmation');
  const address = document.querySelector('.direct a');
  let timer;
  copy.hidden = false;
  copy.addEventListener('click',async () => {
    clearTimeout(timer);
    const text = address.textContent.trim();
    try {
      await navigator.clipboard.writeText(text);
      feedback.textContent = 'Email address copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(address);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      feedback.textContent = 'Address selected. Use Copy to save it.';
    }
    timer = setTimeout(() => { feedback.textContent = ''; },3500);
  });
}

// The ordinary image link still works on the site without JavaScript.
const preview = document.querySelector('.preview');
if (preview && typeof HTMLDialogElement !== 'undefined') {
  const viewer = document.createElement('dialog');
  viewer.className = 'viewer';
  viewer.setAttribute('aria-label','Leadcheck screenshot with fictional data');
  viewer.innerHTML = '<header><strong>Leadcheck with fictional data</strong><button type="button" autofocus>Close</button></header><p class="hint">Scroll sideways to see all the columns.</p><div class="scroll" tabindex="0" role="region" aria-label="Full Leadcheck screenshot"></div>';
  const scroller = viewer.querySelector('.scroll');
  document.body.append(viewer);
  viewer.querySelector('button').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => {
    if (e.target !== viewer) return;
    const rect = viewer.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) viewer.close();
  });
  preview.setAttribute('aria-haspopup','dialog');
  preview.addEventListener('click', event => {
    if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (!scroller.firstChild) scroller.append(preview.querySelector('img').cloneNode());
    viewer.showModal();
    scroller.scrollLeft = 0;
    viewer.scrollTop = 0;
  });
}
