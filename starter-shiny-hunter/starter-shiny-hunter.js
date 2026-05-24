function isShiny(card) {
  return card.querySelector('.poke-sprite').src.includes('shiny');
}

function findCard(pokemon) {
  const cards = [...document.querySelectorAll('#starter-choices .poke-card')];
  return cards.find(card => card.querySelector('.poke-name').textContent === pokemon);
}

async function shinyHunt(pokemon) {
  for(let i = 0; i < 1000; i++) {
    await showStarterSelect();
    const card = findCard(pokemon);
    if (isShiny(card)) {
      console.log(`Attempt ${i + 1}: Shiny found`);
      card.click();
      break;
    } else {
      console.log(`Attempt ${i + 1}: Not shiny`);
    }
  }
}