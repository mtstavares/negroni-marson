const giftImage = document.querySelector('#gift-image');
const giftScene = document.querySelector('#gift-scene');
const giftBottleOverlay = document.querySelector('#gift-bottle-overlay');
const giftAvifSource = document.querySelector('#gift-bottle-avif');
const giftBoulevardierOverlay = document.querySelector('#gift-boulevardier-overlay');
const giftBoulevardierSource = document.querySelector('#gift-boulevardier-avif');
const giftOrder = document.querySelector('#gift-order');
const giftStatus = document.querySelector('#gift-status');
const giftRetry = document.querySelector('#gift-image-retry');
const giftPrice = document.querySelector('#gift-price');
let giftSelection = 0;
let giftSelectedVersion = giftScene.dataset.version || 'classico';

// Project the Defumado print onto the exact face of the fixed Clássico bottle.
// Match the Defumado print to the label in presente-novo.jpeg (1254 × 1254).
// Coordinates are normalized; the CSS perspective is recalculated on resize.
const giftLabelProjection = [
  1.1617295826137124, .45393367954447345, -.25275950777949996,
  -.06142474473464276, 1.4429064801546676, -.07464193380605516,
  -.034839598979919686, .5523673219030419, 1
];
// Map the original Boulevardier label to the same printed area of the gift.
// Source bounds are (125, 550)–(535, 1155) in the 1122 × 1402 artwork.
const giftBoulevardierProjection = [
  .36404340605853297, -.1272493085126697, .6470681491411467,
  .01822912996029772, .2964851736732309, .366011918400077,
  -.02483809739610659, -.11529219715623616, 1
];
function registerGiftPerspective(width = giftScene.clientWidth) {
  if (!width) return;
  for (const [overlay, projection] of [[giftBottleOverlay, giftLabelProjection], [giftBoulevardierOverlay, giftBoulevardierProjection]]) {
    if (!overlay) continue;
    const [a,b,c,d,e,f,g,h,i] = projection;
    const matrix = [a,d,0,g/width,b,e,0,h/width,0,0,1,0,c*width,f*width,0,i];
    overlay.style.transform = `matrix3d(${matrix.join(',')})`;
  }
}
registerGiftPerspective();
if (typeof ResizeObserver === 'function') {
  new ResizeObserver(([entry]) => registerGiftPerspective(entry.contentRect.width)).observe(giftScene);
} else if (typeof window !== 'undefined') {
  window.addEventListener('resize', () => registerGiftPerspective());
}

async function selectGift(version) {
    giftSelectedVersion = version;
    const selection = ++giftSelection;
    const title = {classico: 'Clássico', defumado: 'Defumado', boulevardier: 'Boulevardier'}[version];
    const product = version === 'boulevardier' ? title : `Negroni ${title}`;
    if (giftPrice) {
      giftPrice.textContent = giftPrice.dataset[version];
      giftPrice.setAttribute('aria-label', `${product} + caixa para presente: ${giftPrice.dataset[version]}`);
      if (typeof window !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        giftPrice.getAnimations?.().forEach(animation => animation.cancel());
        giftPrice.animate?.([{opacity: .7}, {opacity: 1}], {duration: 450, easing: 'ease-in-out'});
      }
    }
    if (giftRetry) giftRetry.hidden = true;
    giftOrder.href = giftOrder.dataset[version];
    giftOrder.replaceChildren(document.createTextNode(`Pedir caixa com ${title} `));
    const arrow = document.createElement('span');
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';
    giftOrder.append(arrow);
    giftStatus.textContent = `Caixa Presente + ${product}`;

    // Decode before fading in, avoiding an empty frame on the first selection.
    // A later selection always wins if the visitor changes options quickly.
    if (version !== 'classico') {
      const overlay = version === 'boulevardier' ? giftBoulevardierOverlay : giftBottleOverlay;
      const source = version === 'boulevardier' ? giftBoulevardierSource : giftAvifSource;
      giftScene.setAttribute('aria-busy','true');
      // Load each optional label only when the visitor selects that product.
      if (!overlay.src) {
        if (source) source.media = 'all';
        overlay.srcset = overlay.dataset.srcset;
        overlay.src = overlay.dataset.src;
        giftStatus.textContent = `Carregando a imagem do ${product}…`;
      }
      try {
        await overlay.decode();
      } catch {
        if (selection === giftSelection) {
          giftStatus.textContent = `Caixa Presente + ${product}. A imagem não pôde ser carregada.`;
          if (giftRetry) giftRetry.hidden = false;
        }
        return;
      } finally {
        if (selection === giftSelection) giftScene.setAttribute('aria-busy','false');
      }
    }
    if (selection !== giftSelection) return;
    giftScene.setAttribute('aria-busy','false');
    giftScene.dataset.version = version;
    giftImage.alt = `Caixa presente Negroni Marson aberta e fechada, com uma garrafa do ${title} e cenário com luzes quentes`;
    giftStatus.textContent = `Caixa Presente + ${product}`;
}
document.querySelectorAll('input[name="gift"]').forEach((input) => {
  input.addEventListener('change', () => selectGift(input.value));
});
async function syncGiftSelection() {
  const checked = document.querySelector('input[name="gift"]:checked');
  if (checked && checked.value !== giftSelectedVersion) await selectGift(checked.value);
}
syncGiftSelection();
if (typeof window !== 'undefined') window.addEventListener('pageshow', syncGiftSelection);
if (giftRetry) giftRetry.addEventListener('click', () => {
  const overlay = giftSelectedVersion === 'boulevardier' ? giftBoulevardierOverlay : giftBottleOverlay;
  const source = giftSelectedVersion === 'boulevardier' ? giftBoulevardierSource : giftAvifSource;
  overlay.removeAttribute('src');
  overlay.removeAttribute('srcset');
  if (source) source.media = 'not all';
  return selectGift(giftSelectedVersion);
});
