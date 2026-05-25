function getCardSprite(card) {
  const sprite = card.querySelector('.poke-sprite');
  return sprite ? sprite.src : '';
}

function isShinyCard(card) {
  return getCardSprite(card).includes('shiny');
}

async function catchShinyHunt({ species = null, maxAttempts = 1000 } = {}) {
  const _save = window.saveRun;
  window.saveRun = () => {};
  
  try {
    for (let i = 0; i < maxAttempts; i++) {
      state.savedCatch = null;
      await doCatchNode(state.currentNode);
      
      const cards = [...document.querySelectorAll('#catch-choices .poke-card')];
      
      let target;
      if (species) {
        target = cards.find(c => {
          const name = c.querySelector('.poke-name')?.textContent;
          return name === species && isShinyCard(c);
        });
      } else {
        target = cards.find(isShinyCard);
      }
      
      if (target) {
        console.log(`Attempt ${i + 1}: Shiny found`);
        target.click();
        return;
      }
      
      if (i % 50 === 0) console.log(`Attempt ${i + 1}: no shiny yet`);
    }
    console.log(`No shiny in ${maxAttempts} attempts`);
  } finally {
    window.saveRun = _save;
    _save();
  }
}